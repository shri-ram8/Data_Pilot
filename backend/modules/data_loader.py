import json
import pandas as pd
import numpy as np
import pytesseract

# ── Tesseract path — hardcoded so it always works regardless of PATH ──────────
pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

# ── ALLOWED EXTENSIONS ────────────────────────────────────────────────────────
ALLOWED_EXTENSIONS = {"csv", "xlsx", "xls", "pdf", "docx", "json"}

# ── Max chars to send to Gemini for text files ────────────────────────────────
MAX_TEXT_CHARS = 50000  # 50,000 chars — handles 100+ page PDFs


def get_file_extension(filename: str) -> str:
    return filename.rsplit(".", 1)[-1].lower() if "." in filename else ""


def is_allowed_file(filename: str) -> bool:
    return get_file_extension(filename) in ALLOWED_EXTENSIONS


# ── LOADERS ───────────────────────────────────────────────────────────────────

def load_csv(file_path: str) -> pd.DataFrame:
    """Load CSV — tries multiple encodings gracefully."""
    for enc in ("utf-8", "latin-1", "cp1252"):
        try:
            df = pd.read_csv(file_path, encoding=enc, sep=None, engine="python")
            return df
        except UnicodeDecodeError:
            continue
    raise ValueError("Could not decode the CSV file. Ensure it is UTF-8 or Latin-1 encoded.")


def load_excel(file_path: str) -> pd.DataFrame:
    """Load .xlsx or .xls — reads first sheet by default."""
    try:
        df = pd.read_excel(file_path, engine="openpyxl")
        return df
    except Exception:
        df = pd.read_excel(file_path)
        return df


def load_pdf(file_path: str) -> pd.DataFrame:
    """
    Extract data from PDF with 3 strategies:
    Strategy 1: Extract tables using pdfplumber (normal PDFs with tables)
    Strategy 2: Extract raw text using pdfplumber (normal PDFs without tables)
    Strategy 3: OCR using pytesseract (scanned/image-based PDFs)
    Handles large PDFs (100+ pages) by extracting all text up to MAX_TEXT_CHARS.
    """
    import pdfplumber

    print(f"[PDF LOADER] Opening: {file_path}")

    # ── Strategy 1: Extract tables ────────────────────────────────────────────
    try:
        all_rows  = []
        headers   = None
        has_table = False

        with pdfplumber.open(file_path) as pdf:
            print(f"[PDF LOADER] Total pages: {len(pdf.pages)}")
            for page_num, page in enumerate(pdf.pages):
                table = page.extract_table()
                if table and len(table) > 1:
                    has_table = True
                    if headers is None:
                        headers = [
                            str(h).strip() if h else f"Col_{i}"
                            for i, h in enumerate(table[0])
                        ]
                        all_rows.extend(table[1:])
                    else:
                        all_rows.extend(table[1:])

        if has_table and headers and all_rows:
            clean_rows = []
            for row in all_rows:
                row = list(row) + [""] * (len(headers) - len(row))
                row = row[:len(headers)]
                clean_rows.append([str(v).strip() if v is not None else "" for v in row])

            df = pd.DataFrame(clean_rows, columns=headers)
            df = df.replace("", np.nan).dropna(how="all").reset_index(drop=True)
            print(f"[PDF LOADER] Strategy 1 (tables) SUCCESS: {len(df)} rows")
            return df

    except Exception as e:
        print(f"[PDF LOADER] Strategy 1 failed: {e}")

    # ── Strategy 2: Extract raw text ──────────────────────────────────────────
    try:
        text_rows   = []
        total_chars = 0

        with pdfplumber.open(file_path) as pdf:
            for page_num, page in enumerate(pdf.pages):
                text = page.extract_text()
                if text:
                    for line in text.split("\n"):
                        line = line.strip()
                        if line:
                            text_rows.append({"content": line})
                            total_chars += len(line)
                            if total_chars >= MAX_TEXT_CHARS:
                                print(f"[PDF LOADER] Char limit reached at page {page_num + 1}")
                                break
                if total_chars >= MAX_TEXT_CHARS:
                    break

        if text_rows:
            print(f"[PDF LOADER] Strategy 2 (text) SUCCESS: {len(text_rows)} lines, {total_chars} chars")
            return pd.DataFrame(text_rows)

    except Exception as e:
        print(f"[PDF LOADER] Strategy 2 failed: {e}")

    # ── Strategy 3: OCR for scanned/image PDFs ────────────────────────────────
    print("[PDF LOADER] Trying Strategy 3 — OCR (scanned PDF detected)")
    try:
        ocr_rows    = []
        total_chars = 0

        with pdfplumber.open(file_path) as pdf:
            for page_num, page in enumerate(pdf.pages):
                print(f"[OCR] Processing page {page_num + 1}/{len(pdf.pages)}")

                # Convert PDF page to image
                page_image = page.to_image(resolution=200)
                img        = page_image.original  # PIL Image

                # Run OCR on the image
                ocr_text = pytesseract.image_to_string(img, lang="eng")

                if ocr_text.strip():
                    for line in ocr_text.split("\n"):
                        line = line.strip()
                        if line:
                            ocr_rows.append({"content": line})
                            total_chars += len(line)
                            if total_chars >= MAX_TEXT_CHARS:
                                break

                if total_chars >= MAX_TEXT_CHARS:
                    print(f"[OCR] Char limit reached at page {page_num + 1}")
                    break

        if ocr_rows:
            print(f"[PDF LOADER] Strategy 3 (OCR) SUCCESS: {len(ocr_rows)} lines")
            return pd.DataFrame(ocr_rows)

    except Exception as e:
        print(f"[PDF LOADER] Strategy 3 (OCR) failed: {e}")

    raise ValueError(
        "Could not extract any data from this PDF. "
        "The file may be corrupted, password-protected, or in an unsupported format."
    )


