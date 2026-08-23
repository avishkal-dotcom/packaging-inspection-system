# backend/app/models/ai/yolo_runner.py

from pathlib import Path

# Path where your trained model lives
YOLO_MODEL_PATH = "ai_models/yolov8/best.pt"

# Cache the loaded model so we don't reload it from disk on every request
_cached_model = None


def _get_model():
    global _cached_model
    if _cached_model is None:
        from ultralytics import YOLO
        _cached_model = YOLO(YOLO_MODEL_PATH)
    return _cached_model


def run_yolo(image_path: str) -> dict:
    """
    Runs YOLOv8 defect detection on the given image.

    Falls back to MOCK MODE if no trained model file exists yet.
    Once best.pt exists at YOLO_MODEL_PATH, real inference runs
    automatically — nothing else in the project needs to change.
    """

    model_exists = Path(YOLO_MODEL_PATH).exists()

    if not model_exists:
        # ── MOCK MODE ──
        return {
            "mode": "mock",
            "defect_count": 1,
            "defects": [
                {
                    "class_name": "print_smear",
                    "confidence": 0.87,
                    "bbox": "120,80,300,220"
                }
            ]
        }

    # ── REAL MODE ──
    model = _get_model()

    # conf: minimum confidence to count as a detection
    # iou: how aggressively overlapping boxes of the same class get merged
    #      (lower = stricter merging = fewer duplicate boxes)
    results = model(image_path, conf=0.5, iou=0.4)

    defects = []
    for box in results[0].boxes:
        defects.append({
            "class_name": results[0].names[int(box.cls)],
            "confidence": float(box.conf),
            "bbox": ",".join(str(int(x)) for x in box.xyxy[0].tolist())
        })

    return {
        "mode": "real",
        "defect_count": len(defects),
        "defects": defects
    }