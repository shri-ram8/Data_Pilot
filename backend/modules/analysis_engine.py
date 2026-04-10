"""
Analysis Engine — runs Pandas computations based on Gemini's intent
Updates:
  - Auto-detect target/dependent variable for any dataset
  - Show target variable value (e.g. Species name) when answering min/max questions
  - Exclude Id/Index columns everywhere
"""

import pandas as pd
import numpy as np

# Always exclude these columns — they're just row numbers, not real data
EXCLUDE_COLS = {"id", "Id", "ID", "index", "Index", "row_id", "Row_Id"}


def _clean_numeric(df: pd.DataFrame) -> pd.DataFrame:
    """Return numeric columns with Id/Index excluded."""
    numeric_df = df.select_dtypes(include=[np.number])
    return numeric_df[[c for c in numeric_df.columns if c not in EXCLUDE_COLS]]


def detect_target_column(df: pd.DataFrame) -> str | None:
    """
    Auto-detect the dependent/target variable of a dataset.
    Heuristics (in order):
      1. A categorical column named 'target', 'label', 'class', 'species', 'category', 'type', 'output'
      2. The last column if it's categorical (classic ML convention)
      3. The categorical column with fewest unique values (most likely a label)
    Returns the column name or None if not found.
    """
    cat_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()
    cat_cols = [c for c in cat_cols if c not in EXCLUDE_COLS]

    # Priority names
    priority_names = {"target", "label", "class", "species", "category", "type",
                      "output", "result", "diagnosis", "name", "group", "cluster"}

    for col in cat_cols:
        if col.lower() in priority_names:
            return col

    # Last column if categorical
    last_col = df.columns[-1]
    if last_col in cat_cols:
        return last_col

    # Categorical with fewest unique values
    if cat_cols:
        return min(cat_cols, key=lambda c: df[c].nunique())

    return None


def run_analysis(df: pd.DataFrame, intent: dict) -> dict:
    intent_type   = intent.get("intent_type", "describe")
    params        = intent.get("analysis_params", {})
    relevant_cols = intent.get("relevant_columns", [])
    valid_cols    = [c for c in relevant_cols if c in df.columns and c not in EXCLUDE_COLS]

    try:
        if intent_type == "row_count":
            return _row_count(df)
        elif intent_type == "describe":
            return _describe(df)
        elif intent_type == "show_rows":
            return _show_rows(df, params.get("n", 5))
        elif intent_type == "aggregation":
            return _aggregation(df, params.get("operation", "mean"),
                                params.get("group_by"), params.get("target_column"), valid_cols)
        elif intent_type == "correlation":
            return _correlation(df, valid_cols)
        elif intent_type == "trend":
            return _trend(df, params.get("group_by"), params.get("target_column"))
        elif intent_type == "top_n":
            return _top_n(df, params.get("operation", "max"),
                          params.get("target_column"), params.get("n", 5), valid_cols)
        elif intent_type == "distribution":
            target = params.get("target_column") or (valid_cols[0] if valid_cols else None)
            return _distribution(df, target)
        elif intent_type in ("general_knowledge", "off_topic"):
            return {"result_type": intent_type, "data": [], "summary": ""}
        else:
            return _describe(df)
    except Exception as e:
        print(f"[ANALYSIS ERROR]: {e}")
        return {"result_type": "error", "data": [], "summary": str(e)}


def _row_count(df):
    return {
        "result_type": "row_count",
        "data": [{"label": "Total Rows",    "value": len(df)},
                 {"label": "Total Columns", "value": len(df.columns)}],
        "summary": f"This dataset has {len(df)} rows and {len(df.columns)} columns."
    }


def _describe(df):
    numeric_df = _clean_numeric(df)
    data = []
    for col in df.columns:
        if col in EXCLUDE_COLS:
            continue
        row = {"column": col, "dtype": str(df[col].dtype),
               "nulls": int(df[col].isnull().sum()), "unique": int(df[col].nunique())}
        if col in numeric_df.columns:
            row["min"]  = round(float(df[col].min()), 2)
            row["max"]  = round(float(df[col].max()), 2)
            row["mean"] = round(float(df[col].mean()), 2)
        else:
            row["top_value"] = str(df[col].mode()[0]) if not df[col].empty else "N/A"
        data.append(row)
    return {
        "result_type": "describe",
        "data": data,
        "summary": {"total_rows": len(df), "total_columns": len(df.columns)}
    }


def _show_rows(df, n=5):
    rows = df.head(n).replace({np.nan: None}).to_dict(orient="records")
    return {"result_type": "show_rows", "data": rows, "summary": f"First {min(n, len(df))} rows"}


