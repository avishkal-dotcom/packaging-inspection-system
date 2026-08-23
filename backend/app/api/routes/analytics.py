# backend/app/api/routes/analytics.py

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, cast, Date
from collections import Counter

from app.db.session import get_db
from app.models.orm.inspection import Inspection
from app.core.deps import require_role

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/defects-by-type")
def defects_by_type(
    db: Session = Depends(get_db),
    _user = Depends(require_role(["manager"])),
):
    """
    Counts how many times each defect type appears across all
    YOLOv8 results. Since defects are stored as JSON, we read
    them in Python rather than with a SQL GROUP BY.
    """
    inspections = db.query(Inspection).all()
    counter = Counter()

    for insp in inspections:
        yolo = insp.yolo_result or {}
        for defect in yolo.get("defects", []):
            counter[defect.get("class_name", "unknown")] += 1

    return [{"defect_type": k, "count": v} for k, v in counter.items()]

@router.get("/supplier-risk")
def supplier_risk_scores(
    db: Session = Depends(get_db),
    _user = Depends(require_role(["manager"])),  # View Supplier Risk Dashboard
):
    """
    Supplier risk scoring. Uses the trained LSTM when enough
    historical data exists for a supplier; falls back to the
    statistical baseline otherwise (see lstm_runner.py).
    """
    from app.models.orm.supplier import Supplier
    from app.models.ai.lstm_runner import run_lstm

    suppliers = db.query(Supplier).all()
    results = []

    for supplier in suppliers:
        inspections = db.query(Inspection).filter(
            Inspection.supplier_id == supplier.id
        ).order_by(Inspection.inspected_at.asc()).all()

        total = len(inspections)
        failed = sum(1 for i in inspections if i.overall_result == "FAIL")

        if total == 0:
            results.append({
                "supplier_id": supplier.id,
                "supplier_name": supplier.name,
                "total_inspections": 0,
                "failed_inspections": 0,
                "risk_score": 0.0,
                "risk_level": "unknown",
                "model_mode": "no_data",
            })
            continue

        fail_flags = [1 if i.overall_result == "FAIL" else 0 for i in inspections]
        lstm_result = run_lstm(fail_flags)
        risk_score = lstm_result["risk_score"]

        if risk_score >= 75:
            risk_level = "high"
        elif risk_score >= 40:
            risk_level = "medium"
        else:
            risk_level = "low"

        results.append({
            "supplier_id": supplier.id,
            "supplier_name": supplier.name,
            "total_inspections": total,
            "failed_inspections": failed,
            "defect_rate": round(failed / total, 3),
            "risk_score": risk_score,
            "risk_level": risk_level,
            "model_mode": lstm_result["mode"],   # "real" or "statistical_fallback"
        })

    return sorted(results, key=lambda r: r["risk_score"], reverse=True)


@router.get("/inspections-over-time")
def inspections_over_time(
    db: Session = Depends(get_db),
    _user = Depends(require_role(["manager"])),
):
    """
    Daily count of inspections, split into pass/fail,
    for the pass-rate trend chart.
    """
    rows = db.query(
        cast(Inspection.inspected_at, Date).label("date"),
        Inspection.overall_result,
    ).all()

    daily = {}
    for date, result in rows:
        key = str(date)
        if key not in daily:
            daily[key] = {"date": key, "pass": 0, "fail": 0}
        if result == "PASS":
            daily[key]["pass"] += 1
        else:
            daily[key]["fail"] += 1

    return sorted(daily.values(), key=lambda d: d["date"])


@router.get("/model-mode-summary")
def model_mode_summary(
    db: Session = Depends(get_db),
    _user = Depends(require_role(["manager"])),
):
    """
    Shows how many inspections used real vs mock mode
    for each model — useful for demonstrating pipeline maturity.
    """
    inspections = db.query(Inspection).all()
    summary = {
        "yolo":         {"real": 0, "mock": 0},
        "efficientnet": {"real": 0, "mock": 0},
        "autoencoder":  {"real": 0, "mock": 0},
        "ocr":          {"real": 0, "mock": 0},
    }

    for insp in inspections:
        for key, field in [
            ("yolo", insp.yolo_result),
            ("efficientnet", insp.efficientnet_result),
            ("autoencoder", insp.autoencoder_result),
            ("ocr", insp.ocr_result),
        ]:
            mode = (field or {}).get("mode", "mock")
            if mode not in summary[key]:
                mode = "mock"
            summary[key][mode] += 1

    return summary