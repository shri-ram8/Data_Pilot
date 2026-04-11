"""
Auth Module
  • register_user  — validate input, hash password, save to DB
  • login_user     — verify credentials, return JWT token
"""

import re
from flask_jwt_extended import create_access_token
from extensions import db, bcrypt
from models import User


# ── Helpers ──────────────────────────────────────────────────────────────────

def _is_valid_email(email: str) -> bool:
    return bool(re.match(r"^[\w\.-]+@[\w\.-]+\.\w{2,}$", email))

def _is_strong_password(password: str) -> bool:
    """Minimum 8 chars, at least one digit."""
    return len(password) >= 8 and any(c.isdigit() for c in password)


# ── Register ─────────────────────────────────────────────────────────────────

def register_user(username: str, email: str, password: str) -> dict:
    """
    Create a new user account.
    Returns {"success": True, "message": ...} or {"success": False, "error": ...}
    """
    username = username.strip()
    email    = email.strip().lower()

    # Validation
    if not username or len(username) < 3:
        return {"success": False, "error": "Username must be at least 3 characters."}
    if not _is_valid_email(email):
        return {"success": False, "error": "Invalid email address."}
    if not _is_strong_password(password):
        return {"success": False, "error": "Password must be 8+ characters and include a digit."}

    # Uniqueness checks
    if User.query.filter_by(username=username).first():
        return {"success": False, "error": "Username already taken."}
    if User.query.filter_by(email=email).first():
        return {"success": False, "error": "Email already registered."}

    # Hash password and save
    pw_hash = bcrypt.generate_password_hash(password).decode("utf-8")
    user    = User(username=username, email=email, password_hash=pw_hash)
    db.session.add(user)
    db.session.commit()

    return {"success": True, "message": "Account created successfully.", "user": user.to_dict()}


# ── Login ─────────────────────────────────────────────────────────────────────

def login_user(email: str, password: str) -> dict:
    """
    Authenticate user and return a JWT access token.
    Returns {"success": True, "token": ..., "user": ...} or {"success": False, "error": ...}
    """
    email = email.strip().lower()

    user = User.query.filter_by(email=email).first()
    if not user:
        return {"success": False, "error": "Invalid email or password."}

    if not bcrypt.check_password_hash(user.password_hash, password):
        return {"success": False, "error": "Invalid email or password."}

    token = create_access_token(identity=str(user.id))

    return {
        "success": True,
        "token":   token,
        "user":    user.to_dict(),
    }