def _aggregation(df, op, group_by, target, valid_cols):
    numeric_df = _clean_numeric(df)

    # Grouped aggregation (e.g. mean sepal length per species)
    if group_by and group_by in df.columns and target and target in df.columns:
        if op in ("max", "min", "mean", "sum"):
            result = df.groupby(group_by)[target].agg(op).reset_index()
        else:
            result = df.groupby(group_by)[target].mean().reset_index()
        result.columns = ["label", "value"]
        result["value"] = result["value"].round(4)
        return {
            "result_type": "aggregation",
            "data": result.to_dict(orient="records"),
            "summary": f"{op} of {target} grouped by {group_by}",
            "chart_title": f"{op.capitalize()} {target} by {group_by}"
        }

    # Single target column
    if target and target in numeric_df.columns:
        cols = [target]
    else:
        cols = [c for c in valid_cols if c in numeric_df.columns] or list(numeric_df.columns)

    if op == "mean":   values = numeric_df[cols].mean()
    elif op == "sum":  values = numeric_df[cols].sum()
    elif op == "max":  values = numeric_df[cols].max()
    elif op == "min":  values = numeric_df[cols].min()
    else:              values = numeric_df[cols].mean()

    data = [{"label": col, "value": round(float(val), 4)} for col, val in values.items()]
    return {
        "result_type": "aggregation",
        "data": data,
        "summary": f"{op} of numeric columns",
        "chart_title": f"{op.capitalize()} of {', '.join(cols)}"
    }


def _correlation(df, valid_cols):
    numeric_df = _clean_numeric(df)
    cols = [c for c in valid_cols if c in numeric_df.columns] or list(numeric_df.columns)

    if len(cols) >= 2:
        col_x = cols[0]
        col_y = cols[1]
        sample = df[[col_x, col_y]].dropna().head(200)
        data = [
            {"x": round(float(row[col_x]), 4), "y": round(float(row[col_y]), 4)}
            for _, row in sample.iterrows()
        ]
        return {
            "result_type": "scatter",
            "data": data,
            "x_label": col_x,
            "y_label": col_y,
            "summary": f"Scatter: {col_x} vs {col_y}",
            "chart_title": f"{col_x} vs {col_y}"
        }

    corr = numeric_df[cols].corr().round(3)
    data = [{"x": col, "y": idx, "value": corr.loc[idx, col]}
            for col in corr.columns for idx in corr.index]
    return {"result_type": "correlation", "data": data, "summary": "Correlation matrix"}


def _trend(df, group_by, target):
    if not group_by or group_by not in df.columns:
        return _describe(df)
    if not target or target not in df.columns:
        num_cols = _clean_numeric(df).columns
        target = num_cols[0] if len(num_cols) > 0 else None
    if not target:
        return _describe(df)
    result = df.groupby(group_by)[target].sum().reset_index()
    result.columns = ["label", "value"]
    return {
        "result_type": "trend",
        "data": result.to_dict(orient="records"),
        "summary": f"Trend of {target} over {group_by}",
        "chart_title": f"{target} Trend by {group_by}"
    }


def _top_n(df, operation, target, n, valid_cols):
    """
    Returns max/min values WITH the target variable (e.g. Species name).
    Auto-detects the dependent/target column for any dataset.
    """
    numeric_df = _clean_numeric(df)

    # Pick numeric column to compute on
    col = None
    if target and target in numeric_df.columns and target not in EXCLUDE_COLS:
        col = target
    elif valid_cols:
        col = next((c for c in valid_cols if c in numeric_df.columns and c not in EXCLUDE_COLS), None)
    if not col and len(numeric_df.columns) > 0:
        col = list(numeric_df.columns)[0]

    if not col:
        return _describe(df)

    # Auto-detect the dependent/target label column (e.g. Species)
    label_col = detect_target_column(df)

    def _get_label_for_value(val):
        """Find what category/species corresponds to this value."""
        if not label_col or label_col not in df.columns:
            return None
        match = df.loc[df[col] == val, label_col]
        if not match.empty:
            return str(match.values[0])
        return None

    if operation == "both":
        max_val = round(float(df[col].max()), 4)
        min_val = round(float(df[col].min()), 4)

        max_label = _get_label_for_value(max_val)
        min_label = _get_label_for_value(min_val)

        data = [
            {"label": f"Max {col}", "value": max_val, "target_label": max_label},
            {"label": f"Min {col}", "value": min_val, "target_label": min_label},
        ]
        summary = f"Max = {max_val}, Min = {min_val} for {col}"

    elif operation == "min":
        min_val   = round(float(df[col].min()), 4)
        min_label = _get_label_for_value(min_val)
        data      = [{"label": f"Min {col}", "value": min_val, "target_label": min_label}]
        summary   = f"Minimum of {col} = {min_val}"

    else:  # max
        max_val   = round(float(df[col].max()), 4)
        max_label = _get_label_for_value(max_val)
        data      = [{"label": f"Max {col}", "value": max_val, "target_label": max_label}]
        summary   = f"Maximum of {col} = {max_val}"

    return {
        "result_type": "top_n",
        "data": data,
        "summary": summary,
        "target_column": col,
        "label_column": label_col,          # e.g. "Species"
        "chart_title": f"{'Max & Min' if operation == 'both' else operation.capitalize()} of {col}"
    }


def _distribution(df, target):
    if not target or target not in df.columns:
        cat_cols = df.select_dtypes(exclude=[np.number]).columns
        target = cat_cols[0] if len(cat_cols) > 0 else df.columns[0]

    counts = df[target].value_counts().head(10).reset_index()
    counts.columns = ["label", "value"]
    total = counts["value"].sum()

    counts["percentage"] = (counts["value"] / total * 100).round(1)

    return {
        "result_type": "distribution",
        "data": counts.to_dict(orient="records"),
        "summary": f"Distribution of {target}",
        "chart_title": f"Distribution of {target}"
    }
