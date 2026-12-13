import json
import time
from datetime import datetime, timezone
from threading import Lock
from flask import Blueprint, jsonify, request
from indexing import text_columns, tokenize

MAX_FILE_BYTES = 2_000_000    #largest upload accepted
MAX_BATCH = 100               #postings allowed in one JSON file
MAX_DESCRIPTION = 100_000     #characters

#short names a person may type ->
ALIASES = {
    "company": "company_name",
    "type": "formatted_work_type",
    "work_type": "formatted_work_type",
    "experience": "formatted_experience_level",
    "skills": "skills_desc",
    "url": "job_posting_url",
}

#optional columns that the posting detail page can display.
OPTIONAL_FIELDS = ("min_salary", "max_salary", "med_salary", "currency",
                   "pay_period", "remote_allowed", "application_type")

#one lock so two people adding at once cannot receive the same document or word ID
add_lock = Lock()

def clean_row(raw):
    #mormalising keys and values of one posting and check required fields
    row = {}
    for key, value in raw.items():
        key = str(key).strip().lower().replace(" ", "_")
        key = ALIASES.get(key, key)
        if value is None:
            continue
        if isinstance(value, list):
            value = ", ".join(str(item) for item in value)
        value = str(value).strip()
        #keep line breaks in the description. collapse spaces everywhere else
        row[key] = value if key == "description" else " ".join(value.split())
    for field in ("title", "company_name", "description"):
        if not row.get(field):
            raise ValueError(f"Missing required field: {field}")
    if len(row["description"]) > MAX_DESCRIPTION:
        raise ValueError("Description is too long.")
    if not tokenize(row["title"]):
        raise ValueError("Title must contain letters or numbers.")
    return row

def parse_text(text):
    row = {}
    lines = text.splitlines()
    for index, line in enumerate(lines):
        key, separator, value = line.partition(":")
        key = key.strip().lower()
        if key == "description":
            #everything after "Description:" 
            row["description"] = "\n".join([value] + lines[index + 1:]).strip()
            break
        if separator and key:
            row[key] = value.strip()
    return row

def make_forward_record(doc_id, row, lexicon, next_id):
    words = {}      #word -> [frequency, field_mask, first_description_position]
    doc_len = 0
    for bit, column in enumerate(text_columns):
        text = row.get(column)
        if not text:
            continue
        flag = 1 << bit
        for position, word in enumerate(tokenize(text), start=1):
            doc_len += 1
            info = words.setdefault(word, [0, 0, 0])
            info[0] += 1
            info[1] |= flag
            if column == "description" and info[2] == 0:
                info[2] = position

    new_words = {}  #words missing from the lexicon get fresh IDs
    entries = []
    for word, info in words.items():
        word_id = lexicon.get(word)
        if word_id is None:
            word_id = next_id
            next_id += 1
            new_words[word] = word_id
        entries.append((word_id, info))

    flat = []
    for word_id, (frequency, mask, position) in sorted(entries, key=lambda e: e[0]):
        flat.extend((word_id, frequency, mask, position))
    return {"d": doc_id, "len": doc_len, "t": flat}, new_words, list(words)

def listed_time_ms(row):
    """Milliseconds since 1970 for the posted date chosen in the form (YYYY-MM-DD)."""
    now = int(time.time() * 1000)
    try:
        day = datetime.strptime(row.get("posted_date", ""), "%Y-%m-%d")
        chosen = int(day.replace(tzinfo=timezone.utc).timestamp() * 1000)
    except ValueError:
        return now              #missing or invalid date (use the current time)
    return min(chosen, now)     #a future date cannot rank above "now"

def views_count(row):
    try:
        return max(0, min(int(float(row.get("views", 0))), 1_000_000_000))
    except (ValueError, OverflowError):
        return 0

def make_metadata(doc_id, row):
    description = row["description"]
    metadata = {
        "job_id": f"new-{doc_id}",
        "title": row["title"],
        "company": row["company_name"],
        "location": row.get("location", ""),
        "views": str(views_count(row)),
        "applies": "0",
        "listed_time": str(listed_time_ms(row)),        #milliseconds, like the dataset
        "url": row.get("job_posting_url", ""),
        "snippet": " ".join(description[:400].split())[:200],
        "description": description,
        "type": row.get("formatted_work_type", ""),
        "experience": row.get("formatted_experience_level", ""),
        "formatted_experience_level": row.get("formatted_experience_level", ""),
        "skills_desc": row.get("skills_desc", ""),
    }
    for field in OPTIONAL_FIELDS:
        metadata[field] = row.get(field, "")
    return metadata

def create_blueprint(engine, autocomplete):
    bp = Blueprint("add_posting", __name__)

    def add_job(row):
        with add_lock:
            doc_id = max(engine.jobs, default=-1) + 1
            next_id = max(engine.used_ids, default=0) + 1
            record, new_words, words = make_forward_record(
                doc_id, row, engine.lexicon, next_id)
            # Writes barrel postings, saves a receipt file, then makes it searchable.
            engine.add_document(record, make_metadata(doc_id, row), new_words)
            for word in words:
                autocomplete.add(word, 1)
        return doc_id

    def add_all(raw_rows):
        if not raw_rows or len(raw_rows) > MAX_BATCH:
            return jsonify(error=f"Send between 1 and {MAX_BATCH} postings."), 400
        try:
            #validate everything first so a bad posting adds nothing.
            rows = []
            for raw in raw_rows:
                if not isinstance(raw, dict):
                    raise ValueError("Each posting must be a JSON object.")
                rows.append(clean_row(raw))
            ids = [add_job(row) for row in rows]
        except ValueError as error:
            return jsonify(error=str(error)), 400
        return jsonify(added=ids), 201

    @bp.post("/api/postings")
    def add_manual():
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify(error="Send a JSON object."), 400
        return add_all([data])

    @bp.post("/api/postings/upload")
    def add_file():
        file = request.files.get("file")
        if file is None or not file.filename:
            return jsonify(error="Choose a .json or .txt file."), 400
        raw = file.read(MAX_FILE_BYTES + 1)
        if len(raw) > MAX_FILE_BYTES:
            return jsonify(error="File is too large."), 413
        text = raw.decode("utf-8-sig", errors="replace")
        name = file.filename.lower()
        try:
            if name.endswith(".json"):
                data = json.loads(text)
                rows = data if isinstance(data, list) else [data]
            elif name.endswith(".txt"):
                rows = [parse_text(text)]
            else:
                return jsonify(error="Only .json and .txt files are supported."), 400
        except ValueError:
            return jsonify(error="The file is not valid JSON."), 400
        return add_all(rows)

    return bp