import csv
import hashlib
import json
import math
import os
import re
from pathlib import Path

from flask import Flask, jsonify, request

from autocomplete import Autocomplete
from barrels import build_barrels
from search import SearchEngine


# ---------- PATHS ----------

BASE = Path(__file__).resolve().parent

# Folder containing lexicon.json, doc_metadata.json,
# inverted_index.jsonl and barrels/.
DATA = Path(os.environ.get("DATA_DIR", str(BASE)))

VECTORS = Path(
    os.environ.get(
        "VECTORS_PATH",
        str(DATA / "job_vectors.txt")
    )
)

# Must be the SAME CSV used to generate your current indexes.
CSV_PATH = BASE / "sample_postings.csv"


# ---------- FLASK ----------

app = Flask(
    __name__,
    static_folder=str(BASE / "frontend"),
    static_url_path=""
)

PAGE_SIZE = 6
MAX_QUERY_LENGTH = 300

csv.field_size_limit(2**31 - 1)


# ---------- LOAD INDEX AND AUTOCOMPLETE ----------

if not (DATA / "barrels").exists():
    build_barrels(DATA)

engine = SearchEngine(
    data_folder=DATA,
    vectors_path=VECTORS
)

autocomplete = Autocomplete.from_index(DATA, limit=5)

id_to_word = {
    word_id: word
    for word, word_id in engine.lexicon.items()
}

for path in (DATA / "barrels" / "updates").glob("*.json"):
    with path.open(encoding="utf-8") as file:
        update = json.load(file)

    for word_id in update["forward_record"]["t"][::4]:
        autocomplete.add(id_to_word[word_id], 1)


# ---------- HELPERS ----------

def number(value):
    try:
        result = float(value)
        return result if math.isfinite(result) else 0
    except (TypeError, ValueError):
        return 0


# UI categories inferred from titles when the dataset has no category.
# Unmatched postings remain available under All listings.
CATEGORY_RULES = [
    (
        "Accounts",
        r"\b(accountant|accounting|bookkeep\w*|payroll|auditor|"
        r"accounts? (assistant|payable|receivable))\b"
    ),
    (
        "Data",
        r"\b(data|analytics|business analyst|statistician|"
        r"machine learning)\b"
    ),
    (
        "Design",
        r"\b(design\w*|ux|ui)\b"
    ),
    (
        "Marketing",
        r"\b(marketing|seo|copywriter|social media)\b"
    ),
    (
        "Engineering",
        r"\b(engineer\w*|developer\w*|programmer\w*|software|"
        r"devops|technician)\b"
    )
]

CATEGORY_RULES = [
    (name, re.compile(pattern, re.IGNORECASE))
    for name, pattern in CATEGORY_RULES
]


def display_category(job):
    category = str(job.get("category") or "").strip()

    if category:
        return category

    title = str(job.get("title") or "")

    for name, pattern in CATEGORY_RULES:
        if pattern.search(title):
            return name

    return ""


def csv_lines(file):
    """Decode physical lines while retaining accurate byte offsets."""
    for line in iter(file.readline, b""):
        yield line.decode("utf-8", errors="replace")


# ---------- CONNECT CSV DESCRIPTIONS ----------

# Only offsets are retained; full descriptions are read when opened.
csv_offsets = {}
csv_columns = []

if not CSV_PATH.is_file():
    raise FileNotFoundError(
        f"CSV not found: {CSV_PATH}. "
        "Correct CSV_PATH near the top of app.py."
    )

with CSV_PATH.open("rb") as source:
    reader = csv.reader(csv_lines(source))
    csv_columns = next(reader, None)

    if not csv_columns:
        raise ValueError("The CSV is empty.")

    csv_columns[0] = csv_columns[0].lstrip("\ufeff")

    if "description" not in csv_columns:
        raise ValueError(
            "The CSV must contain a 'description' column."
        )

    count = 0

    while True:
        offset = source.tell()

        try:
            values = next(reader)
        except StopIteration:
            break

        if not values:
            continue

        doc_id = count
        count += 1

        if doc_id not in engine.jobs:
            raise ValueError(
                "The CSV contains rows missing from the index. "
                "Use the exact CSV used to build your indexes."
            )

        row = dict(zip(csv_columns, values))
        job = engine.jobs[doc_id]

        identity_fields = [
            ("job_id", "job_id"),
            ("title", "title"),
            ("company", "company_name"),
            ("location", "location")
        ]

        for metadata_field, csv_field in identity_fields:
            indexed_value = str(
                job.get(metadata_field) or ""
            ).strip()

            csv_value = str(
                row.get(csv_field) or ""
            ).strip()

            if indexed_value != csv_value:
                raise ValueError(
                    f"CSV/index mismatch at document {doc_id}, "
                    f"field '{metadata_field}'. "
                    "Use the same CSV and row order as your index."
                )

        csv_offsets[doc_id] = offset

        job["type"] = (
            row.get("formatted_work_type")
            or job.get("type")
            or job.get("work_type")
            or ""
        )

        if row.get("category"):
            job["category"] = row["category"]


for doc_id in engine.jobs:
    update_file = (
        DATA / "barrels" / "updates" / f"{doc_id}.json"
    )

    if doc_id not in csv_offsets and not update_file.exists():
        raise ValueError(
            "The CSV has fewer records than the index. "
            "Use the exact CSV used to build your indexes."
        )


csv_stat = CSV_PATH.stat()

csv_signature = (
    csv_stat.st_size,
    csv_stat.st_mtime_ns
)