def load_word(file_path: str) -> pd.DataFrame:
    """
    Extract data from a Word .docx file.
    Strategy 1: Extract tables from the document.
    Strategy 2: Extract paragraphs as text rows.
    """
    from docx import Document

    doc = Document(file_path)

    # Strategy 1: Look for tables
    if doc.tables:
        all_rows = []
        headers  = None
        for table in doc.tables:
            for i, row in enumerate(table.rows):
                row_data = [cell.text.strip() for cell in row.cells]
                if i == 0 and headers is None:
                    headers = row_data
                else:
                    all_rows.append(row_data)

        if all_rows and headers:
            df = pd.DataFrame(all_rows, columns=headers)
            df = df.replace("", np.nan).dropna(how="all").reset_index(drop=True)
            print(f"[WORD LOADER] Tables found: {len(df)} rows")
            return df

    # Strategy 2: Extract paragraphs
    paragraphs  = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
    total_chars = 0
    limited     = []
    for p in paragraphs:
        limited.append(p)
        total_chars += len(p)
        if total_chars >= MAX_TEXT_CHARS:
            break

    if limited:
        print(f"[WORD LOADER] Paragraphs extracted: {len(limited)}")
        return pd.DataFrame({"content": limited})

    raise ValueError("No readable data found in the Word document.")


def load_json(file_path: str) -> pd.DataFrame:
    """
    Load a JSON file into a DataFrame.
    Handles: list of dicts, nested dict, single dict.
    """
    with open(file_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    if isinstance(data, list):
        df = pd.DataFrame(data)
    elif isinstance(data, dict):
        for key, val in data.items():
            if isinstance(val, list) and len(val) > 0:
                df = pd.DataFrame(val)
                break
        else:
            df = pd.DataFrame([data])
    else:
        raise ValueError("JSON format not supported. Provide a list of objects or a dict.")

    return df


def load_file(file_path: str, filename: str) -> pd.DataFrame:
    """
    Universal loader — detects file type and calls the right loader.
    Use this single function everywhere.
    """
    ext = get_file_extension(filename)

    if ext == "csv":
        return load_csv(file_path)
    elif ext in ("xlsx", "xls"):
        return load_excel(file_path)
    elif ext == "pdf":
        return load_pdf(file_path)
    elif ext == "docx":
        return load_word(file_path)
    elif ext == "json":
        return load_json(file_path)
    else:
        raise ValueError(
            f"Unsupported file type: .{ext}. "
            f"Supported: CSV, Excel, PDF, Word, JSON"
        )


# ── SCHEMA ────────────────────────────────────────────────────────────────────

def get_schema_info(df: pd.DataFrame) -> dict:
    """
    Builds schema dict with column names, dtypes, null counts, sample values.
    Stored as JSON in DB and passed to Gemini as context.
    """
    schema = {}
    for col in df.columns:
        sample_vals = df[col].dropna().head(3).tolist()
        sample_vals = [
            v.item() if hasattr(v, "item") else v
            for v in sample_vals
        ]
        schema[col] = {
            "dtype":         str(df[col].dtype),
            "null_count":    int(df[col].isna().sum()),
            "sample_values": sample_vals,
        }
    return schema


def schema_to_text(schema: dict) -> str:
    """Converts schema dict to human-readable string for Gemini prompts."""
    lines = []
    for col, info in schema.items():
        lines.append(
            f"  - {col} ({info['dtype']}): "
            f"{info['null_count']} nulls, "
            f"samples: {info.get('sample_values', info.get('sample', []))}"
        )
    return "\n".join(lines)


# ── PREPROCESSOR ──────────────────────────────────────────────────────────────

def preprocess(df: pd.DataFrame) -> pd.DataFrame:
    """
    Cleans the DataFrame:
      1. Strip whitespace from column names
      2. Strip whitespace from string columns
      3. Attempt to infer better dtypes for object columns
      4. Replace inf values with NaN
      5. Reset index
    """
    df = df.copy()

    # 1. Clean column names
    df.columns = [str(c).strip() for c in df.columns]

    # 2. Strip string values
    str_cols = df.select_dtypes(include="object").columns
    for col in str_cols:
        df[col] = df[col].astype(str).str.strip()
        df[col] = df[col].replace("nan", np.nan)

    # 3. Try to convert object cols to numeric or datetime
    for col in list(str_cols):
        converted = pd.to_numeric(df[col], errors="coerce")
        if converted.notna().sum() > 0.7 * len(df):
            df[col] = converted
            continue
        try:
            converted_dt = pd.to_datetime(
                df[col], errors="coerce", infer_datetime_format=True
            )
            if converted_dt.notna().sum() > 0.7 * len(df):
                df[col] = converted_dt
        except Exception:
            pass

    # 4. Replace inf
    df.replace([np.inf, -np.inf], np.nan, inplace=True)

    # 5. Reset index
    df.reset_index(drop=True, inplace=True)

    return df


# ── DB HELPER ─────────────────────────────────────────────────────────────────

def build_columns_meta(df: pd.DataFrame) -> str:
    """Returns JSON string of schema info to store in the DB."""
    return json.dumps(get_schema_info(df), default=str)
