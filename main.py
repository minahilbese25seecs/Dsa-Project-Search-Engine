"""Generate Member 1's file indexes from the job-postings CSV."""
import argparse
from pathlib import Path

from indexing import (generate_lexicon, save_lexicon,
                      generate_forward_index, generate_inverted_index)

BASE = Path(__file__).resolve().parent


def build_index(dataset_path, output_folder):
    output_folder = Path(output_folder)
    if (output_folder / "barrels").exists():
        raise FileExistsError("This index has barrels. Choose a fresh output folder to preserve IDs and updates.")

    print("Generating lexicon...")
    lexicon = generate_lexicon(dataset_path)
    save_lexicon(lexicon, output_folder / "lexicon.json")

    print("Generating forward index...")
    generate_forward_index(dataset_path, lexicon, output_folder / "forward_index.jsonl",
                           output_folder / "doc_metadata.json")

    print("Generating inverted index...")
    generate_inverted_index(output_folder / "forward_index.jsonl", output_folder / "inverted_index.jsonl")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dataset", nargs="?", type=Path, default=BASE / "Dataset" / "postings.csv")
    parser.add_argument("--output", type=Path, default=BASE / "Output")
    args = parser.parse_args()
    build_index(args.dataset, args.output)
