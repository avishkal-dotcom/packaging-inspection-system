# backend/app/schemas/catalog.py

from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime


class ItemCreate(BaseModel):
    name: str
    code: str
    material_group: str


class ItemOut(BaseModel):
    id: int
    name: str
    code: str
    material_group: str
    golden_sample_path: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SupplierCreate(BaseModel):
    name: str
    code: str
    contact: Optional[str] = None


class SupplierOut(BaseModel):
    id: int
    name: str
    code: str
    contact: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)