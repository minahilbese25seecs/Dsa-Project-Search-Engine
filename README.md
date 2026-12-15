# SearchSpace

SearchSpace helps job seekers find opportunities that match their skills and interests. Search by job title or keyword, get suggestions as you type, and narrow your results by location, experience level and employment type.

The **Include related words** option expands your search to related terms, helping you discover relevant opportunities beyond exact word matches. Open a posting to read its full description, save interesting roles for later, or follow its original application link.

New postings can also be added through a form or uploaded as JSON and plain text files.

The backend uses Python and Flask. The frontend uses HTML, CSS and JavaScript.

## Live website

https://searchspace-aha3grb2g4ete9cv.eastasia-01.azurewebsites.net/

## Main features

1. Search using one word or several words.
2. Get word suggestions while typing.
3. Include related words through semantic search.
4. Rank results using word frequency, title matches, word position, views and posting date.
5. Filter postings by experience, location and employment type.
6. Open complete posting details.
7. Save postings in the browser.
8. Add postings manually or upload JSON and plain text files.
9. Browse results using pagination.

## Tools required

| Tool | Purpose |
| --- | --- |
| Python 3 | Runs the backend and indexing code |
| pip | Installs Python packages |
| Flask | Connects the frontend to the search engine |
| Gunicorn | Runs the Flask application on Azure |
| HTML, CSS and JavaScript | Build the website interface |
| VS Code | Edits and runs the project |
| Git | Tracks changes and team contributions |
| Chrome or another modern browser | Opens and tests the website |
| Azure App Service | Hosts the deployed application |

The Python packages required by the project are listed in `requirements.txt`.

## Project structure

| File or folder | Purpose |
| --- | --- |
| `app.py` | Flask routes, filters, pagination and posting details |
| `indexing.py` | Tokenization and index generation |
| `main.py` | Runs the initial index generation |
| `barrels.py` | Creates and reads smaller sections of the inverted index |
| `search.py` | Query matching and ranking |
| `semantic.py` | Finds related words using word vectors |
| `autocomplete.py` | Trie based word suggestions |
| `add_posting.py` | Accepts and indexes new postings |
| `requirements.txt` | Python dependencies |
| `job_vectors.txt` | Word vectors for semantic search |
| `dataset/postings.csv` | Original dataset used to build the indexes |
| `frontend/` | HTML, CSS and JavaScript files |
| `Output/lexicon.json` | Words and their unique IDs |
| `Output/forward_index.jsonl` | Words found in each document |
| `Output/inverted_index.jsonl` | Documents containing each word |
| `Output/doc_metadata.json` | Information about each posting |
| `Output/barrels/` | Divided inverted index files and offsets |
| `Output/barrels/updates/` | Records of dynamically added postings |

Folder names and capitalization must match the paths in `app.py`, especially when running on Linux.

## Local setup on Windows

### 1. Open the project

Download or clone the project and open its folder in VS Code.

Open a terminal inside the project folder. This folder should contain `app.py` and `requirements.txt`.

### 2. Create a Python environment

Run:

```powershell
py -m venv .venv
```

### 3. Install the dependencies

Run:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

These commands use the environment directly, so activating it is optional.

### 4. Check the required files

Confirm that the following are available:

1. `dataset/postings.csv`
2. `job_vectors.txt`
3. The generated index files inside `Output`
4. The frontend files inside `frontend`

The CSV must be the exact dataset used to generate the indexes. Its records must remain in the same order.

The application reads full posting descriptions from the CSV, so the dataset is required even when the indexes already exist.

If the dataset or generated indexes are excluded from Git because of their size, obtain them separately from the team and place them in the correct folders.

### 5. Build indexes only if they are not supplied

Skip this step if the complete `Output` folder is already available.

For a fresh setup, run:

```powershell
.\.venv\Scripts\python.exe main.py dataset/postings.csv --output Output
```

This creates the lexicon, forward index, inverted index and document metadata.

When Flask starts, it creates barrels if the `Output/barrels` folder is missing.

Do not rebuild over an existing working index containing dynamic additions. Keep a backup and use a separate output folder when rebuilding.

### 6. Start the application

Run:

```powershell
.\.venv\Scripts\python.exe app.py
```

Wait until Flask finishes loading the dataset and indexes.

Open this address in the browser:

```text
http://127.0.0.1:5000
```

Keep the terminal open while using the local website.

### 7. Stop the application

Press `Ctrl + C` in the terminal.