for job in engine.jobs.values():
    job["category"] = display_category(job)

    job["type"] = (
        job.get("type")
        or job.get("work_type")
        or ""
    )


DATASET_ID = hashlib.sha256(
    (DATA / "doc_metadata.json").read_bytes()
).hexdigest()[:16]


def summary(doc_id, job):
    """Small response for result cards; excludes full descriptions."""
    return {
        "id": doc_id,
        "doc_id": doc_id,
        "title": job.get("title") or "Untitled posting",
        "company": job.get("company") or "",
        "location": job.get("location") or "",
        "category": display_category(job),
        "type": (
            job.get("type")
            or job.get("work_type")
            or ""
        ),
        "snippet": job.get("snippet") or "",
        "url": job.get("url") or "",
        "listed_time": job.get("listed_time")
    }


# ---------- HOME ----------

@app.get("/")
def home():
    return app.send_static_file("index.html")


# ---------- AUTOCOMPLETE ----------

@app.get("/autocomplete")
def suggestions():
    text = request.args.get("q", "")

    if (
        not text
        or len(text) > MAX_QUERY_LENGTH
        or text[-1].isspace()
    ):
        return jsonify([])

    if len(text.split()[-1]) > 25:
        return jsonify([])

    return jsonify(autocomplete.suggest(text))


# ---------- FILTER OPTIONS ----------

@app.get("/api/filters")
def filters():
    locations = sorted({
        job["location"]
        for job in engine.jobs.values()
        if job.get("location")
    })

    employment = sorted({
        job.get("type") or job.get("work_type")
        for job in engine.jobs.values()
        if job.get("type") or job.get("work_type")
    })

    return jsonify(
        dataset_id=DATASET_ID,
        locations=locations,
        employment=employment
    )


# ---------- SEARCH AND BROWSE ----------

@app.get("/api/search")
def search():
    query = request.args.get("q", "").strip()

    if len(query) > MAX_QUERY_LENGTH:
        return jsonify(
            error="Search query is too long."
        ), 400

    try:
        page = int(request.args.get("page", "1"))

        if page < 1:
            raise ValueError
    except ValueError:
        return jsonify(
            error="Page must be a positive integer."
        ), 400

    sort = request.args.get("sort", "relevance")

    if sort not in {"relevance", "newest", "title"}:
        return jsonify(
            error="Invalid sorting option."
        ), 400

    category = request.args.get("category", "")
    location = request.args.get("location", "")
    employment = request.args.get("employment", "")

    semantic = (
        request.args.get("semantic", "false").lower()
        == "true"
    )

    selected_ids = None

    if "ids" in request.args:
        raw_ids = request.args["ids"].split(",")

        try:
            if len(raw_ids) > 1000:
                raise ValueError

            selected_ids = {
                int(value)
                for value in raw_ids
                if value
            }

            if any(value < 0 for value in selected_ids):
                raise ValueError

        except ValueError:
            return jsonify(
                error="Invalid saved posting IDs."
            ), 400

    if query:
        matches = (
            (job["doc_id"], job)
            for job in engine.search(
                query,
                semantic=semantic
            )
        )
    else:
        matches = engine.jobs.items()

    results = []

    for doc_id, job in matches:
        if (
            selected_ids is not None
            and doc_id not in selected_ids
        ):
            continue

        if category and display_category(job) != category:
            continue

        if location and job.get("location") != location:
            continue

        work_type = (
            job.get("type")
            or job.get("work_type")
            or ""
        )

        if employment and work_type != employment:
            continue

        results.append((doc_id, job))

    if sort == "title":
        results.sort(
            key=lambda item: (
                str(item[1].get("title") or "").casefold(),
                item[0]
            )
        )

    elif sort == "newest" or not query:
        results.sort(
            key=lambda item: (
                -number(item[1].get("listed_time")),
                item[0]
            )
        )

    # Otherwise preserve the search engine's relevance ranking.

    total = len(results)

    total_pages = max(
        1,
        (total + PAGE_SIZE - 1) // PAGE_SIZE
    )

    page = min(page, total_pages)
    start = (page - 1) * PAGE_SIZE

    postings = [
        summary(doc_id, job)
        for doc_id, job in results[start:start + PAGE_SIZE]
    ]

    return jsonify(
        query=query,
        total=total,
        page=page,
        page_size=PAGE_SIZE,
        total_pages=total_pages,
        results=postings
    )


# ---------- FULL POSTING DETAILS ----------

@app.get("/api/postings/<int:doc_id>")
def posting(doc_id):
    job = engine.jobs.get(doc_id)

    if job is None:
        return jsonify(
            error="Posting not found."
        ), 404

    result = summary(doc_id, job)
    description = job.get("description") or ""

    if not description and doc_id in csv_offsets:
        current_stat = CSV_PATH.stat()

        current_signature = (
            current_stat.st_size,
            current_stat.st_mtime_ns
        )

        if current_signature != csv_signature:
            return jsonify(
                error=(
                    "The CSV changed while Flask was running. "
                    "Match the CSV to the index and restart Flask."
                )
            ), 503

        with CSV_PATH.open("rb") as source:
            source.seek(csv_offsets[doc_id])

            values = next(
                csv.reader(csv_lines(source))
            )

            row = dict(zip(csv_columns, values))

        description = row.get("description") or ""

    result.update(
        description=description,
        tasks=job.get("tasks") or [],
        requirements=job.get("requirements") or [],
        skills=job.get("skills") or []
    )

    return jsonify(result)


# ---------- LOCAL DEVELOPMENT ----------

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )