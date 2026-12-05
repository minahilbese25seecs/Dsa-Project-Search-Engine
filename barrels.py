"""Build disk barrels from Member 1's sorted inverted_index.jsonl."""
import argparse
import json
from pathlib import Path
from tempfile import TemporaryDirectory

WORDS_PER_BARREL = 1000
SAMPLE = Path(__file__).resolve().parent


def barrel_number(word_id):
    return (word_id - 1) // WORDS_PER_BARREL


def barrel_path(folder, number):
    return folder / f"barrel_{number}.jsonl"


def build_barrels(data_folder=SAMPLE):
    data_folder = Path(data_folder)
    destination = data_folder / "barrels"
    if destination.exists():
        raise FileExistsError(f"{destination} already exists. Use it or build in a fresh data folder.")

    # Publish the finished folder in one rename. A failed build leaves no partial index.
    with TemporaryDirectory(dir=data_folder) as temp:
        folder = Path(temp) / "barrels"
        folder.mkdir()
        (folder / "updates").mkdir()
        offsets = {}
        previous_id = 0
        previous_barrel = -1
        output = None
        try:
            with (data_folder / "inverted_index.jsonl").open("rb") as source:
                for line in source:
                    word_id = json.loads(line)["w"]
                    if word_id <= previous_id:
                        raise ValueError("Expected one record per word, sorted by increasing ID.")
                    number = barrel_number(word_id)
                    if number != previous_barrel:
                        if output is not None:
                            output.close()
                        output = barrel_path(folder, number).open("wb")
                        previous_barrel = number
                    # tell() gives a byte position. Binary mode keeps positions portable.
                    offsets[word_id] = output.tell()
                    output.write(line.rstrip(b"\r\n") + b"\n")
                    previous_id = word_id
        finally:
            if output is not None:
                output.close()
        with (folder / "offsets.json").open("w", encoding="utf-8") as file:
            json.dump(offsets, file)
        folder.rename(destination)
    return destination


def read_postings(folder, locations):
    """Read each necessary barrel once. locations maps word IDs to byte positions."""
    groups = {}
    for word_id, offsets in locations.items():
        groups.setdefault(barrel_number(word_id), []).append((word_id, offsets))

    postings = {}
    for number, words in groups.items():
        with barrel_path(folder, number).open("rb") as file:
            for word_id, offsets in words:
                combined = []
                for position in offsets:
                    file.seek(position)
                    record = json.loads(file.readline())
                    combined.extend(record["p"])
                postings[word_id] = combined
    return postings


def append_postings(folder, forward_record):
    """Append only the new job's postings. Return their positions for publication."""
    doc_id = forward_record["d"]
    terms = forward_record["t"]
    groups = {}
    for i in range(0, len(terms), 4):
        word_id, frequency, fields, position = terms[i:i + 4]
        posting = [doc_id, frequency, fields, position]
        groups.setdefault(barrel_number(word_id), []).append((word_id, posting))

    offsets = {}
    for number, words in groups.items():
        with barrel_path(folder, number).open("ab") as file:
            for word_id, posting in words:
                offsets[word_id] = file.tell()
                record = {"w": word_id, "p": posting}
                file.write((json.dumps(record) + "\n").encode("utf-8"))
    return offsets


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, default=SAMPLE)
    print("Barrels ready in", build_barrels(parser.parse_args().data))
