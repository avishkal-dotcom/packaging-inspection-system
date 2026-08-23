# backend/app/api/routes/items.py

import uuid
import shutil
from pathlib import Path
from typing import List

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.orm.item import Item
from app.schemas.catalog import ItemCreate, ItemOut
from app.core.deps import require_role

router = APIRouter(prefix="/items", tags=["Items"])

GOLDEN_SAMPLE_DIR = "uploads/golden_samples"


@router.get("/", response_model=List[ItemOut])
def list_items(
    db: Session = Depends(get_db),
    # Open to all three roles: Inspector needs this to populate the
    # item dropdown when submitting an analysis (Upload & Analyse
    # Packaging) — read access is not the same privilege as managing
    # (creating/editing) the catalogue itself.
    _user = Depends(require_role(["inspector", "manager", "admin"])),
):
    return db.query(Item).order_by(Item.name).all()


@router.post("/", response_model=ItemOut, status_code=201)
def create_item(
    payload: ItemCreate,
    db: Session = Depends(get_db),
    _user = Depends(require_role(["manager", "admin"])),  # Manage Items/Suppliers
):
    existing = db.query(Item).filter(Item.code == payload.code).first()
    if existing:
        raise HTTPException(status_code=400, detail="An item with this code already exists.")

    item = Item(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.post("/{item_id}/golden-sample", response_model=ItemOut)
async def upload_golden_sample(
    item_id: int,
    image: UploadFile = File(...),
    db: Session = Depends(get_db),
    _user = Depends(require_role(["manager", "admin"])),  # Manage Items/Suppliers
):
    item = db.query(Item).filter(Item.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found.")

    Path(GOLDEN_SAMPLE_DIR).mkdir(parents=True, exist_ok=True)
    file_extension = Path(image.filename).suffix or ".jpg"
    unique_name = f"{uuid.uuid4().hex}{file_extension}"
    save_path = Path(GOLDEN_SAMPLE_DIR) / unique_name

    with open(save_path, "wb") as buffer:
        shutil.copyfileobj(image.file, buffer)

    item.golden_sample_path = str(save_path)
    db.commit()
    db.refresh(item)
    return item