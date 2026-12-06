# Member 2 · Barrels and job search

From the repository root, build the barrels once for the bundled 150-job sample with `python3 barrels.py`. Then run these commands with Python 3. Everything runs locally with the standard library.

```sh
python3 search.py "python sql"
python3 search.py "lawyer" --semantic
python3 check_search.py
python3 -m unittest discover -v
```

The first query returns jobs 27, 79 and 49 in score order. The second finds two listings through related terms. `check_search.py` builds temporary barrels, compares all 8,131 words with the original inverted index, adds a sample job and opens the engine again to verify the update survived. The unittest suite also regenerates all base indexes from the CSV, checks both folder layouts, rejects invalid updates, and checks search during an upload and recovery after a failed append. Tests use temporary folders.

## Follow one word through the files

Start with `barrels.py`. The lexicon gives `python` the ID 5885. Subtract one and use integer division by 1,000. The answer, 5, tells you to open `barrels/barrel_5.jsonl`. The saved byte position in `offsets.json` tells Python where that word's line starts inside the file. Think of it as a bookmark. The builder records it with `tell()` and the search uses it with `seek()`. Binary file mode makes each bookmark count bytes consistently.

One line holds a word and a flat list of numbers. Read four numbers at a time. The first four for `python` are `[4, 1, 4, 299]`. Job 4 contains the word once, in its description, at position 299. The next four numbers describe another job. Keeping this format lets you use Member 1's output directly.

The sample has nine barrels. The last one contains the remaining 131 word IDs. To build a separate index, point the following commands at a folder containing the corresponding `lexicon.json`, `doc_metadata.json` and `inverted_index.jsonl`. For the existing full-data indexing script this folder is normally `Output`.

```sh
python3 barrels.py --data Output
python3 search.py --data Output "python sql"
```

Build once per dataset. The builder expects the sorted inverted index produced by `indexing.py` and reads one line at a time. If you regenerate the base index, use a fresh folder for that build. Existing word IDs and byte positions belong to the dataset that produced them.

## From words to ranked results

Read `SearchEngine.search()` in `search.py`. It splits the query with Member 1's tokenizer, looks up the words and asks for their postings. It opens each needed barrel once per query. For exact search, every distinct query word must match. Seven sample jobs mention Python, eight mention SQL, and three IDs occur in both lists. In Python this operation is a set intersection.

For each matching word the score grows with frequency. A logarithm gives a smaller extra reward for each repetition. A title match earns two extra points. An appearance early in the description earns up to one point. A stored position of zero earns no position bonus. The engine then adds two document-level bonuses, each worth up to one point. The first rewards views, and the second rewards recency measured against the latest posting in this dataset. The data uses milliseconds for timestamps. Empty metadata earns zero for that field. Tied scores are sorted by document ID.

## How the semantic option works

Read `semantic.py`. Each row in `job_vectors.txt` contains a word and 50 numbers. The numbers come from pretrained GloVe embeddings. At startup we divide each vector by its length. For a query word we multiply corresponding numbers in two vectors and add the products. With normalized vectors this gives their cosine similarity. Similar directions suggest related meanings.

For each query word we take up to two indexed alternatives with similarity of at least 0.70. An alternative earns half the usual word score. Only the strongest match for each query word counts towards a job's score. Every original query word still needs an exact or related match. For example, the sample has zero exact matches for `lawyer` and semantic search finds jobs 6 and 90 through `attorney` and `counsel`.

The included vocabulary has 317 job-related words. Words outside that set still support exact search. Related words can describe different jobs, so exact search is the default. Member 1 can supply a larger, consistently sized GloVe text subset via `SearchEngine(vectors_path=...)`. Query time for semantic comparisons grows with the number of loaded vectors.

