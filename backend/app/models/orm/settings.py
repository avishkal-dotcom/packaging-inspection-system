# backend/app/models/orm/settings.py

from sqlalchemy import Column, Integer, Float, Boolean, String, DateTime, func
from app.db.base import Base

class SystemSettings(Base):
    __tablename__ = "system_settings"

    id = Column(Integer, primary_key=True, index=True)

    # Detection thresholds
    yolo_confidence   = Column(Float, default=0.5)
    colour_delta_e    = Column(Float, default=5.0)
    anomaly_threshold = Column(Float, default=0.3)

    # Notification preferences
    notify_critical_defects = Column(Boolean, default=True)
    notify_daily_summary    = Column(Boolean, default=False)
    notify_supplier_risk    = Column(Boolean, default=True)

    # Data retention
    image_retention_days = Column(String(20), default="90")

    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())