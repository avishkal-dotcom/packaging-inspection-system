# backend/app/api/routes/settings.py

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.orm.settings import SystemSettings
from app.schemas.settings import SettingsUpdate, SettingsOut
from app.core.deps import require_role

router = APIRouter(prefix="/settings", tags=["Settings"])


def _get_or_create_settings(db: Session) -> SystemSettings:
    """
    There is only ever one settings row (id=1).
    Create it with defaults the first time it's requested.
    """
    settings = db.query(SystemSettings).filter(SystemSettings.id == 1).first()
    if not settings:
        settings = SystemSettings(id=1)
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


@router.get("/", response_model=SettingsOut)
def get_settings(
    db: Session = Depends(get_db),
    _user = Depends(require_role(["admin"])),
):
    return _get_or_create_settings(db)


@router.put("/", response_model=SettingsOut)
def update_settings(
    payload: SettingsUpdate,
    db: Session = Depends(get_db),
    _user = Depends(require_role(["admin"])),  # Configure System Settings
):
    settings = _get_or_create_settings(db)
    for field, value in payload.model_dump().items():
        setattr(settings, field, value)
    db.commit()
    db.refresh(settings)
    return settings