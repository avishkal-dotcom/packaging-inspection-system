# backend/tests/conftest.py
#
# Shared fixtures for all backend tests.
#
# Uses a SQLite in-memory database instead of your real MySQL database —
# swapped in via FastAPI's dependency_overrides mechanism, so your real
# app.main / app.db.session code is never touched or modified. Every
# test starts from a clean, empty database (see the `db_session`
# fixture's teardown).
#
# NOTE: this imports your REAL app (`from app.main import app`), which
# means test_venv needs the same dependencies as your main venv
# (including torch/ultralytics/etc., since analyze.py imports the real
# model runners at module load time) — see requirements-test.txt and
# the setup guide for the install steps.

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.db.base import Base
from app.db.session import get_db
from app.models.orm.user import User
from app.core.security import create_access_token, hash_password

# ── In-memory SQLite engine, shared across connections within a test ──
engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


@pytest.fixture(scope="function")
def db_session():
    """Fresh, empty schema for every single test function."""
    Base.metadata.create_all(bind=engine)
    session = TestSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def client(db_session):
    """TestClient with the real app, but pointed at the in-memory DB."""
    def _override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def _make_user(db_session, role, email):
    user = User(
        full_name=f"Test {role.capitalize()}",
        email=email,
        password_hash=hash_password("testpassword123"),
        role=role,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    token = create_access_token({"sub": str(user.id), "role": user.role})
    return {"user": user, "token": token, "headers": {"Authorization": f"Bearer {token}"}}


@pytest.fixture
def inspector(db_session):
    return _make_user(db_session, "inspector", "inspector@test.com")


@pytest.fixture
def manager(db_session):
    return _make_user(db_session, "manager", "manager@test.com")


@pytest.fixture
def admin(db_session):
    return _make_user(db_session, "admin", "admin@test.com")
