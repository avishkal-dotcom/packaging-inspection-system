# backend/tests/test_inspections_logic.py

from app.models.orm.inspection import Inspection


def _create_test_inspection(db_session, **overrides):
    defaults = dict(
        image_path="uploads/raw/test.jpg",
        overall_result="FAIL",
        disposition="pending",
        fail_reasons=["anomaly detected"],
        ncr_number="NCR-TEST0001",
    )
    defaults.update(overrides)
    inspection = Inspection(**defaults)
    db_session.add(inspection)
    db_session.commit()
    db_session.refresh(inspection)
    return inspection


class TestDispositionValidation:
    def test_invalid_disposition_value_rejected(self, client, manager, db_session):
        inspection = _create_test_inspection(db_session)
        response = client.put(
            f"/inspections/{inspection.id}/disposition",
            json={"disposition": "not_a_real_value", "disposition_by": "Test", "disposition_notes": None},
            headers=manager["headers"],
        )
        assert response.status_code == 400

    def test_nonexistent_inspection_returns_404(self, client, manager):
        response = client.put(
            "/inspections/99999/disposition",
            json={"disposition": "accepted", "disposition_by": "Test", "disposition_notes": None},
            headers=manager["headers"],
        )
        assert response.status_code == 404

    def test_valid_disposition_updates_all_fields(self, client, manager, db_session):
        inspection = _create_test_inspection(db_session)
        response = client.put(
            f"/inspections/{inspection.id}/disposition",
            json={
                "disposition": "rejected",
                "disposition_by": "Manager One",
                "disposition_notes": "Barcode mismatch confirmed on physical inspection.",
            },
            headers=manager["headers"],
        )
        assert response.status_code == 200
        body = response.json()
        assert body["disposition"] == "rejected"
        assert body["disposition_by"] == "Manager One"
        assert body["disposition_notes"] == "Barcode mismatch confirmed on physical inspection."
        assert body["disposition_at"] is not None

    def test_all_four_valid_disposition_values_accepted(self, client, manager, db_session):
        for value in ["accepted", "accepted_with_deviation", "rejected", "reinspect"]:
            inspection = _create_test_inspection(db_session, ncr_number=f"NCR-{value}")
            response = client.put(
                f"/inspections/{inspection.id}/disposition",
                json={"disposition": value, "disposition_by": "Test", "disposition_notes": None},
                headers=manager["headers"],
            )
            assert response.status_code == 200, f"'{value}' should be a valid disposition"


class TestPendingQueueFiltering:
    def test_only_pending_fail_inspections_appear_in_queue(self, client, inspector, db_session):
        _create_test_inspection(db_session, ncr_number="NCR-A", overall_result="FAIL", disposition="pending")
        _create_test_inspection(db_session, ncr_number="NCR-B", overall_result="FAIL", disposition="accepted")
        _create_test_inspection(db_session, ncr_number="NCR-C", overall_result="PASS", disposition="accepted")

        response = client.get("/inspections/pending/queue", headers=inspector["headers"])
        assert response.status_code == 200
        results = response.json()
        assert len(results) == 1
        assert results[0]["ncr_number"] == "NCR-A"
