# backend/app/api/routes/analyze.py
#
# Adds real visual explainability, computed ONLY when relevant to the
# actual rejection reason — matching the precise scope of Objective O6
# ("Grad-CAM explainability heatmaps on rejections"), not run
# unconditionally on every image regardless of outcome:
#
#   - efficientnet_heatmap_path: computed only when colour/print
#     deviation is the (or a) fail reason — Grad-CAM shows WHERE.
#   - autoencoder_heatmap_path: computed only when an anomaly is
#     detected — reconstruction-error map shows WHERE.
#
# YOLOv8 defects already carry bounding boxes (yolo_result.defects[].bbox)
# — no additional explainability step needed for physical defects.

import uuid
from pathlib import Path
import shutil
from fastapi import APIRouter, UploadFile, File, Form, Depends
from sqlalchemy.orm import Session
from typing import Optional

from app.models.ai.yolo_runner import run_yolo
from app.models.ai.efficientnet_runner import run_efficientnet
from app.models.ai.autoencoder_runner import run_autoencoder
from app.models.ai.ocr_runner import run_ocr
from app.services.gradcam_service import generate_efficientnet_gradcam, generate_autoencoder_heatmap
from app.models.orm.inspection import Inspection
from app.db.session import get_db
from app.core.deps import require_role

router = APIRouter(prefix="/analyze", tags=["Analyze"])

UPLOAD_DIR = "uploads/raw"

@router.post("/")
async def analyze_image(
    image: UploadFile = File(...),
    item_id: Optional[int] = Form(None),
    supplier_id: Optional[int] = Form(None),
    expected_barcode: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    _user = Depends(require_role(["inspector"])),
):
    Path(UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
    file_extension = Path(image.filename).suffix or ".jpg"
    unique_name = f"{uuid.uuid4().hex}{file_extension}"
    save_path = Path(UPLOAD_DIR) / unique_name

    with open(save_path, "wb") as buffer:
        shutil.copyfileobj(image.file, buffer)

    if expected_barcode == "":
        expected_barcode = None

    yolo_result         = run_yolo(str(save_path))
    efficientnet_result = run_efficientnet(str(save_path))
    autoencoder_result  = run_autoencoder(str(save_path))
    ocr_result          = run_ocr(str(save_path), expected_barcode)

    reasons = []
    if yolo_result["defect_count"] > 0:
        reasons.append("physical defect detected")
    if not efficientnet_result["colour_ok"]:
        reasons.append("colour deviation")
    if autoencoder_result["is_anomaly"]:
        reasons.append("anomaly detected")
    if ocr_result["barcode_match"] is False:
        reasons.append("barcode mismatch")

    overall_result = "FAIL" if reasons else "PASS"

    # ── Explainability heatmaps: only computed for the specific model(s)
    #    that actually triggered a rejection, and only on FAIL — this
    #    keeps the (heavier) Grad-CAM backward pass off the hot path for
    #    every PASS, matching O6's literal scope ("...on rejections").
    efficientnet_heatmap_path = None
    autoencoder_heatmap_path = None

    if "colour deviation" in reasons:
        gradcam_result = generate_efficientnet_gradcam(str(save_path))
        efficientnet_heatmap_path = gradcam_result.get("heatmap_path")

    if "anomaly detected" in reasons:
        heatmap_result = generate_autoencoder_heatmap(str(save_path))
        autoencoder_heatmap_path = heatmap_result.get("heatmap_path")

    # ── Auto-generate NCR number on FAIL ──
    ncr_number = f"NCR-{uuid.uuid4().hex[:8].upper()}" if overall_result == "FAIL" else None

    inspection = Inspection(
        image_path=str(save_path),
        item_id=item_id,
        supplier_id=supplier_id,
        yolo_result=yolo_result,
        efficientnet_result=efficientnet_result,
        autoencoder_result=autoencoder_result,
        ocr_result=ocr_result,
        overall_result=overall_result,
        fail_reasons=reasons,
        ncr_number=ncr_number,
        disposition="pending" if overall_result == "FAIL" else "accepted",
        efficientnet_heatmap_path=efficientnet_heatmap_path,
        autoencoder_heatmap_path=autoencoder_heatmap_path,
    )
    db.add(inspection)
    db.commit()
    db.refresh(inspection)

    return {
        "inspection_id": inspection.id,
        "saved_image": str(save_path),
        "item_id": item_id,
        "supplier_id": supplier_id,
        "yolo_result": yolo_result,
        "efficientnet_result": efficientnet_result,
        "autoencoder_result": autoencoder_result,
        "ocr_result": ocr_result,
        "overall_result": overall_result,
        "fail_reasons": reasons,
        "ncr_number": ncr_number,
        "efficientnet_heatmap_path": efficientnet_heatmap_path,
        "autoencoder_heatmap_path": autoencoder_heatmap_path,
    }