# backend/app/models/orm/user.py

from sqlalchemy import Column, Integer, String, DateTime, func
from app.db.base import Base

class User(Base):
    __tablename__ = "users"

    id            = Column(Integer, primary_key=True, index=True)
    full_name     = Column(String(150), nullable=False)
    email         = Column(String(150), nullable=False, unique=True, index=True)
    password_hash = Column(String(255), nullable=False)
    role          = Column(String(50), nullable=False, default="inspector")
    created_at    = Column(DateTime, server_default=func.now())

    def __repr__(self):
        return f"<User {self.email} ({self.role})>"