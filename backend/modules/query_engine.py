"""
Query Engine — Gemini-powered intent detection + answer generation
Features: Conversational memory, follow-up suggestions, direct answers first,
          Id column exclusion, auto dataset summary on upload,
          Target/dependent variable shown in min/max answers (e.g. Species name).
"""

import json
import re
import os
from google import genai

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

# Columns to always exclude from analysis
EXCLUDE_COLS = {"id", "Id", "ID", "index", "Index", "row_id", "Row_Id"}


def get_gemini_intent(question: str, schema: dict, sample_rows: list = None,
                      conversation_history: list = None) -> dict:
    columns_list = list(schema.keys())
    columns_desc = ""
    for col, info in schema.items():
        columns_desc += f"  - {col}: {info.get('dtype', 'unknown')} | sample values: {info.get('sample_values', [])}\n"

    sample_str = ""
    if sample_rows:
        sample_str = f"\nSample data (first 3 rows):\n{json.dumps(sample_rows[:3], indent=2)}"

    # ── Conversational memory block ────────────────────────────────────────
    memory_str = ""
    if conversation_history:
        memory_str = "\n\nCONVERSATION HISTORY (last 3 exchanges — use this to understand follow-up questions):\n"
        for item in conversation_history[-3:]:
            memory_str += f"  User asked: \"{item['question']}\"\n"
            memory_str += f"  AI answered: \"{item['answer'][:120]}...\"\n\n"
        memory_str += "If the current question uses words like 'it', 'that', 'the same', 'those', 'which one', resolve them using the conversation history above.\n"

    prompt = f"""You are an expert AI data analyst. A user uploaded a dataset and is asking questions about it.

Dataset columns:
{columns_desc}
{sample_str}
{memory_str}

User question: "{question}"

YOUR TASKS:
1. Check if the question is related to this dataset. If NOT related, set intent_type = "off_topic".
2. Detect the correct intent and extract parameters.
3. Write a SHORT, DIRECT explanation — lead with the answer concept, no filler words.

CRITICAL EXPLANATION RULES:
- NEVER start with "You're curious about..." or "You're asking about..." or "To understand..."
- NEVER use placeholder words like X, Y, [value], or [number]
- START directly with what the answer is about. Example: "The minimum sepal length is the smallest sepal measurement in this dataset."
- Keep it under 60 words
- Be warm but DIRECT — a non-technical person should instantly understand

IMPORTANT — EXCLUDE THESE COLUMNS ALWAYS:
- NEVER use "Id", "ID", "id", "index", "Index", "row_id" columns in any analysis
- These are just row numbers, not real data
- Always pick the most meaningful data column the user is asking about
- Available meaningful columns (ignore Id/Index): {[c for c in columns_list if c not in EXCLUDE_COLS]}

CONVERSATIONAL FOLLOW-UP RULES:
- If the user says "which one", "what about it", "compare that", "the same", "those" — use conversation history to figure out what column/topic they mean
- If user asks "plot that" after asking about petal length → target_column = "PetalLengthCm"

INTENT DETECTION RULES:
- "how many rows / how many entries / row count / dataset size / how large / how big" → intent_type="row_count", needs_chart=false
- "plot / chart / graph / visualize / show chart / draw" → intent_type="aggregation", needs_chart=true, chart_type="bar"
- "mean / average / avg" → intent_type="aggregation", operation="mean", needs_chart=true, chart_type="bar"
- "sum / total" → intent_type="aggregation", operation="sum", needs_chart=true, chart_type="bar"
- "max / maximum / highest / largest / biggest / which has the most / longest / widest" → intent_type="top_n", operation="max", needs_chart=true, chart_type="bar"
- "min / minimum / lowest / smallest / which has the least / shortest" → intent_type="top_n", operation="min", needs_chart=true, chart_type="bar"
- "max and min / maximum and minimum / range / both" → intent_type="top_n", operation="both", needs_chart=true, chart_type="bar"
- "count / how many [category] / frequency / distribution / breakdown / pie / which species" → intent_type="distribution", needs_chart=true, chart_type="pie"
- "correlation / relationship / compare columns / vs / versus" → intent_type="correlation", needs_chart=true, chart_type="scatter"
- "first rows / show rows / sample / preview / head / show data / show me data / show me" → intent_type="show_rows", needs_chart=false
- "what is this dataset / describe / overview / summary / tell me about / what does this data contain" → intent_type="describe", needs_chart=false
- "what does [column] mean / explain [column] / what is [column] / define [column]" → intent_type="general_knowledge", needs_chart=false
- Anything unrelated to the dataset → intent_type="off_topic"

COLUMN MATCHING RULES:
- "sepal length" → "SepalLengthCm", "petal width" → "PetalWidthCm", "species" → "Species"
- "which flower / which species / which type has highest/lowest" → group_by="Species", use aggregation with operation="mean" or "max"
- If user asks "which species has highest petal length" → intent_type="aggregation", group_by="Species", target_column="PetalLengthCm", operation="max" or "mean"

CHART RULES:
- Numeric column + plot/max/min/mean → chart_type="bar"
- Category column (Species) + count/distribution → chart_type="pie"
- Two numeric columns + correlation/vs → chart_type="scatter"
- group_by + target → chart_type="bar" (grouped)

Return ONLY valid JSON — no markdown, no backticks, no extra text:
{{
  "intent_type": "row_count | describe | show_rows | aggregation | correlation | trend | top_n | distribution | general_knowledge | off_topic",
  "relevant_columns": ["exact column names"],
  "needs_chart": true or false,
  "chart_type": "bar | line | pie | scatter | null",
  "analysis_params": {{
    "operation": "mean | sum | count | max | min | both | corr | head | describe",
    "group_by": null,
    "target_column": "exact column name or null",
    "n": 5
  }},
  "explanation": "SHORT direct explanation — NO filler, NO placeholders.",
  "follow_up_questions": ["Question 1?", "Question 2?", "Question 3?"]
}}

FOLLOW-UP QUESTIONS RULE:
- Always suggest exactly 3 smart follow-up questions the user might want to ask next
- Make them specific to the current question and dataset columns
- Examples: "Which species has the highest petal length?", "Plot petal length by species", "What is the average sepal width?"
"""

    try:
        print(f"\n[Gemini CALLING] model=gemini-2.5-flash | question='{question}'")
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt
        )
        raw = response.text
        print(f"[Gemini RAW]: {raw[:400]}")
        cleaned = re.sub(r"```json|```", "", raw).strip()
        result = json.loads(cleaned)
        print(f"[Gemini OK]: intent={result.get('intent_type')} | needs_chart={result.get('needs_chart')} | target={result.get('analysis_params',{}).get('target_column')}")
        print(f"[Gemini EXPLANATION]: {result.get('explanation','')[:100]}")
        return result
    except Exception as e:
        print(f"[Gemini ERROR]: {e}")
        return keyword_fallback(question, schema)


