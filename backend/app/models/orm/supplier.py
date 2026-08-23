# backend/app/models/orm/supplier.py

from sqlalchemy import Column, Integer, String, DateTime, func
from app.db.base import Base

class Supplier(Base):
    __tablename__ = "suppliers"

    id         = Column(Integer, primary_key=True, index=True)
    name       = Column(String(150), nullable=False, unique=True)
    code       = Column(String(50), nullable=False, unique=True)
    contact    = Column(String(150), nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    def __repr__(self):
        return f"<Supplier {self.code}: {self.name}>"