## User manual

### Search box

Enter a job title, skill or keyword.

Examples:

```text
python
python developer
data analyst
software engineer
```

In ordinary keyword mode, every query word must appear in the indexed fields of a result. The words do not need to appear beside one another.

A long or very specific query can return no results. Try removing an unnecessary word or clearing restrictive filters.

### Search button

Click **Search** or press Enter to submit the query.

The website displays matching postings and the number of results.

### Clear search button

The cross inside the search box clears the query text.

Use this when you want to enter a different query.

### Autocomplete suggestions

Suggestions appear below the search box while you type.

Click a suggestion to use the suggested word. For a query containing several words, autocomplete completes the final word being typed.

Suggestions come from the indexed vocabulary. Up to five suggestions can be shown.

### Include related words

The **Include related words** checkbox enables semantic search.

When enabled, the frontend sends `semantic=true` to the backend. The search engine can then match related words as well as the exact words entered.

Related words are selected by comparing the vectors in `job_vectors.txt`.

The implementation selects up to two related words for each query word when their cosine similarity is at least 0.70. Exact matches receive more weight than related matches.

This option does not guarantee extra results for every query. A word must have a suitable vector and related words must exist in the lexicon.

Turn this option off when testing strict keyword matching.

### Experience tabs

The experience tabs narrow results to the selected experience level.

The available categories include:

1. All
2. Internship
3. Entry level
4. Associate
5. Mid senior level
6. Director
7. Executive

Choose **All** to remove the experience restriction.

### Location filter

Select a location to display postings from that location.

Choose **All locations** to remove this filter.

### Employment type filter

Select a work type, such as full time or contract, to narrow the results.

Choose **All types** to remove this filter.

### Sort menu

| Option | What it does |
| --- | --- |
| Relevance | Shows the highest scoring matches first |
| Title A–Z | Sorts postings alphabetically by title |
| Newest | Shows postings with more recent listed dates first |

Use **Relevance** when evaluating the ranking algorithm.

### Reset filters

Click **Reset filters** to clear the filter selections.

Clear the search box separately if you also want to remove the query.

### Browse

The **Browse** button returns to the general posting collection instead of showing only saved postings.

### Result cards

Each result card shows a summary of a posting.

Open a card to read its complete details. Long titles may be shortened on the card so they fit the layout. The detail view shows the full title.

### Posting details

The detail window displays the description and available information, including:

1. Company
2. Location
3. Employment type
4. Experience level
5. Salary
6. Skills, when available

Some postings do not contain every field. Missing salary information may appear as **Not disclosed**.

### Skills section

Expand the skills section, when present, to read the skills supplied with that posting.

### Save and Unsave

Click the save control to add a posting to your saved collection.

Click it again, or choose **Unsave**, to remove the posting.

Saved postings are stored in the current browser. They are not shared automatically between different browsers or devices.

### Saved

Click **Saved** to view the postings saved in that browser.

### View on LinkedIn

Click **View on LinkedIn**, when available, to open the original posting.

The original link may stop working if the posting has expired or been removed.

### Close posting

Click the cross in the posting window to return to the results.

### Pagination

Use the page controls below the results to move between pages.

The application displays six postings per page.

## Adding new postings

Open the **Add posting** interface.

New content can be added manually, through a JSON file or through a plain text file.

### Manual entry

1. Select the manual entry option.
2. Enter the title, company and description.
3. Complete optional fields such as location, experience, work type, skills and salary.
4. Submit the form.
5. Wait for the success message.
6. Search for a distinctive word from the new posting.

The backend assigns a document ID and updates the search index and autocomplete data.

### JSON upload

Create a UTF 8 file named `test_posting.json`.

Example:

```json
{
  "title": "Python Developer",
  "company_name": "SearchSpace Demo Company",
  "location": "Islamabad",
  "formatted_work_type": "Full-time",
  "formatted_experience_level": "Entry level",
  "skills_desc": "Python, Flask, Git",
  "description": "We are looking for a Python developer to build and maintain web applications. The role involves writing backend code, testing features and working with the development team. The unique testing word for this posting is jsonquartzcheck."
}
```

To upload it:

1. Select the file upload option.
2. Choose the JSON file.
3. Click **Upload**.
4. Wait for the success message.
5. Search for `jsonquartzcheck`.

A JSON file can contain one posting object or a list of up to 100 posting objects.

The example is a small functional test record. Use realistic descriptions when adding final dataset content.

### Plain text upload