def get_gemini_answer(question: str, intent: dict, analysis_result: dict,
                      df_info: dict, conversation_history: list = None) -> str:
    """
    Builds the final answer — direct answer FIRST, then context, then data.
    Now includes target variable (e.g. Species) in min/max answers.
    """
    base_explanation   = intent.get("explanation", "")
    intent_type        = intent.get("intent_type", "describe")
    data               = analysis_result.get("data", [])
    follow_up_raw      = intent.get("follow_up_questions", [])
    label_col          = analysis_result.get("label_column", None)  # e.g. "Species"

    # Build follow-up block
    follow_up_block = ""
    if follow_up_raw and intent_type not in ("off_topic",):
        suggestions = follow_up_raw[:3]
        follow_up_block = "\n\n💡 **You might also ask:**\n" + "\n".join(f"- {q}" for q in suggestions)

    # ── Off topic ─────────────────────────────────────────────────────────────
    if intent_type == "off_topic":
        return (base_explanation or
                "I can only answer questions about your uploaded dataset. Please ask something related to the data!")

    # ── General knowledge (column explanations, concepts) ─────────────────────
    if intent_type == "general_knowledge":
        return base_explanation + follow_up_block

    # ── Row count ─────────────────────────────────────────────────────────────
    if intent_type == "row_count":
        rows = df_info.get("rows", "?")
        cols = df_info.get("cols", "?")
        return (f"This dataset has **{rows} rows** (entries) and **{cols} columns** (fields)."
                + follow_up_block)

    # ── Aggregation (mean, sum, etc.) ─────────────────────────────────────────
    if intent_type == "aggregation" and data:
        numbers = []
        for row in data[:10]:
            label = row.get("label", row.get("column", ""))
            value = row.get("value", "")
            val_str = f"{float(value):.4f}" if isinstance(value, (int, float)) else str(value)
            numbers.append(f"**{label}** = {val_str}")
        result_block = "\n\n📊 Results:\n" + "\n".join(numbers)
        return base_explanation + result_block + follow_up_block

    # ── Distribution (counts, pie) ────────────────────────────────────────────
    if intent_type == "distribution" and data:
        total = sum(r.get("value", 0) for r in data)
        counts = []
        for row in data[:8]:
            val = row.get("value", 0)
            pct = f" ({round(val/total*100, 1)}%)" if total > 0 else ""
            counts.append(f"**{row.get('label','')}**: {val}{pct}")
        result_block = "\n\n📊 Breakdown:\n" + "\n".join(counts)
        return base_explanation + result_block + follow_up_block

    # ── Top N (max / min / both) ──────────────────────────────────────────────
    if intent_type == "top_n" and data:
        lines = []
        for r in data:
            val = r.get("value", "")
            val_str = f"{float(val):.4f}" if isinstance(val, (int, float)) else str(val)
            label = r.get("label", "")
            target_label = r.get("target_label")  # e.g. "Iris-setosa"

            # Build species/target suffix if available
            label_suffix = ""
            if target_label and label_col:
                label_suffix = f" → **{label_col}**: {target_label}"

            if label.startswith("Max"):
                lines.append(f"🔺 **{label}**: {val_str}{label_suffix}")
            elif label.startswith("Min"):
                lines.append(f"🔻 **{label}**: {val_str}{label_suffix}")
            else:
                lines.append(f"**{label}**: {val_str}{label_suffix}")

        direct = _build_direct_top_n_answer(data, intent, label_col)
        result_block = "\n\n📊 Results:\n" + "\n".join(lines)
        return direct + "\n\n" + base_explanation + result_block + follow_up_block

    # ── Show rows ─────────────────────────────────────────────────────────────
    if intent_type == "show_rows" and data:
        rows_text = []
        for i, row in enumerate(data[:5], 1):
            row_str = " | ".join(f"{k}: {v}" for k, v in list(row.items())[:6])
            rows_text.append(f"Row {i}: {row_str}")
        return ("Here are the first rows of your dataset:\n\n"
                + "\n".join(rows_text) + follow_up_block)

    # ── Describe ──────────────────────────────────────────────────────────────
    if intent_type == "describe" and data:
        rows = df_info.get("rows", "?")
        cols = df_info.get("cols", "?")
        direct = f"This dataset has **{rows} rows** and **{cols} columns**.\n\n"
        numeric_cols = [r for r in data if "mean" in r]
        stats = []
        for r in numeric_cols[:5]:
            mean_val = r.get('mean', '?')
            min_val  = r.get('min', '?')
            max_val  = r.get('max', '?')
            if isinstance(mean_val, float): mean_val = f"{mean_val:.2f}"
            if isinstance(min_val,  float): min_val  = f"{min_val:.2f}"
            if isinstance(max_val,  float): max_val  = f"{max_val:.2f}"
            stats.append(f"**{r['column']}**: avg={mean_val}, min={min_val}, max={max_val}")
        stats_block = "\n\n📊 Quick stats:\n" + "\n".join(stats) if stats else ""
        return direct + base_explanation + stats_block + follow_up_block

    return (base_explanation + follow_up_block if base_explanation
            else _manual_answer(intent_type, data, df_info) + follow_up_block)


