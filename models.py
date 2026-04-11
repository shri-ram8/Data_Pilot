"""
Database Layer — SQLAlchemy models
Tables: users, datasets, chat_history
"""

from datetime import datetime
from extensions import db


class User(db.Model):
    __tablename__ = "users"

    id            = db.Column(db.Integer, primary_key=True)
    username      = db.Column(db.String(80),  unique=True, nullable=False)
    email         = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    created_at    = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    datasets = db.relationship("Dataset",     back_populates="owner",  cascade="all, delete-orphan")
    chats    = db.relationship("ChatHistory", back_populates="user",   cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id":         self.id,
            "username":   self.username,
            "email":      self.email,
            "created_at": self.created_at.isoformat(),
        }


class Dataset(db.Model):
    __tablename__ = "datasets"

    id           = db.Column(db.Integer, primary_key=True)
    user_id      = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    filename     = db.Column(db.String(255), nullable=False)        # original filename
    stored_name  = db.Column(db.String(255), nullable=False)        # uuid-based stored name
    file_path    = db.Column(db.String(512), nullable=False)        # absolute path on disk
    row_count    = db.Column(db.Integer)
    column_count = db.Column(db.Integer)
    columns_meta = db.Column(db.Text)                               # JSON string of column info
    uploaded_at  = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    owner = db.relationship("User",        back_populates="datasets")
    chats = db.relationship("ChatHistory", back_populates="dataset", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id":           self.id,
            "filename":     self.filename,
            "row_count":    self.row_count,
            "column_count": self.column_count,
            "columns_meta": self.columns_meta,
            "uploaded_at":  self.uploaded_at.isoformat(),
        }


class ChatHistory(db.Model):
    __tablename__ = "chat_history"

    id          = db.Column(db.Integer, primary_key=True)
    user_id     = db.Column(db.Integer, db.ForeignKey("users.id"),    nullable=False)
    dataset_id  = db.Column(db.Integer, db.ForeignKey("datasets.id"), nullable=False)
    question    = db.Column(db.Text, nullable=False)
    answer      = db.Column(db.Text)
    chart_data  = db.Column(db.Text)     # JSON string of chart payload
    created_at  = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    user    = db.relationship("User",    back_populates="chats")
    dataset = db.relationship("Dataset", back_populates="chats")

    def to_dict(self):
        return {
            "id":         self.id,
            "question":   self.question,
            "answer":     self.answer,
            "chart_data": self.chart_data,
            "created_at": self.created_at.isoformat(),
        }
