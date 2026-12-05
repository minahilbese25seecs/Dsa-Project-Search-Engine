"""Search job postings from Python, Flask, or a terminal."""
import argparse
import json
import math
from pathlib import Path
from threading import Lock

from barrels import SAMPLE, append_postings, read_postings
from indexing import text_columns, tokenize
from semantic import load_vectors, related_words


def read_json(path):
    with path.open(encoding="utf-8") as file:
        return json.load(file)


def number(value):
    # CSV metadata can contain an empty string, None, or a number like "12.0".
    try:
        result = float(value)
    except (ValueError, TypeError):
        return 0
    return result if math.isfinite(result) and result > 0 else 0


def term_score(frequency, fields, position):
    score = math.log2(1 + frequency)
    if fields & 2:  # title flag from indexing.py
        score += 2
    if position > 0:
        score += 1 / math.sqrt(position)
    return score


def metadata_score(job, newest_time):
    views_bonus = min(math.log2(1 + number(job.get("views"))) / 20, 1)
    listed = number(job.get("listed_time"))
    if not listed:
        return views_bonus
    age_days = (newest_time - listed) / 86_400_000
    return views_bonus + 1 / (1 + age_days)


class SearchEngine:
    def __init__(self, data_folder=SAMPLE, vectors_path=SAMPLE / "job_vectors.txt"):
        data_folder = Path(data_folder)
        self.folder = data_folder / "barrels"
        self.lexicon = read_json(data_folder / "lexicon.json")
        self.jobs = {int(key): job for key, job in read_json(data_folder / "doc_metadata.json").items()}
        self.newest = max((number(job.get("listed_time")) for job in self.jobs.values()), default=0)
        offsets = read_json(self.folder / "offsets.json")
        self.locations = {int(key): [offset] for key, offset in offsets.items()}
        self.used_ids = set(self.lexicon.values())
        self.vectors = load_vectors(vectors_path)
        # shortcut: one shared engine; add process coordination before using multiple web workers.
        self.writer = Lock()
        self.state = Lock()
        for path in (self.folder / "updates").glob("*.json"):
            self._publish(read_json(path))

    def _publish(self, update):
        self.jobs[update["doc_id"]] = update["metadata"]
        self.newest = max(self.newest, number(update["metadata"].get("listed_time")))
        self.lexicon.update(update["new_words"])
        self.used_ids.update(update["new_words"].values())
        for key, position in update["offsets"].items():
            self.locations.setdefault(int(key), []).append(position)

    def add_document(self, forward_record, metadata, new_words=None):
        """Member 1 supplies a new forward record, its metadata and any new word IDs."""
        if not isinstance(forward_record, dict):
            raise ValueError("Expected a forward-record dictionary.")
        doc_id = forward_record.get("d")
        terms = forward_record.get("t")
        doc_len = forward_record.get("len")
        if (type(doc_id) is not int or doc_id < 0 or not isinstance(terms, list)
                or len(terms) % 4 or any(type(value) is not int for value in terms)):
            raise ValueError("Invalid document ID or incomplete forward record.")
        if type(doc_len) is not int or doc_len < 0 or doc_len != sum(terms[1::4]):
            raise ValueError("Document length must equal the sum of term frequencies.")
        for i in range(0, len(terms), 4):
            word_id, frequency, fields, position = terms[i:i + 4]
            if (word_id < 1 or frequency < 1 or not 0 < fields < (1 << len(text_columns))
                    or not 0 <= position <= doc_len or bool(fields & 4) != (position > 0)):
                raise ValueError("Invalid word ID, frequency, field mask or description position.")
        if not isinstance(metadata, dict):
            raise ValueError("Expected a dictionary of job metadata.")
        # Validate and detach metadata before writing; callers may reuse their input dictionaries.
        metadata = json.loads(json.dumps(metadata, allow_nan=False))
        new_words = {} if new_words is None else new_words
        if not isinstance(new_words, dict) or any(
                not isinstance(word, str) or tokenize(word) != [word] for word in new_words):
            raise ValueError("New words must be individual normalized tokens.")
        new_words = new_words.copy()
        if any(type(i) is not int or i < 1 for i in new_words.values()):
            raise ValueError("New word IDs must be distinct positive integers.")
        forward_record = {"d": doc_id, "len": doc_len, "t": terms.copy()}
        with self.writer:
            if doc_id in self.jobs:
                raise ValueError(f"Document {doc_id} is already indexed.")
            ids = set(new_words.values())
            if len(ids) != len(new_words):
                raise ValueError("New word IDs must be distinct positive integers.")
            if ids & self.used_ids or any(word in self.lexicon for word in new_words):
                raise ValueError("Existing words must keep their original IDs.")
            word_ids = terms[::4]
            if len(set(word_ids)) != len(word_ids):
                raise ValueError("Expected one entry per word in the forward record.")
            if any(i not in self.used_ids and i not in ids for i in word_ids):
                raise ValueError("Supply a lexicon entry for each new word ID.")

            offsets = append_postings(self.folder, forward_record)
            update = {"doc_id": doc_id, "metadata": metadata, "new_words": new_words,
                      "offsets": offsets, "forward_record": forward_record}
            receipt = self.folder / "updates" / f"{doc_id}.json"
            receipt.parent.mkdir(exist_ok=True)  # Git skips empty directories.
            temporary = receipt.with_suffix(".tmp")
            with temporary.open("w", encoding="utf-8") as file:
                json.dump(update, file)
            # Readers learn the new offsets only after all barrel writes finish.
            temporary.replace(receipt)
            with self.state:
                self._publish(update)

    def search(self, query, semantic=False):
        words = list(dict.fromkeys(tokenize(query)))
        if not words:
            return []
        groups = []
        locations = {}
        # Copy only this query's positions. Updates can proceed during disk reads and ranking.
        with self.state:
            newest = self.newest
            for word in words:
                choices = [word]
                if semantic:
                    choices.extend(related_words(word, self.vectors, self.lexicon))
                group = {}
                for choice in choices:
                    word_id = self.lexicon.get(choice)
                    if word_id in self.locations:
                        group[word_id] = 1.0 if choice == word else 0.5
                        locations[word_id] = self.locations[word_id].copy()
                if not group:
                    return []
                groups.append(group)

        postings = read_postings(self.folder, locations)
        scores_by_word = []
        for group in groups:
            scores = {}
            for word_id, weight in group.items():
                flat = postings[word_id]
                for i in range(0, len(flat), 4):
                    doc_id, frequency, fields, position = flat[i:i + 4]
                    score = weight * term_score(frequency, fields, position)
                    scores[doc_id] = max(scores.get(doc_id, 0), score)
            scores_by_word.append(scores)

        # Every query word must match. Start with the shortest list of candidates.
        scores_by_word.sort(key=len)
        matches = set(scores_by_word[0])
        for scores in scores_by_word[1:]:
            matches.intersection_update(scores)

        results = []
        for doc_id in matches:
            job = self.jobs[doc_id]
            score = sum(scores[doc_id] for scores in scores_by_word) + metadata_score(job, newest)
            results.append({**job, "doc_id": doc_id, "score": score})
        results.sort(key=lambda job: (-job["score"], job["doc_id"]))
        return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("query")
    parser.add_argument("--semantic", action="store_true")
    parser.add_argument("--data", type=Path, default=SAMPLE)
    args = parser.parse_args()
    engine = SearchEngine(args.data)
    results = engine.search(args.query, semantic=args.semantic)
    print(f"{len(results)} matching listings")
    for job in results[:10]:
        print(f'{job["doc_id"]:>4}  {job["score"]:.2f}  {job["title"]} | {job["company"]}')