def get_auto_summary(df_info: dict, schema: dict, sample_rows: list) -> str:
    """Called right after upload — gives an intelligent auto-summary of the dataset."""
    columns_desc = ""
    for col, info in schema.items():
        if col not in EXCLUDE_COLS:
            columns_desc += f"  - {col}: {info.get('dtype', 'unknown')} | sample: {info.get('sample_values', [])}\n"

    prompt = f"""A user just uploaded a dataset. Write a friendly, intelligent welcome message analyzing this dataset.

Dataset info:
- Filename: {df_info.get('filename', 'dataset')}
- Rows: {df_info.get('rows', '?')}
- Columns: {df_info.get('cols', '?')}
- Column details:
{columns_desc}

Write a 3-4 sentence welcome message that:
1. First line: Say exactly what this dataset contains (e.g. "I've analyzed your Iris flower dataset!")
2. Mention total rows and columns count
3. Mention what kind of data/topic it covers (flowers, sales, employees, etc.)
4. End with 2-3 example questions they can ask (as bullet points starting with -)

Rules:
- Be friendly and enthusiastic
- Keep it SHORT — max 80 words
- Use **bold** for important numbers and names
- Do NOT say "I" at the start — start with the dataset name or topic
- NEVER use placeholder values
"""

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt
        )
        return response.text.strip()
    except Exception as e:
        print(f"[AUTO SUMMARY ERROR]: {e}")
        cols     = df_info.get('cols', '?')
        rows     = df_info.get('rows', '?')
        filename = df_info.get('filename', 'your dataset')
        return (f"✅ **{filename}** has been uploaded successfully!\n\n"
                f"It contains **{rows} rows** and **{cols} columns**.\n\n"
                f"💡 Try asking:\n- What is the average of each column?\n"
                f"- Show me a chart of the data\n- Which category has the most entries?")


