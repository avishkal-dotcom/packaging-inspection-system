# backend/app/api/routes/inspections.py

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from fastapi.responses import Response
from app.models.orm.inspection import Inspection
from app.models.orm.item import Item
from app.models.orm.supplier import Supplier
from app.schemas.inspection import InspectionOut, DispositionUpdate
from app.db.session import get_db
from app.services.ncr_pdf import generate_ncr_pdf
from app.core.deps import require_role

router = APIRouter(prefix="/inspections", tags=["Inspections"])

VALID_DISPOSITIONS = {"accepted", "accepted_with_deviation", "rejected", "reinspect"}


@router.get("/pending/queue", response_model=List[InspectionOut])
def list_pending_inspections(
    db: Session = Depends(get_db),
    _user = Depends(require_role(["inspector", "manager"])),  # feeds the disposition workflow — visible to whoever can act on it
):
    return db.query(Inspection).filter(
        Inspection.overall_result == "FAIL",
        Inspection.disposition == "pending"
    ).order_by(Inspection.inspected_at.asc()).all()

@router.get("/", response_model=List[InspectionOut])
def list_inspections(
    db: Session = Depends(get_db),
    _user = Depends(require_role(["inspector"])),  # View Inspection History
):
    results = db.query(Inspection).order_by(Inspection.inspected_at.desc()).all()
    return results

@router.get("/{inspection_id}", response_model=InspectionOut)
def get_inspection(
    inspection_id: int,
    db: Session = Depends(get_db),
    _user = Depends(require_role(["inspector", "manager"])),  # View Inspection Result
):
    inspection = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if not inspection:
        raise HTTPException(status_code=404, detail="Inspection not found.")
    return inspection

@router.get("/{inspection_id}/ncr-pdf")
def download_ncr_pdf(
    inspection_id: int,
    db: Session = Depends(get_db),
    _user = Depends(require_role(["inspector", "manager"])),  # same access as viewing the result itself
):
    inspection = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if not inspection:
        raise HTTPException(status_code=404, detail="Inspection not found.")
    if not inspection.ncr_number:
        raise HTTPException(status_code=400, detail="This inspection has no NCR — it passed inspection.")

    item = db.query(Item).filter(Item.id == inspection.item_id).first() if inspection.item_id else None
    supplier = db.query(Supplier).filter(Supplier.id == inspection.supplier_id).first() if inspection.supplier_id else None

    pdf_bytes = generate_ncr_pdf(
        inspection,
        item_name=item.name if item else None,
        supplier_name=supplier.name if supplier else None,
    )

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{inspection.ncr_number}.pdf"'}
    )


@router.put("/{inspection_id}/disposition", response_model=InspectionOut)
def update_disposition(
    inspection_id: int,
    payload: DispositionUpdate,
    db: Session = Depends(get_db),
    _user = Depends(require_role(["inspector", "manager"])),  # Update Disposition
):
    inspection = db.query(Inspection).filter(Inspection.id == inspection_id).first()
    if not inspection:
        raise HTTPException(status_code=404, detail="Inspection not found.")

    if payload.disposition not in VALID_DISPOSITIONS:
        raise HTTPException(status_code=400, detail=f"Disposition must be one of: {', '.join(VALID_DISPOSITIONS)}")

    inspection.disposition = payload.disposition
    inspection.disposition_by = payload.disposition_by
    inspection.disposition_notes = payload.disposition_notes
    inspection.disposition_at = datetime.utcnow()

    db.commit()
    db.refresh(inspection)
    return inspection