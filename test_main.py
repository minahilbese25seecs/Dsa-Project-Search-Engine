"""Build the 150-job sample, using either the repository or assignment layout."""
from main import BASE, build_index


if __name__ == "__main__":
    dataset_path = BASE / "Dataset" / "sample_postings.csv"
    if not dataset_path.exists():
        dataset_path = BASE / "sample_postings.csv"
    build_index(dataset_path, BASE / "TestOutput")