def _build_direct_top_n_answer(data: list, intent: dict, label_col: str = None) -> str:
    """
    Builds a one-line direct answer for max/min questions.
    Now includes the target/dependent variable name (e.g. Species: Iris-setosa).
    """
    operation = intent.get("analysis_params", {}).get("operation", "max")
    target    = intent.get("analysis_params", {}).get("target_column", "")

    if not data:
        return ""

    def _label_str(row):
        """Build '(Species: Iris-setosa)' suffix if target label exists."""
        tl = row.get("target_label")
        if tl and label_col:
            return f" (**{label_col}**: {tl})"
        return ""

    if operation == "both":
        max_row = next((r for r in data if str(r.get("label", "")).startswith("Max")), None)
        min_row = next((r for r in data if str(r.get("label", "")).startswith("Min")), None)
        parts = []
        if max_row:
            val = max_row.get("value", "")
            val_str = f"{float(val):.4f}" if isinstance(val, (int, float)) else str(val)
            parts.append(f"Maximum {target} = **{val_str}**{_label_str(max_row)}")
        if min_row:
            val = min_row.get("value", "")
            val_str = f"{float(val):.4f}" if isinstance(val, (int, float)) else str(val)
            parts.append(f"Minimum {target} = **{val_str}**{_label_str(min_row)}")
        return " | ".join(parts)

    elif operation == "min":
        val     = data[0].get("value", "")
        val_str = f"{float(val):.4f}" if isinstance(val, (int, float)) else str(val)
        return f"Minimum {target} = **{val_str}**{_label_str(data[0])}"

    else:
        val     = data[0].get("value", "")
        val_str = f"{float(val):.4f}" if isinstance(val, (int, float)) else str(val)
        return f"Maximum {target} = **{val_str}**{_label_str(data[0])}"


def _manual_answer(intent_type: str, data: list, df_info: dict) -> str:
    """Fallback if Gemini completely fails."""
    columns = df_info.get("columns", [])
    rows    = df_info.get("rows", "?")
    cols    = df_info.get("cols", "?")

    if intent_type == "row_count":
        return f"This dataset has **{rows} rows** and **{cols} columns**."

    if intent_type == "aggregation" and data:
        lines = [f"{r.get('label','')}: {round(float(r.get('value',0)),4) if isinstance(r.get('value',0),(int,float)) else r.get('value','')}"
                 for r in data[:10]]
        return "Computed values:\n" + "\n".join(lines)

    if intent_type == "show_rows" and data:
        lines = [f"Row {i+1}: " + " | ".join(f"{k}: {v}" for k, v in list(r.items())[:6])
                 for i, r in enumerate(data[:5])]
        return "First rows:\n" + "\n".join(lines)

    if intent_type == "distribution" and data:
        lines = [f"{r.get('label','')}: {r.get('value','')}" for r in data[:8]]
        return "Distribution:\n" + "\n".join(lines)

    if intent_type == "top_n" and data:
        lines = []
        for r in data[:6]:
            val = r.get('value', '')
            val_str = f"{float(val):.4f}" if isinstance(val, (int, float)) else str(val)
            tl = r.get("target_label")
            suffix = f" (Species: {tl})" if tl else ""
            lines.append(f"{r.get('label','')}: {val_str}{suffix}")
        return "Values:\n" + "\n".join(lines)

    return f"This dataset has {rows} rows and {cols} columns: {', '.join(columns)}. Ask me anything about it!"


