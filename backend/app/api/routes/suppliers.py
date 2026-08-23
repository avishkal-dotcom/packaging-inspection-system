# backend/app/api/routes/suppliers.py

from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.orm.supplier import Supplier
from app.schemas.catalog import SupplierCreate, SupplierOut
from app.core.deps import require_role

router = APIRouter(prefix="/suppliers", tags=["Suppliers"])


@router.get("/", response_model=List[SupplierOut])
def list_suppliers(
    db: Session = Depends(get_db),
    # Same reasoning as items.py: Inspector needs read access for the
    # supplier dropdown on the analysis form, even though only
    # Manager/Admin can create or edit suppliers.
    _user = Depends(require_role(["inspector", "manager", "admin"])),
):
    return db.query(Supplier).order_by(Supplier.name).all()


@router.post("/", response_model=SupplierOut, status_code=201)
def create_supplier(
    payload: SupplierCreate,
    db: Session = Depends(get_db),
    _user = Depends(require_role(["manager", "admin"])),  # Manage Items/Suppliers
):
    existing = db.query(Supplier).filter(Supplier.code == payload.code).first()
    if existing:
        raise HTTPException(status_code=400, detail="A supplier with this code already exists.")

    supplier = Supplier(**payload.model_dump())
    db.add(supplier)
    db.commit()
    db.refresh(supplier)
    return supplier