

import json
import pandas as pd
import numpy as np


# ── Loader ────────────────────────────────────────────────────────────────────

def load_csv(file_path: str) -> pd.DataFrame:
    """
    Load a CSV file into a Pandas DataFrame.
    Tries to infer separators and encodings gracefully.
    """
    for enc in ("utf-8", "latin-1", "cp1252"):
        try:
            df = pd.read_csv(file_path, encoding=enc, sep=None, engine="python")
            return df
        except UnicodeDecodeError:
            continue
    raise ValueError("Could not decode the CSV file. Ensure it is UTF-8 or Latin-1 encoded.")



# ── Schema extractor (for Gemini prompt) ─────────────────────────────────────

def get_schema_info(df: pd.DataFrame) -> dict:
    """
    Builds a schema dict with column names, dtypes, null counts, and 3 sample values.
    Stored as JSON in the DB; also passed to Gemini as context.
    """
    schema = {}
    for col in df.columns:
        sample_vals = df[col].dropna().head(3).tolist()
        # Make JSON-serializable
        sample_vals = [
            v.item() if hasattr(v, "item") else v
            for v in sample_vals
        ]
        schema[col] = {
            "dtype":      str(df[col].dtype),
            "null_count": int(df[col].isna().sum()),
            "sample":     sample_vals,
        }
    return schema


def schema_to_text(schema: dict) -> str:
    """Converts schema dict to a human-readable string for Gemini prompts."""
    lines = []
    for col, info in schema.items():
        lines.append(
            f"  - {col} ({info['dtype']}): "
            f"{info['null_count']} nulls, "
            f"samples: {info['sample']}"
        )
    return "\n".join(lines)


# ── Preprocessor ─────────────────────────────────────────────────────────────

def preprocess(df: pd.DataFrame) -> pd.DataFrame:
    """
    Cleans the DataFrame:
      1. Strip whitespace from column names
      2. Strip whitespace from string columns
      3. Attempt to infer better dtypes for object columns
      4. Replace inf values with NaN
    """
    df = df.copy()

    # 1. Clean column names
    df.columns = df.columns.str.strip()

    # 2. Strip string values
    str_cols = df.select_dtypes(include="object").columns
    for col in str_cols:
        df[col] = df[col].str.strip()

    # 3. Try to convert object cols to numeric or datetime
    for col in str_cols:
        # Try numeric
        converted = pd.to_numeric(df[col], errors="coerce")
        if converted.notna().sum() > 0.7 * len(df):   # >70% convertible → numeric
            df[col] = converted
            continue
        # Try datetime
        try:
            converted_dt = pd.to_datetime(df[col], errors="coerce", infer_datetime_format=True)
            if converted_dt.notna().sum() > 0.7 * len(df):
                df[col] = converted_dt
        except Exception:
            pass

    # 4. Replace inf
    df.replace([np.inf, -np.inf], np.nan, inplace=True)

    return df


# ── Column meta for DB storage ────────────────────────────────────────────────

def build_columns_meta(df: pd.DataFrame) -> str:
    """Returns JSON string of schema info to store in the DB."""
    return json.dumps(get_schema_info(df), default=str)
def load_excel(file_path: str) -> pd.DataFrame:
    """Load .xlsx or .xls into a DataFrame."""
    return pd.read_excel(file_path)


def load_pdf(file_path: str) -> pd.DataFrame:
    """Extract first table found in a PDF into a DataFrame."""
    import pdfplumber
    rows = []
    with pdfplumber.open(file_path) as pdf:
        for page in pdf.pages:
            table = page.extract_table()
            if table:
                rows.extend(table)
    if not rows:
        raise ValueError("No table data found in PDF.")
    # First row as header
    df = pd.DataFrame(rows[1:], columns=rows[0])
    return df