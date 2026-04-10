"""
Validation Layer
  • validate_upload   — checks file extension, size, non-empty CSV
  • validate_query    — checks question text and dataset_id
"""

import os
from werkzeug.datastructures import FileStorage

ALLOWED_EXTENSIONS = {"csv", "xlsx", "xls", "pdf"}
MAX_FILE_SIZE_BYTES = int(os.getenv("MAX_FILE_SIZE_MB", 10)) * 1024 * 1024


# ── File validation ───────────────────────────────────────────────────────────

def validate_upload(file: FileStorage) -> dict:
    """
    Validates an uploaded file object.
    Returns {"valid": True} or {"valid": False, "error": ...}
    """
    if not file or file.filename == "":
        return {"valid": False, "error": "No file selected."}

    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        return {"valid": False, "error": f"Only CSV files are accepted. Got: .{ext}"}

    # Check file size by seeking to end
    file.stream.seek(0, 2)          # seek to end
    size = file.stream.tell()
    file.stream.seek(0)             # reset for actual reading

    if size == 0:
        return {"valid": False, "error": "Uploaded file is empty."}
    if size > MAX_FILE_SIZE_BYTES:
        mb = MAX_FILE_SIZE_BYTES // (1024 * 1024)
        return {"valid": False, "error": f"File exceeds {mb} MB size limit."}

    return {"valid": True}


# ── Query validation ──────────────────────────────────────────────────────────

def validate_query(question: str, dataset_id) -> dict:
    """
    Validates a user query request.
    Returns {"valid": True} or {"valid": False, "error": ...}
    """
    if not question or not question.strip():
        return {"valid": False, "error": "Question cannot be empty."}
    if len(question.strip()) < 5:
        return {"valid": False, "error": "Question is too short."}
    if len(question) > 1000:
        return {"valid": False, "error": "Question exceeds 1000 character limit."}
    if not dataset_id:
        return {"valid": False, "error": "dataset_id is required."}
    try:
        int(dataset_id)
    except (ValueError, TypeError):
        return {"valid": False, "error": "dataset_id must be a valid integer."}

    return {"valid": True}


# ── Register/Login input validation ──────────────────────────────────────────

def validate_register_input(data: dict) -> dict:
    required = ["username", "email", "password"]
    for field in required:
        if field not in data or not str(data[field]).strip():
            return {"valid": False, "error": f"'{field}' is required."}
    return {"valid": True}


def validate_login_input(data: dict) -> dict:
    for field in ["email", "password"]:
        if field not in data or not str(data[field]).strip():
            return {"valid": False, "error": f"'{field}' is required."}
    return {"valid": True}
