# backend/app/schemas/inspection.py

from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime

class InspectionOut(BaseModel):
    id: int
    image_path: str
    item_id: Optional[int] = None
    supplier_id: Optional[int] = None
    yolo_result: Optional[dict] = None
    efficientnet_result: Optional[dict] = None
    autoencoder_result: Optional[dict] = None
    ocr_result: Optional[dict] = None
    efficientnet_heatmap_path: Optional[str] = None
    autoencoder_heatmap_path: Optional[str] = None
    overall_result: str
    fail_reasons: Optional[list] = None
    ncr_number: Optional[str] = None
    disposition: str
    disposition_by: Optional[str] = None
    disposition_notes: Optional[str] = None
    disposition_at: Optional[datetime] = None
    inspected_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DispositionUpdate(BaseModel):
    disposition: str          # accepted | accepted_with_deviation | rejected | reinspect
    disposition_by: str
    disposition_notes: Optional[str] = None