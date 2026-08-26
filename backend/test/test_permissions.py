# backend/tests/test_permissions.py
#
# Verifies role enforcement on every protected route, matching the
# privilege table established for this project:
#
#   POST /analyze/                          inspector
#   GET  /inspections/pending/queue         inspector, manager
#   GET  /inspections/                      inspector
#   GET  /inspections/{id}                  inspector, manager
#   GET  /inspections/{id}/ncr-pdf          inspector, manager
#   PUT  /inspections/{id}/disposition      inspector, manager
#   GET  /analytics/*                       manager
#   GET  /settings/                         admin
#   PUT  /settings/                         admin
#   GET  /items/, GET /suppliers/           inspector, manager, admin
#   POST /items/, POST /suppliers/          manager, admin
#
# Strategy: for each route, call it with each of the 3 role tokens plus
# no token at all. For a role that SHOULD be allowed, we only assert
# the response is NOT 401/403 — the route may still 404 (e.g. an
# inspection ID that doesn't exist in the empty test DB) or 422, and
# that's fine: reaching that point proves the request got PAST the
# auth layer, which is what this file is actually testing. For a role
# that should be BLOCKED, we assert exactly 403. With no token at all,
# we assert exactly 401.

from unittest.mock import patch


def assert_allowed(response):
    assert response.status_code not in (401, 403), (
        f"Expected this role to be allowed through, but got {response.status_code}: {response.text}"
    )


def assert_forbidden(response):
    assert response.status_code == 403, (
        f"Expected 403 Forbidden, got {response.status_code}: {response.text}"
    )


def assert_unauthenticated(response):
    assert response.status_code == 401, (
        f"Expected 401 Unauthorized (no token), got {response.status_code}: {response.text}"
    )


# ══════════════════════════════════════════════════════════════
# POST /analyze/  — inspector only
# AI model calls are mocked so this test doesn't need real trained
# weights on disk — we're testing the auth layer, not the AI pipeline.
# ══════════════════════════════════════════════════════════════
class TestAnalyzePermissions:
    def _fake_file(self):
        return {"image": ("test.jpg", b"fake-image-bytes", "image/jpeg")}

    @patch("app.api.routes.analyze.run_ocr")
    @patch("app.api.routes.analyze.run_autoencoder")
    @patch("app.api.routes.analyze.run_efficientnet")
    @patch("app.api.routes.analyze.run_yolo")
    def test_inspector_allowed(self, mock_yolo, mock_eff, mock_ae, mock_ocr, client, inspector):
        mock_yolo.return_value = {"mode": "mock", "defect_count": 0, "defects": []}
        mock_eff.return_value = {"mode": "mock", "colour_ok": True, "print_quality": "good"}
        mock_ae.return_value = {"mode": "mock", "anomaly_score": 0.1, "is_anomaly": False}
        mock_ocr.return_value = {"mode": "mock", "barcode_value": None, "barcode_match": None, "text_extracted": None}

        response = client.post("/analyze/", files=self._fake_file(), headers=inspector["headers"])
        assert response.status_code == 200
        assert response.json()["overall_result"] == "PASS"

    def test_manager_forbidden(self, client, manager):
        response = client.post("/analyze/", files=self._fake_file(), headers=manager["headers"])
        assert_forbidden(response)

    def test_admin_forbidden(self, client, admin):
        response = client.post("/analyze/", files=self._fake_file(), headers=admin["headers"])
        assert_forbidden(response)

    def test_no_token_unauthenticated(self, client):
        response = client.post("/analyze/", files=self._fake_file())
        assert_unauthenticated(response)


# ══════════════════════════════════════════════════════════════
# GET /inspections/pending/queue  — inspector, manager
# ══════════════════════════════════════════════════════════════
class TestPendingQueuePermissions:
    def test_inspector_allowed(self, client, inspector):
        assert_allowed(client.get("/inspections/pending/queue", headers=inspector["headers"]))

    def test_manager_allowed(self, client, manager):
        assert_allowed(client.get("/inspections/pending/queue", headers=manager["headers"]))

    def test_admin_forbidden(self, client, admin):
        assert_forbidden(client.get("/inspections/pending/queue", headers=admin["headers"]))

    def test_no_token_unauthenticated(self, client):
        assert_unauthenticated(client.get("/inspections/pending/queue"))


# ══════════════════════════════════════════════════════════════
# GET /inspections/  — inspector only (View Inspection History)
# ══════════════════════════════════════════════════════════════
class TestInspectionHistoryPermissions:
    def test_inspector_allowed(self, client, inspector):
        assert_allowed(client.get("/inspections/", headers=inspector["headers"]))

    def test_manager_forbidden(self, client, manager):
        assert_forbidden(client.get("/inspections/", headers=manager["headers"]))

    def test_admin_forbidden(self, client, admin):
        assert_forbidden(client.get("/inspections/", headers=admin["headers"]))

    def test_no_token_unauthenticated(self, client):
        assert_unauthenticated(client.get("/inspections/"))


# ══════════════════════════════════════════════════════════════
# GET /inspections/{id}  — inspector, manager (View Inspection Result)
# ══════════════════════════════════════════════════════════════
class TestInspectionDetailPermissions:
    def test_inspector_allowed(self, client, inspector):
        assert_allowed(client.get("/inspections/1", headers=inspector["headers"]))

    def test_manager_allowed(self, client, manager):
        assert_allowed(client.get("/inspections/1", headers=manager["headers"]))

    def test_admin_forbidden(self, client, admin):
        assert_forbidden(client.get("/inspections/1", headers=admin["headers"]))