Create a UTF 8 file named `test_posting.txt`.

Example:

```text
Title: Data Analyst
Company: SearchSpace Demo Company
Location: Lahore
Type: Full-time
Experience: Entry level
Skills: Python, SQL, Excel
Description:
We are looking for a data analyst to prepare reports and study business data.
The role involves checking data quality and explaining findings to the team.
The unique testing word for this posting is txtquartzcheck.
```

To upload it:

1. Select the file upload option.
2. Choose the text file.
3. Click **Upload**.
4. Wait for the success message.
5. Search for `txtquartzcheck`.

Place `Description:` last. Everything after it is treated as part of the description.

### Input limits

| Item | Limit |
| --- | --- |
| Required fields | Title, company and description |
| Uploaded file size | 2,000,000 bytes |
| Postings in one JSON file | 100 |
| Description length | 100,000 characters |

Use unique test content to avoid repeatedly adding identical postings.

## How the search engine works

### Lexicon

The lexicon assigns a unique ID to each word.

The search engine uses these IDs to find the corresponding index entries.

### Forward index

The forward index records which words occur in each document.

It also stores information such as frequency and the fields containing each word.

### Inverted index

The inverted index records which documents contain each word.

It allows the engine to find candidate results without scanning the complete CSV for every query.

### Barrels

The inverted index is divided into barrels covering ranges of 1,000 word IDs.

Offsets record where postings begin inside the files. The engine reads the relevant barrel entries for each query.

### Ranking

Ranking combines:

1. Word frequency
2. Matches in the title
3. The first position of a word in the description
4. View count
5. Listed date

Views and listed date are the two metadata fields used in ranking.

### Semantic matching

The engine compares normalized word vectors using cosine similarity.

Related words expand the possible matches for a query. For a query containing several words, a result must match every query group through an exact or accepted related word.

### Autocomplete

A Trie stores words as character paths.

Each prefix keeps a short list of suggestions, allowing the application to return suggestions without scanning the entire vocabulary after every keystroke.

### Dynamic indexing

New postings receive document IDs and forward records.

The engine writes the required barrel updates, stores update receipts and makes the new content searchable. The autocomplete structure is updated as well.

## Testing the project

### Query response time

1. Run the local application with the full dataset.
2. Open Developer Tools using F12.
3. Select **Network** and then **Fetch/XHR**.
4. Submit a query.
5. Select its `search` request.
6. Open **Timing** and record the total duration.
7. Repeat the test and record the query, semantic setting and dataset size.

Test queries containing one, two, three, four and five words.

| Test | Required target |
| --- | --- |
| One word query | Below 500 ms |
| Five word query | Below 1,500 ms |

Browser request duration does not include all frontend rendering time.

Label local and deployed measurements separately. Deployed requests include internet latency.

### Autocomplete speed

1. Open **Network → Fetch/XHR**.
2. Type a prefix without submitting a search.
3. Select the corresponding `autocomplete` request.
4. Open **Timing** and record the duration.

The project requires suggestions to appear within 100 ms of each keystroke.

Request duration alone does not prove this requirement. The complete delay also includes any frontend debounce and the time needed to display suggestions.

### RAM usage

1. Start the application with all 60,000 postings.
2. Open Task Manager.
3. Find the `python.exe` process running `app.py`.
4. Run keyword and semantic queries.
5. Record the memory usage and take a screenshot.

The project limit for a dataset below 100,000 documents is 2 GB, including word vectors.

Use **Peak working set** in the Details tab if reporting peak physical memory. A normal memory screenshot shows usage at that moment.

### Search accuracy

Choose a clear query and inspect the first ten results.

Count how many are relevant to the intended job or skill.

```text
Precision at 10 = relevant results among the first ten / 10
```

With six results per page, inspect all six results on page one and the first four on page two.

Use queries returning at least ten results. Keep the semantic setting consistent and record it.

### Semantic search test

1. Search with **Include related words** disabled.
2. Record the results.
3. Enable **Include related words**.
4. Search for the same query again.
5. Compare the results and explain any relevant additions.

Use a query supported by the supplied vector file. Do not assume every query will produce different results.

### Dynamic addition test

1. Add a posting manually and search for it.
2. Add another posting through JSON and search for it.
3. Add another posting through plain text and search for it.
4. Record how long each addition takes.
5. Search from another tab during an addition.
6. Restart the application and confirm that the added postings remain available.

New document indexing must finish within one minute. Updates must not block searches.








