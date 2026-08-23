# backend/app/schemas/settings.py

from pydantic import BaseModel, ConfigDict

class SettingsUpdate(BaseModel):
    yolo_confidence: float
    colour_delta_e: float
    anomaly_threshold: float
    notify_critical_defects: bool
    notify_daily_summary: bool
    notify_supplier_risk: bool
    image_retention_days: str

class SettingsOut(SettingsUpdate):
    model_config = ConfigDict(from_attributes=True)