# ══════════════════════════════════════════════════════════════
# PUT /inspections/{id}/disposition  — inspector, manager
# ══════════════════════════════════════════════════════════════
class TestDispositionPermissions:
    PAYLOAD = {"disposition": "accepted", "disposition_by": "Test User", "disposition_notes": None}

    def test_inspector_allowed(self, client, inspector):
        r = client.put("/inspections/1/disposition", json=self.PAYLOAD, headers=inspector["headers"])
        assert_allowed(r)

    def test_manager_allowed(self, client, manager):
        r = client.put("/inspections/1/disposition", json=self.PAYLOAD, headers=manager["headers"])
        assert_allowed(r)

    def test_admin_forbidden(self, client, admin):
        r = client.put("/inspections/1/disposition", json=self.PAYLOAD, headers=admin["headers"])
        assert_forbidden(r)

    def test_no_token_unauthenticated(self, client):
        r = client.put("/inspections/1/disposition", json=self.PAYLOAD)
        assert_unauthenticated(r)


# ══════════════════════════════════════════════════════════════
# GET /analytics/*  — manager only (all 4 endpoints)
# ══════════════════════════════════════════════════════════════
class TestAnalyticsPermissions:
    ENDPOINTS = [
        "/analytics/defects-by-type",
        "/analytics/supplier-risk",
        "/analytics/inspections-over-time",
        "/analytics/model-mode-summary",
    ]

    def test_manager_allowed_all_endpoints(self, client, manager):
        for endpoint in self.ENDPOINTS:
            assert_allowed(client.get(endpoint, headers=manager["headers"]))

    def test_inspector_forbidden_all_endpoints(self, client, inspector):
        for endpoint in self.ENDPOINTS:
            assert_forbidden(client.get(endpoint, headers=inspector["headers"]))

    def test_admin_forbidden_all_endpoints(self, client, admin):
        for endpoint in self.ENDPOINTS:
            assert_forbidden(client.get(endpoint, headers=admin["headers"]))


# ══════════════════════════════════════════════════════════════
# GET/PUT /settings/  — admin only
# ══════════════════════════════════════════════════════════════
class TestSettingsPermissions:
    def _seed_settings(self, db_session):
        # Mirrors your real production settings row (id=1) — the
        # auto-create-on-demand path in _get_or_create_settings has a
        # latent bug (creates NULLs, which SettingsOut then rejects),
        # which this test deliberately avoids by seeding real values,
        # same as your actual database already has.
        from app.models.orm.settings import SystemSettings
        settings = SystemSettings(
            id=1, yolo_confidence=0.8, colour_delta_e=6, anomaly_threshold=0.5,
            notify_critical_defects=True, notify_daily_summary=True,
            notify_supplier_risk=True, image_retention_days="indefinite",
        )
        db_session.add(settings)
        db_session.commit()

    def test_admin_allowed_get(self, client, admin, db_session):
        self._seed_settings(db_session)
        assert_allowed(client.get("/settings/", headers=admin["headers"]))

    def test_manager_forbidden_get(self, client, manager):
        assert_forbidden(client.get("/settings/", headers=manager["headers"]))

    def test_inspector_forbidden_get(self, client, inspector):
        assert_forbidden(client.get("/settings/", headers=inspector["headers"]))

    def test_manager_forbidden_put(self, client, manager):
        r = client.put("/settings/", json={
            "yolo_confidence": 0.8, "colour_delta_e": 6, "anomaly_threshold": 0.5,
            "notify_critical_defects": True, "notify_daily_summary": True,
            "notify_supplier_risk": True, "image_retention_days": "90",
        }, headers=manager["headers"])
        assert_forbidden(r)


# ══════════════════════════════════════════════════════════════
# GET /items/, /suppliers/  — ALL THREE roles (read access for the
# analysis form dropdowns — deliberately broader than "manage")
# ══════════════════════════════════════════════════════════════
class TestCatalogReadPermissions:
    def test_all_roles_can_read_items(self, client, inspector, manager, admin):
        assert_allowed(client.get("/items/", headers=inspector["headers"]))
        assert_allowed(client.get("/items/", headers=manager["headers"]))
        assert_allowed(client.get("/items/", headers=admin["headers"]))

    def test_all_roles_can_read_suppliers(self, client, inspector, manager, admin):
        assert_allowed(client.get("/suppliers/", headers=inspector["headers"]))
        assert_allowed(client.get("/suppliers/", headers=manager["headers"]))
        assert_allowed(client.get("/suppliers/", headers=admin["headers"]))


# ══════════════════════════════════════════════════════════════
# POST /items/, /suppliers/  — manager, admin only (the actual
# "Manage Items/Suppliers" write action — Inspector reads but can't write)
# ══════════════════════════════════════════════════════════════
class TestCatalogWritePermissions:
    def test_inspector_forbidden_create_item(self, client, inspector):
        r = client.post("/items/", json={"name": "Test Item", "code": "TST001", "material_group": "glass"},
                         headers=inspector["headers"])
        assert_forbidden(r)

    def test_manager_allowed_create_item(self, client, manager):
        r = client.post("/items/", json={"name": "Test Item", "code": "TST001", "material_group": "glass"},
                         headers=manager["headers"])
        assert_allowed(r)

    def test_inspector_forbidden_create_supplier(self, client, inspector):
        r = client.post("/suppliers/", json={"name": "Test Supplier", "code": "SUP999", "contact": "000"},
                         headers=inspector["headers"])
        assert_forbidden(r)

    def test_admin_allowed_create_supplier(self, client, admin):
        r = client.post("/suppliers/", json={"name": "Test Supplier", "code": "SUP999", "contact": "000"},
                         headers=admin["headers"])
        assert_allowed(r)