The included rows are from *GloVe: Global Vectors for Word Representation* by Jeffrey Pennington, Richard Socher and Christopher Manning (2014), using the 50-dimensional Wikipedia and Gigaword model distributed as `glove-wiki-gigaword-50`. The original model is external data. The similarity and retrieval code is in this folder. [GloVe paper](https://aclanthology.org/D14-1162/) · [Model distribution](https://github.com/piskvorky/gensim-data/releases/tag/glove-wiki-gigaword-50)

## Connecting to the rest of the project

The GUI teammate creates one shared engine when Flask starts. Each request calls the same object. Each result includes the stored job metadata, its internal document ID and its score. The GUI can paginate the returned list.

```python
from search import SearchEngine

engine = SearchEngine()
jobs = engine.search("python sql")              # exact search
related_jobs = engine.search("lawyer", semantic=True)
```

For an upload, Member 1 parses the input, keeps existing IDs stable, assigns fresh IDs to new words, and builds the forward record and job metadata. Call the following method on the same engine once per new job. Document IDs are internal integers, distinct from the dataset's LinkedIn job IDs.

```python
# Example for the original sample: document 150 and word ID 8132 are available.
# Here "python" already has ID 5885. Both words appear once in the title.
record = {"d": 150, "len": 2, "t": [5885, 1, 2, 0, 8132, 1, 2, 0]}
job = {"title": "Python BarrelDemo", "company": "Demo", "views": "0"}
engine.add_document(record, job, {"barreldemo": 8132})
jobs = engine.search("python barreldemo")
```

After a successful update, the same query works following a restart. The engine appends the new postings to the affected barrels and saves their byte positions, the metadata, the new words and the forward record in one update file. It publishes that file with a rename after the writes finish. A failed append can leave unused bytes, but readers only follow published positions. Reusing a document ID raises an error. Forward records must use integer values, positive frequencies, valid field masks and description positions, and a `len` equal to the sum of frequencies. New lexicon keys must already match `tokenize()`. Invalid input is rejected before any barrel writes.

Use one shared engine in one application process for live additions. A writer lock lets one upload append at a time. A second, short-held lock protects publication of the in-memory lookup tables. Searches can read and rank the previous postings while the upload writes to disk. Keep the base index files together with their barrels and update files. Member 1 should use the engine's current lexicon, including added words, when assigning IDs. The base export stays a snapshot of the original build; additions live in `barrels/updates/*.json`. Any future export or rebuild must include those additions. Older update receipts without `forward_record` remain readable for search.

## What to demonstrate

1. Search for `python sql` and explain why the loader opens barrels 5 and 6.
2. Decode one group of four posting numbers. Explain how frequency, title, position, views and posting date affect rank.
3. Run `lawyer` with and without `--semantic`. Explain how the vectors supplied two related terms.
4. Run `check_search.py` and follow the update example inside it. It uses temporary copies, so you can repeat it.


## Local scale check

These are historical measurements recorded on December 3. The full-scale dataset is no longer in this workspace, so the December 4 compatibility review did not reproduce these numbers or certify full-scale performance.

On December 3, 2026 the backend was tested on a temporary index of the first 45,001 distinct job IDs in the proposal dataset. Median description length was 474 tokens, the lexicon held 196,021 words, and the search process peaked at 305 MiB including the supplied embeddings. The full-scale files were temporary. The project folder includes the 150-job demo.

Each query ran five times with the same engine already open. Times include disk lookup, ranking and construction of the full result list. Web requests, initial index building and GUI rendering are separate.

| Query | Matches | Median | Slowest |
|---|---:|---:|---:|
| python | 1,491 | 5.6 ms | 10.7 ms |
| python sql | 609 | 5.2 ms | 5.2 ms |
| senior software engineer | 1,208 | 31.9 ms | 32.6 ms |
| senior software engineer data | 634 | 42.4 ms | 43.0 ms |
| senior software engineer data systems | 411 | 52.5 ms | 53.2 ms |
| the | 43,778 | 204.8 ms | 267.5 ms |
| and the of to a | 42,416 | 385.6 ms | 463.6 ms |
| lawyer (semantic) | 654 | 4.6 ms | 29.5 ms |

Adding the first full-scale forward record under a fresh internal document ID took 3.8 ms for the barrel and search update. This measurement begins after Member 1 supplies the parsed record. A separate concurrency check paused a sample upload after writing its postings. A simultaneous search returned the seven previous Python jobs, and a search after publication returned eight.

## Repository compatibility review — December 4, 2026

Compared with [the team's repository](https://github.com/minahilbese25seecs/Dsa-Project-Search-Engine), including `indexing.py`, `main.py`, `test_main.py`, `make_sample.py` and `.gitignore`. The local `indexing.py` has the same Python syntax tree as the fetched upstream version: differences are comments and whitespace. The fetched upstream indexer was also executed against the bundled CSV; its output works with local barrels, search, additions and restart.

The handoff format is unchanged: lexicon IDs start at 1; internal document IDs start at 0; forward records use `d`, `len`, `t`; inverted records use `w`, `p`. Each flat term group has four integers. Title uses field mask 2, description uses field mask 4, and position is the first description occurrence, starting at 1 (zero if absent). Ranking reads `views` and millisecond `listed_time`; display fields include `company`, `url` and `snippet`.

Local fixes make the runners safe to import and resolve default paths relative to the scripts. `test_main.py` accepts the repository's `Dataset/sample_postings.csv` location and this assignment's adjacent sample. `main.py` retains `Dataset/postings.csv` and `Output` defaults, adds explicit input/output paths, and refuses to overwrite an index that already has barrels. Custom embedding files now reject inconsistent dimensions and non-finite values.

When integrating, put `barrels.py`, `search.py`, `semantic.py` and `job_vectors.txt` alongside the repository's `indexing.py`. Include the updated runners. For the regression checks, include `check_search.py`, `test_compatibility.py` and this assignment's bundled sample CSV and base index files beside them; fixed document IDs in the tests belong to that fixture.

From that directory, use a fresh output directory for each rebuild:

```sh
python3 main.py Dataset/postings.csv --output Output
python3 barrels.py --data Output
python3 search.py --data Output "python sql"
```

In Flask, use `SearchEngine(BASE / "Output")` with `BASE` imported from `main`. Calling `SearchEngine()` selects the adjacent sample files. `make_sample.py` only takes 150 rows and does not prepare the proposal's final 45,000–75,000 unique-job subset.

## Guideline and proposal status

Checked against `DSA Project Description SE16.pdf` (dataset rules on page 2, features on pages 4–6) and `DSA Project Proposal.pdf`. This is a compatible backend contribution, not a completed final submission.

| Requirement | Current evidence / remaining work |
|---|---|
| Python, file-based lexicon/forward/inverted indexes | Implemented; regenerated sample matches all supplied index records. No database. |
| Barrels | Implemented; all 8,131 sample posting lists verified. Search opens only needed barrels and reads requested records. |
| Single- and multi-word search | Implemented; every distinct token must match. Stop words are retained and words need not be adjacent. |
| Frequency, position, at least two ranking metadata fields | Implemented using frequency, title matches, description position, views and posting date. |
| Semantic search | Custom cosine similarity over pretrained GloVe vectors; no transformer or LLM embeddings. Included vocabulary is limited to 317 words. |
| Dataset: at least 45,000 distinct records; median at least 100 words | Current sample has 150 distinct job IDs and median 440 description words. Final deduplication/subset preparation and retained full-scale data are still needed from Member 1. |
| Dynamic additions | Backend accepts validated forward records, preserves new postings/metadata/words/forward records, and survives restart. Member 1 still needs raw-document parsing and ID allocation; GUI teammate needs JSON, plain-text and manual-entry flows. |
| Search not blocked by index updates | Concurrent search during a paused append passes. Deployment must use one shared engine in one process until process coordination is added. |
| Trie autocomplete: 3–5 suggestions within 100 ms | Not present; assigned to GUI/integration. |
| Responsive GUI, pagination and content-entry UI | Not present; assigned to GUI/integration. |
| Query latency, RAM and complete new-document indexing under 1 minute | Sample checks pass, but the required 45,000+ dataset and complete upload path were not benchmarked in this review. Historical backend timings above are not a substitute for an integrated demonstration. |
| Public deployment URL | Not present in this workspace or the repository description. |
| Git: at least 20 meaningful commits, contributions from every member | Repository page showed 10 commits at review time. This local folder is not a usable Git checkout; contribution history was not verified. Changes here have not been pushed. |
| Dataset license in proposal | Missing from the supplied proposal. The [Hugging Face dataset card](https://huggingface.co/datasets/MichaelYitzchak/LinkedInJobPostings) labels this mirror MIT. Add the verified dataset version, source and applicable license notice to the proposal. |

The proposal's member list also lacks Minahil and Zoha's CMS numbers. The assignment document lists Minahil Tahir (546570), Zoha Ahsan (545764) and Jyotish Kumar (572795). Update the proposal source before final submission. The PDFs were not edited by this review.
