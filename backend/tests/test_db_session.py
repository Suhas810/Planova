"""Tests for database session injection, lifecycle, rollback, and health endpoint integration."""

from unittest.mock import patch
from fastapi import HTTPException
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import text

from app.core.config import settings
from app.db.base import Base
from app.db.session import (
    check_database_connection,
    get_db,
    get_engine,
    get_session_factory,
    reset_engine,
)
from app.main import app

client = TestClient(app)


def test_health_endpoint_reports_not_configured_when_no_db():
    """Verify that health check endpoint returns 200 with database='not_configured'."""
    with patch("app.db.session.settings.DATABASE_URL", ""):
        response = client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert data["database"] == "not_configured"


def test_get_db_raises_503_when_unconfigured():
    """Verify get_db dependency raises HTTP 503 when database is not configured."""
    with patch("app.db.session.settings.DATABASE_URL", ""):
        db_gen = get_db()
        with pytest.raises(HTTPException) as exc_info:
            next(db_gen)
        assert exc_info.value.status_code == 503
        assert "not configured" in exc_info.value.detail


def test_session_lifecycle_with_isolated_sqlite_db():
    """
    Test session factory, table creation, commit, and query with an isolated in-memory DB.
    """
    test_db_url = "sqlite:///:memory:"
    reset_engine()

    try:
        engine = get_engine(test_db_url)
        # Create all tables in SQLite for testing
        Base.metadata.create_all(bind=engine)

        factory = get_session_factory(test_db_url)
        with factory() as session:
            # Query table counts
            result = session.execute(text("SELECT count(*) FROM events")).scalar()
            assert result == 0

        # Verify safe ping
        with patch("app.db.session.settings.DATABASE_URL", test_db_url):
            ok, status_msg = check_database_connection()
            assert ok is True
            assert status_msg == "connected"

    finally:
        reset_engine()


def test_session_rollback_on_exception():
    """Verify session rolls back uncommitted data when an exception occurs inside get_db."""
    test_db_url = "sqlite:///:memory:"
    reset_engine()

    try:
        with patch("app.db.session.settings.DATABASE_URL", test_db_url):
            engine = get_engine(test_db_url)
            Base.metadata.create_all(bind=engine)

            db_gen = get_db()
            session = next(db_gen)

            # Insert an uncommitted row
            session.execute(
                text("INSERT INTO events (id, title, event_type, event_date, guest_count, budget, currency, status) "
                     "VALUES ('11111111-1111-1111-1111-111111111111', 'Temp', 'other', '2026-11-11', 10, 100, 'USD', 'planning')")
            )

            # Trigger exception in generator
            with pytest.raises(RuntimeError):
                db_gen.throw(RuntimeError("Simulated business logic failure"))

            # Check that the uncommitted row was rolled back
            factory = get_session_factory(test_db_url)
            with factory() as verify_session:
                count = verify_session.execute(text("SELECT count(*) FROM events")).scalar()
                assert count == 0

    finally:
        reset_engine()
