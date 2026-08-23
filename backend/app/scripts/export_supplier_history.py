# backend/app/scripts/export_supplier_history.py
#
# Exports each supplier's real pass/fail inspection history (oldest to
# newest) to a CSV that dataset/VOC2007/train_lstm.py can mix in
# alongside the synthetic bootstrap data. Run this from the backend
# whenever you want to retrain the LSTM on the latest real data.
#
# Usage (from the backend project root, same place you run uvicorn):
#   python -m app.scripts.export_supplier_history
#
# Output: dataset/VOC2007/real_supplier_history.csv
#   columns: supplier_id, supplier_name, fail_sequence
#   fail_sequence is a "0,1,0,0,1,..." string, oldest -> newest,
#   one value per past inspection (1 = FAIL, 0 = PASS) — the exact
#   shape run_lstm() already expects at inference time.

import csv
from pathlib import Path

from app.db.session import SessionLocal   # adjust import if your session factory lives elsewhere
from app.models.orm.supplier import Supplier
from app.models.orm.inspection import Inspection

OUTPUT_PATH = Path("../dataset/VOC2007/real_supplier_history.csv")
MIN_SEQUENCE_LENGTH = 3  # skip suppliers with almost no data — nothing useful to learn from


def main():
    db = SessionLocal()
    try:
        suppliers = db.query(Supplier).all()
        rows = []

        for supplier in suppliers:
            inspections = (
                db.query(Inspection)
                .filter(Inspection.supplier_id == supplier.id)
                .order_by(Inspection.inspected_at.asc())
                .all()
            )
            if len(inspections) < MIN_SEQUENCE_LENGTH:
                continue

            fail_flags = [1 if i.overall_result == "FAIL" else 0 for i in inspections]
            rows.append({
                "supplier_id": supplier.id,
                "supplier_name": supplier.name,
                "fail_sequence": ",".join(str(f) for f in fail_flags),
            })

        OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
        with open(OUTPUT_PATH, "w", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=["supplier_id", "supplier_name", "fail_sequence"])
            writer.writeheader()
            writer.writerows(rows)

        print(f"Exported {len(rows)} suppliers with >= {MIN_SEQUENCE_LENGTH} inspections")
        print(f"Written to: {OUTPUT_PATH.resolve()}")
        if not rows:
            print(
                "No suppliers meet the minimum yet — train_lstm.py will fall back to "
                "100% synthetic data, which is fine and expected this early."
            )
    finally:
        db.close()


if __name__ == "__main__":
    main()