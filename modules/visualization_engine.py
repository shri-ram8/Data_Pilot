"""
Visualization Engine
  • build_chart_data — converts analysis output into a Chart.js-ready JSON payload
  The frontend can render this directly using Chart.js without any extra processing.
"""


CHART_COLORS = [
    "rgba(79, 109, 245, 0.8)",
    "rgba(16, 185, 129, 0.8)",
    "rgba(245, 158, 11, 0.8)",
    "rgba(239, 68, 68, 0.8)",
    "rgba(139, 92, 246, 0.8)",
    "rgba(236, 72, 153, 0.8)",
    "rgba(14, 165, 233, 0.8)",
    "rgba(234, 88, 12, 0.8)",
]


def build_chart_data(intent: dict, analysis_result: dict) -> dict | None:
    """
    Returns a Chart.js config dict, or None if no chart is needed.
    Shape: { "type": ..., "data": {...}, "options": {...} }
    """
    if not intent.get("needs_chart", False):
        return None

    chart_type  = intent.get("chart_type", "bar")
    raw_data    = analysis_result.get("data", [])

    if chart_type == "scatter":
        return _scatter_chart(raw_data, intent)
    if chart_type == "pie":
        return _pie_chart(raw_data, intent)
    if chart_type == "line":
        return _line_chart(raw_data, intent)
    if chart_type == "histogram":
        return _bar_chart(raw_data, intent, label_as="range")

    # Default: bar chart
    return _bar_chart(raw_data, intent)


# ── Chart builders ────────────────────────────────────────────────────────────

def _bar_chart(data: list, intent: dict, label_as: str = "label") -> dict:
    labels = [str(d.get("label", "")) for d in data]
    values = [d.get("value", 0) for d in data]
    col    = intent.get("relevant_columns", ["Value"])[0] if intent.get("relevant_columns") else "Value"

    return {
        "type": "bar",
        "data": {
            "labels": labels,
            "datasets": [{
                "label":           col,
                "data":            values,
                "backgroundColor": CHART_COLORS[:len(values)],
                "borderColor":     [c.replace("0.8", "1") for c in CHART_COLORS[:len(values)]],
                "borderWidth":     1,
            }],
        },
        "options": {
            "responsive":          True,
            "maintainAspectRatio": True,
            "plugins": {
                "legend": {"display": True},
                "title":  {"display": False},
            },
            "scales": {
                "y": {"beginAtZero": True},
            },
        },
    }


def _line_chart(data: list, intent: dict) -> dict:
    labels = [str(d.get("label", "")) for d in data]
    values = [d.get("value", 0) for d in data]
    col    = intent.get("relevant_columns", ["Value"])[-1] if intent.get("relevant_columns") else "Value"

    return {
        "type": "line",
        "data": {
            "labels": labels,
            "datasets": [{
                "label":           col,
                "data":            values,
                "borderColor":     CHART_COLORS[0].replace("0.8", "1"),
                "backgroundColor": CHART_COLORS[0].replace("0.8", "0.15"),
                "fill":            True,
                "tension":         0.3,
            }],
        },
        "options": {
            "responsive":          True,
            "maintainAspectRatio": True,
            "plugins": {"legend": {"display": True}},
            "scales":  {"y": {"beginAtZero": False}},
        },
    }


def _pie_chart(data: list, intent: dict) -> dict:
    labels = [str(d.get("label", "")) for d in data]
    values = [d.get("value", 0) for d in data]
    colors = (CHART_COLORS * ((len(values) // len(CHART_COLORS)) + 1))[:len(values)]

    return {
        "type": "pie",
        "data": {
            "labels": labels,
            "datasets": [{
                "data":            values,
                "backgroundColor": colors,
                "borderWidth":     1,
            }],
        },
        "options": {
            "responsive":          True,
            "maintainAspectRatio": True,
            "plugins": {"legend": {"display": True, "position": "right"}},
        },
    }


def _scatter_chart(data: list, intent: dict) -> dict:
    points = [{"x": d.get("x", 0), "y": d.get("y", 0)} for d in data]
    cols   = intent.get("relevant_columns", ["X", "Y"])
    x_label = cols[0] if len(cols) > 0 else "X"
    y_label = cols[1] if len(cols) > 1 else "Y"

    return {
        "type": "scatter",
        "data": {
            "datasets": [{
                "label":           f"{x_label} vs {y_label}",
                "data":            points,
                "backgroundColor": CHART_COLORS[0],
            }],
        },
        "options": {
            "responsive":          True,
            "maintainAspectRatio": True,
            "plugins": {"legend": {"display": True}},
            "scales": {
                "x": {"title": {"display": True, "text": x_label}},
                "y": {"title": {"display": True, "text": y_label}},
            },
        },
    }
