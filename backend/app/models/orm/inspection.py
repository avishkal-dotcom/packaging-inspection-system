# backend/app/models/orm/inspection.py

from sqlalchemy import Column, Integer, String, DateTime, JSON, ForeignKey, Text, func
from app.db.base import Base

class Inspection(Base):
    __tablename__ = "inspections"

    id                   = Column(Integer, primary_key=True, index=True)
    image_path           = Column(String(500), nullable=False)

    item_id              = Column(Integer, ForeignKey("items.id"), nullable=True)
    supplier_id          = Column(Integer, ForeignKey("suppliers.id"), nullable=True)

    yolo_result          = Column(JSON, nullable=True)
    efficientnet_result  = Column(JSON, nullable=True)
    autoencoder_result   = Column(JSON, nullable=True)
    ocr_result           = Column(JSON, nullable=True)

    # ── Explainability heatmaps (Grad-CAM / reconstruction-error map) —
    #    nullable: only populated when the corresponding model actually
    #    contributed to a FAIL (see analyze.py) ──
    efficientnet_heatmap_path = Column(String(500), nullable=True)
    autoencoder_heatmap_path  = Column(String(500), nullable=True)

    overall_result       = Column(String(20), nullable=False)
    fail_reasons         = Column(JSON, nullable=True)

    # ── NCR & Disposition ──
    ncr_number         = Column(String(50), nullable=True)
    disposition        = Column(String(30), nullable=False, default="pending")
    disposition_by     = Column(String(150), nullable=True)
    disposition_notes  = Column(Text, nullable=True)
    disposition_at     = Column(DateTime, nullable=True)

    inspected_at         = Column(DateTime, server_default=func.now())

    def __repr__(self):
        return f"<Inspection #{self.id} — {self.overall_result}>"