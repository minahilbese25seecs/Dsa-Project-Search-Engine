"""Run from any directory with python3 check_search.py. Uses a temporary index."""
import json
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory

from barrels import SAMPLE, barrel_number, build_barrels, read_postings
from search import SearchEngine, metadata_score, term_score


def result_ids(results):
    return {job["doc_id"] for job in results}


def check(folder):
    for name in ["lexicon.json", "doc_metadata.json", "inverted_index.jsonl"]:
        shutil.copyfile(SAMPLE / name, folder / name)
    build_barrels(folder)
    engine = SearchEngine(folder)

    assert barrel_number(1000) == 0 and barrel_number(1001) == 1
    actual = read_postings(engine.folder, engine.locations)
    with (folder / "inverted_index.jsonl").open() as source:
        expected = [json.loads(line) for line in source]
    assert len(actual) == len(expected) == 8131
    for record in expected:
        assert actual[record["w"]] == record["p"]

    assert len(engine.search("PYTHON!")) == 7
    assert result_ids(engine.search("python sql python")) == {27, 49, 79}
    assert engine.search("sql unknownwordxyz") == []
    assert engine.search("...") == []
    assert engine.search("lawyer") == []
    assert result_ids(engine.search("lawyer", semantic=True)) == {6, 90}
    assert term_score(2, 4, 10) > term_score(1, 4, 10) > term_score(1, 4, 50)
    assert term_score(1, 2, 0) > term_score(1, 4, 0)
    assert metadata_score({"views": "100"}, 1000) > metadata_score({}, 1000)
    assert metadata_score({"listed_time": "1000"}, 1000) > metadata_score({"listed_time": "1"}, 1000)

    # Same flat term layout that Member 1 already produces. Test old and new words together.
    fresh_id = 9001
    record = {"d": 150, "len": 2, "t": [engine.lexicon["python"], 1, 2, 0, fresh_id, 1, 2, 0]}
    engine.add_document(record, {"title": "Python BarrelDemo"}, {"barreldemo": fresh_id})
    restarted = SearchEngine(folder)
    for reader in (engine, restarted):
        assert result_ids(reader.search("python barreldemo")) == {150}
        assert len(reader.search("python")) == 8
    try:
        restarted.add_document(record, {"title": "Duplicate"})
    except ValueError:
        pass
    else:
        raise AssertionError("A duplicate document ID should be rejected")
    print("Passed barrel, exact search, semantic search, ranking, update and restart checks.")


if __name__ == "__main__":
    with TemporaryDirectory() as temp:
        check(Path(temp))
