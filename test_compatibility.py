"""Integration checks for Member 1's indexes and Member 2's search API."""
import json
import shutil
import subprocess
import sys
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Event
from unittest.mock import patch

from barrels import SAMPLE, append_postings, build_barrels, read_postings
from main import build_index
from search import SearchEngine
from semantic import load_vectors


class CompatibilityTests(unittest.TestCase):
    def setUp(self):
        temporary = TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.folder = Path(temporary.name)
        for name in ("lexicon.json", "doc_metadata.json", "inverted_index.jsonl"):
            shutil.copyfile(SAMPLE / name, self.folder / name)
        build_barrels(self.folder)
        self.engine = SearchEngine(self.folder)
        self.record = {"d": 150, "len": 1, "t": [self.engine.lexicon["python"], 1, 2, 0]}

    def test_fresh_index_matches_supplied_files_and_is_searchable(self):
        output = self.folder / "fresh"
        build_index(SAMPLE / "sample_postings.csv", output)
        for name in ("lexicon.json", "doc_metadata.json"):
            self.assertEqual(json.loads((output / name).read_text()),
                             json.loads((SAMPLE / name).read_text()))
        for name in ("forward_index.jsonl", "inverted_index.jsonl"):
            self.assertEqual([json.loads(line) for line in (output / name).read_text().splitlines()],
                             [json.loads(line) for line in (SAMPLE / name).read_text().splitlines()])
        build_barrels(output)
        engine = SearchEngine(output)
        self.assertEqual({job["doc_id"] for job in engine.search("python sql")}, {27, 49, 79})
        actual = read_postings(engine.folder, engine.locations)
        for line in (output / "inverted_index.jsonl").read_text().splitlines():
            record = json.loads(line)
            self.assertEqual(actual[record["w"]], record["p"])
        with self.assertRaises(FileExistsError):
            build_index(SAMPLE / "sample_postings.csv", output)
        self.assertEqual(len(SearchEngine(output).search("python")), 7)

    def test_invalid_updates_leave_no_disk_changes(self):
        word = self.engine.lexicon["python"]
        invalid = [
            (None, {}, None), ({}, {}, None),
            ({**self.record, "d": True}, {}, None),
            ({**self.record, "t": None}, {}, None),
            ({**self.record, "t": [word, 1, 2]}, {}, None),
            ({**self.record, "len": 2}, {}, None),
            ({"d": 150, "len": -1, "t": [word, -1, 2, 0]}, {}, None),
            ({**self.record, "t": [word, "1", 2, 0]}, {}, None),
            ({**self.record, "t": [word, 1, 128, 0]}, {}, None),
            ({**self.record, "t": [word, 1, 4, 0]}, {}, None),
            ({**self.record, "t": [word, 1, 4, -1]}, {}, None),
            ({**self.record, "t": [word, 1, 4, 2]}, {}, None),
            ({**self.record, "t": [9001, 1, 2, 0]}, {}, None),
            ({"d": 150, "len": 2, "t": self.record["t"] * 2}, {}, None),
            (self.record, [], None), (self.record, {"views": float("nan")}, None),
            (self.record, {"extra": object()}, None), (self.record, {}, []),
            (self.record, {}, {"Bad Word": 9001}),
            (self.record, {}, {"newword": True}), (self.record, {}, {"newword": []}),
            (self.record, {}, {"newword": word}), (self.record, {}, {"python": 9001}),
            (self.record, {}, {"newword": 9001, "otherword": 9001}),
        ]
        before = {p: p.read_bytes() for p in self.folder.rglob("*") if p.is_file()}
        for record, metadata, words in invalid:
            with self.subTest(record=record, words=words):
                with self.assertRaises((ValueError, TypeError)):
                    self.engine.add_document(record, metadata, words)
        self.assertEqual(before, {p: p.read_bytes() for p in self.folder.rglob("*") if p.is_file()})
        self.assertEqual(len(self.engine.search("python")), 7)

    def test_update_preserves_forward_record_and_metadata(self):
        metadata = {"title": "Python", "views": "10", "details": {"label": "original"}}
        self.engine.add_document(self.record, metadata)
        receipt = json.loads((self.engine.folder / "updates" / "150.json").read_text())
        self.assertEqual(receipt["forward_record"], self.record)
        metadata["details"]["label"] = "changed"
        self.assertEqual(self.engine.jobs[150]["details"]["label"], "original")
        self.assertEqual(self.engine.search("python"), SearchEngine(self.folder).search("python"))

    def test_search_continues_during_append(self):
        written, release = Event(), Event()

        def paused_append(folder, record):
            offsets = append_postings(folder, record)
            written.set()
            if not release.wait(5):
                raise TimeoutError("Test did not release the writer")
            return offsets

        with patch("search.append_postings", side_effect=paused_append), ThreadPoolExecutor(2) as pool:
            writer = pool.submit(self.engine.add_document, self.record, {"title": "Python"})
            try:
                self.assertTrue(written.wait(5))
                reader = pool.submit(self.engine.search, "python")
                self.assertEqual(len(reader.result(timeout=2)), 7)
            finally:
                release.set()
            writer.result(timeout=2)
        self.assertEqual(len(self.engine.search("python")), 8)

    def test_failed_append_can_be_retried(self):
        def failed_append(folder, record):
            append_postings(folder, record)
            raise OSError("Simulated disk failure before publication")

        with patch("search.append_postings", side_effect=failed_append):
            with self.assertRaises(OSError):
                self.engine.add_document(self.record, {"title": "Python"})
        restarted = SearchEngine(self.folder)
        self.assertEqual(len(restarted.search("python")), 7)
        restarted.add_document(self.record, {"title": "Python"})
        self.assertEqual(len(SearchEngine(self.folder).search("python")), 8)

    def test_invalid_embeddings_are_rejected(self):
        path = self.folder / "vectors.txt"
        for text in ("python 1 0\njava 1 0 0\n", "python nan 0\n", "python inf 0\n",
                     "python 1 0\njava 1\n", "1 3\npython 1 0\n"):
            path.write_text(text)
            with self.subTest(text=text), self.assertRaises(ValueError):
                load_vectors(path)
        path.write_text("2 2\npython 3 4\njava 0 0\n")
        self.assertEqual(load_vectors(path), {"python": [0.6, 0.8]})

    def test_runners_work_from_other_directories_in_both_layouts(self):
        scripts = self.folder / "scripts"
        scripts.mkdir()
        for name in ("main.py", "test_main.py", "indexing.py", "sample_postings.csv"):
            shutil.copyfile(SAMPLE / name, scripts / name)

        def run(*args):
            subprocess.run([sys.executable, "-B", *args], cwd=self.folder,
                           check=True, capture_output=True, text=True, timeout=30)

        run(str(scripts / "test_main.py"))
        self.assertEqual(len(json.loads((scripts / "TestOutput/doc_metadata.json").read_text())), 150)
        dataset = scripts / "Dataset"
        dataset.mkdir()
        (scripts / "sample_postings.csv").rename(dataset / "sample_postings.csv")
        run(str(scripts / "test_main.py"))
        shutil.copyfile(dataset / "sample_postings.csv", dataset / "postings.csv")
        run(str(scripts / "main.py"))
        self.assertEqual(len(json.loads((scripts / "Output/doc_metadata.json").read_text())), 150)


if __name__ == "__main__":
    unittest.main()
