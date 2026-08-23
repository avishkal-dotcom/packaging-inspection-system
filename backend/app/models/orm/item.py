# backend/app/models/orm/item.py

from sqlalchemy import Column, Integer, String, DateTime, func
from app.db.base import Base

class Item(Base):
    __tablename__ = "items"

    id                 = Column(Integer, primary_key=True, index=True)
    name               = Column(String(150), nullable=False, unique=True)
    code               = Column(String(50), nullable=False, unique=True)
    material_group     = Column(String(50), nullable=False)
    golden_sample_path = Column(String(500), nullable=True)  
    created_at         = Column(DateTime, server_default=func.now())

    def __repr__(self):
        return f"<Item {self.code}: {self.name}>"