def keyword_fallback(question: str, schema: dict) -> dict:
    """Rule-based fallback when Gemini API fails completely."""
    q       = question.lower()
    columns = [c for c in schema.keys() if c not in EXCLUDE_COLS]

    mentioned_col = None
    for col in columns:
        if col.lower() in q or col.lower().replace("cm", "") in q or col.lower().replace("_", " ") in q:
            mentioned_col = col
            break

    default_followups = ["What is the average of all columns?", "Show me the data distribution", "Plot a chart of the data"]

    if any(w in q for w in ["how many rows", "how many entries", "row count", "how large", "how big", "dataset size"]):
        return {"intent_type": "row_count", "relevant_columns": [], "needs_chart": False,
                "chart_type": None, "analysis_params": {"operation": "describe", "group_by": None, "target_column": None, "n": 5},
                "explanation": "", "follow_up_questions": default_followups}

    if any(w in q for w in ["plot", "visualize", "chart", "graph", "draw"]):
        col = mentioned_col or columns[0]
        return {"intent_type": "aggregation", "relevant_columns": [col], "needs_chart": True,
                "chart_type": "bar", "analysis_params": {"operation": "mean", "group_by": None, "target_column": col, "n": 5},
                "explanation": f"Here is a chart showing the mean values of {col} from your dataset.",
                "follow_up_questions": default_followups}

    if any(w in q for w in ["mean", "average", "avg"]):
        return {"intent_type": "aggregation", "relevant_columns": [mentioned_col] if mentioned_col else columns,
                "needs_chart": True, "chart_type": "bar",
                "analysis_params": {"operation": "mean", "group_by": None, "target_column": mentioned_col, "n": 5},
                "explanation": f"Here are the average values{' for ' + mentioned_col if mentioned_col else ' for all numeric columns'}.",
                "follow_up_questions": default_followups}

    if any(w in q for w in ["max", "maximum", "highest", "largest"]) and any(w in q for w in ["min", "minimum", "lowest", "smallest"]):
        col = mentioned_col or columns[0]
        return {"intent_type": "top_n", "relevant_columns": [col], "needs_chart": True, "chart_type": "bar",
                "analysis_params": {"operation": "both", "group_by": None, "target_column": col, "n": 5},
                "explanation": f"The maximum and minimum values for {col} in this dataset.",
                "follow_up_questions": default_followups}

    if any(w in q for w in ["max", "maximum", "highest", "largest"]):
        col = mentioned_col or columns[0]
        return {"intent_type": "top_n", "relevant_columns": [col], "needs_chart": True, "chart_type": "bar",
                "analysis_params": {"operation": "max", "group_by": None, "target_column": col, "n": 5},
                "explanation": f"The maximum value for {col} in this dataset.",
                "follow_up_questions": default_followups}

    if any(w in q for w in ["min", "minimum", "lowest", "smallest"]):
        col = mentioned_col or columns[0]
        return {"intent_type": "top_n", "relevant_columns": [col], "needs_chart": True, "chart_type": "bar",
                "analysis_params": {"operation": "min", "group_by": None, "target_column": col, "n": 5},
                "explanation": f"The minimum value for {col} in this dataset.",
                "follow_up_questions": default_followups}

    if any(w in q for w in ["first row", "head", "show rows", "sample", "preview", "show data", "show me"]):
        return {"intent_type": "show_rows", "relevant_columns": columns, "needs_chart": False,
                "chart_type": None, "analysis_params": {"operation": "head", "group_by": None, "target_column": None, "n": 5},
                "explanation": "Here are the first few rows of your dataset.",
                "follow_up_questions": default_followups}

    if any(w in q for w in ["count", "how many", "distribution", "frequency", "breakdown"]):
        col = mentioned_col or columns[-1]
        return {"intent_type": "distribution", "relevant_columns": [col], "needs_chart": True, "chart_type": "pie",
                "analysis_params": {"operation": "count", "group_by": None, "target_column": col, "n": 5},
                "explanation": f"Here is the distribution of {col} in your dataset.",
                "follow_up_questions": default_followups}

    if any(w in q for w in ["correlation", "relationship", "corr", "compare", "vs", "versus"]):
        return {"intent_type": "correlation", "relevant_columns": columns, "needs_chart": True, "chart_type": "scatter",
                "analysis_params": {"operation": "corr", "group_by": None, "target_column": None, "n": 5},
                "explanation": "Here is the correlation between the numeric columns in your dataset.",
                "follow_up_questions": default_followups}

    return {"intent_type": "describe", "relevant_columns": columns, "needs_chart": False, "chart_type": None,
            "analysis_params": {"operation": "describe", "group_by": None, "target_column": None, "n": 5},
            "explanation": f"This dataset has {len(columns)} columns: {', '.join(columns)}. Ask me anything about it!",
            "follow_up_questions": default_followups}
