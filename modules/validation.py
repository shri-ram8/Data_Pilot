"""
Validation — input checks for all routes.
Supports: CSV, Excel, PDF, Word, JSON uploads.
"""

# ── Allowed file extensions ───────────────────────────────────────────────────
ALLOWED_EXTENSIONS = {"csv", "xlsx", "xls", "pdf", "docx", "json"}
MAX_FILE_SIZE_MB   = 50  # 50 MB limit


def _get_ext(filename: str) -> str:
    return filename.rsplit(".", 1)[-1].lower() if "." in filename else ""


# ── Register ──────────────────────────────────────────────────────────────────

def validate_register_input(data: dict) -> dict:
    if not data:
        return {"valid": False, "error": "Request body is required."}
    for field in ("username", "email", "password"):
        if not data.get(field, "").strip():
            return {"valid": False, "error": f"{field} is required."}
    if len(data["password"]) < 6:
        return {"valid": False, "error": "Password must be at least 6 characters."}
    if "@" not in data["email"]:
        return {"valid": False, "error": "Invalid email address."}
    return {"valid": True}


# ── Login ─────────────────────────────────────────────────────────────────────

def validate_login_input(data: dict) -> dict:
    if not data:
        return {"valid": False, "error": "Request body is required."}
    for field in ("email", "password"):
        if not data.get(field, "").strip():
            return {"valid": False, "error": f"{field} is required."}
    return {"valid": True}


# ── Upload ────────────────────────────────────────────────────────────────────

def validate_upload(file) -> dict:
    if not file:
        return {"valid": False, "error": "No file provided."}

    filename = file.filename or ""
    if not filename:
        return {"valid": False, "error": "File has no name."}

    ext = _get_ext(filename)
    if ext not in ALLOWED_EXTENSIONS:
        return {
            "valid": False,
            "error": f"Unsupported file type '.{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS)).upper()}"
        }

    return {"valid": True}


# ── Query ─────────────────────────────────────────────────────────────────────

def validate_query(question, dataset_id) -> dict:
    if not question or not str(question).strip():
        return {"valid": False, "error": "Question is required."}
    if not dataset_id:
        return {"valid": False, "error": "dataset_id is required."}
    try:
        int(dataset_id)
    except (ValueError, TypeError):
        return {"valid": False, "error": "dataset_id must be a number."}
    return {"valid": True}
