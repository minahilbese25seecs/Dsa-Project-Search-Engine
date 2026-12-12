import json
import os
from pathlib import Path

from flask import Flask, jsonify, request

from autocomplete import Autocomplete
from barrels import build_barrels
from search import SearchEngine


# ---------- PATHS ----------

BASE = Path(__file__).resolve().parent

DATA = Path(os.environ.get("DATA_DIR", str(BASE)))

VECTORS = Path(
    os.environ.get("VECTORS_PATH", str(BASE / "job_vectors.txt"))
)


# ---------- FLASK ----------

app = Flask(
    __name__,
    static_folder=str(BASE / "frontend"),
    static_url_path=""
)

PAGE_SIZE = 6
MAX_QUERY_LENGTH = 300


# ---------- LOAD ONCE AT STARTUP ----------

if not (DATA / "barrels").exists():
    build_barrels(DATA)

engine = SearchEngine(
    data_folder=DATA,
    vectors_path=VECTORS
)

autocomplete = Autocomplete.from_index(DATA, limit=5)


def restore_autocomplete_updates():
    """Include postings added after the original index was built."""
    id_to_word = {
        word_id: word
        for word, word_id in engine.lexicon.items()
    }

    updates_folder = DATA / "barrels" / "updates"

    for path in updates_folder.glob("*.json"):
        with path.open(encoding="utf-8") as file:
            update = json.load(file)

        terms = update["forward_record"]["t"]

        for word_id in terms[::4]:
            autocomplete.add(id_to_word[word_id], 1)


restore_autocomplete_updates()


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

    last_word = text.split()[-1]

    if len(last_word) > 25:
        return jsonify([])

    return jsonify(autocomplete.suggest(text))


# ---------- SEARCH ----------

@app.get("/api/search")
def search():
    query = request.args.get("q", "").strip()
    page = request.args.get("page", default=1, type=int)

    if page is None or page < 1:
        return jsonify(error="Page must be a positive integer."), 400

    if len(query) > MAX_QUERY_LENGTH:
        return jsonify(error="Search query is too long."), 400

    semantic = request.args.get("semantic", "false").lower() == "true"

    results = engine.search(query, semantic=semantic) if query else []

    total = len(results)
    total_pages = max(1, (total + PAGE_SIZE - 1) // PAGE_SIZE)

    page = min(page, total_pages)
    start = (page - 1) * PAGE_SIZE

    return jsonify(
        query=query,
        total=total,
        page=page,
        page_size=PAGE_SIZE,
        total_pages=total_pages,
        results=results[start:start + PAGE_SIZE]
    )


# ---------- POSTING DETAILS ----------

@app.get("/api/postings/<int:doc_id>")
def posting(doc_id):
    job = engine.jobs.get(doc_id)

    if job is None:
        return jsonify(error="Posting not found."), 404

    return jsonify(doc_id=doc_id, **job)


# ---------- LOCAL DEVELOPMENT ----------

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=int(os.environ.get("PORT", "5000")),
        debug=False
    )