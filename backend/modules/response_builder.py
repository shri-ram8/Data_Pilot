"""
Response Builder
  • success_response  — wraps data in a standard success envelope
  • error_response    — wraps error message in a standard error envelope
"""

from flask import jsonify


def success_response(data: dict, status_code: int = 200):
    """Returns a standardized JSON success response."""
    return jsonify({"success": True, **data}), status_code


def error_response(message: str, status_code: int = 400):
    """Returns a standardized JSON error response."""
    return jsonify({"success": False, "error": message}), status_code
