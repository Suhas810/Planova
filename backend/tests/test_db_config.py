"""Tests for database configuration, URL normalization, and unconfigured safety."""

import os
from unittest.mock import patch

import pytest
from app.core.config import Settings
from app.db.session import (
    DatabaseNotConfiguredError,
    check_database_connection,
    get_engine,
    get_session_factory,
    is_database_configured,
    reset_engine,
)


def test_is_database_configured_false_when_empty():
    """Verify is_database_configured returns False when DATABASE_URL is empty."""
    s = Settings()
    s.DATABASE_URL = ""
    assert s.is_database_configured is False

    s.DATABASE_URL = "   "
    assert s.is_database_configured is False


def test_is_database_configured_true_when_set():
    """Verify is_database_configured returns True when DATABASE_URL is set."""
    s = Settings()
    s.DATABASE_URL = "postgresql+psycopg://user:pass@localhost:5432/testdb"
    assert s.is_database_configured is True


def test_url_normalization_postgres_to_psycopg():
    """Test that postgres:// and postgresql:// are normalized to postgresql+psycopg://."""
    s = Settings()

    # postgres://
    s.DATABASE_URL = "postgres://user:pass@localhost:5432/mydb"
    assert s.get_normalized_database_url() == "postgresql+psycopg://user:pass@localhost:5432/mydb"

    # postgresql:// without explicit driver
    s.DATABASE_URL = "postgresql://user:pass@localhost:5432/mydb"
    assert s.get_normalized_database_url() == "postgresql+psycopg://user:pass@localhost:5432/mydb"

    # already has driver specified
    s.DATABASE_URL = "postgresql+psycopg://user:pass@localhost:5432/mydb"
    assert s.get_normalized_database_url() == "postgresql+psycopg://user:pass@localhost:5432/mydb"

    # sqlite
    s.DATABASE_URL = "sqlite:///:memory:"
    assert s.get_normalized_database_url() == "sqlite:///:memory:"

    # empty
    s.DATABASE_URL = ""
    assert s.get_normalized_database_url() == ""


def test_get_engine_raises_when_unconfigured():
    """Verify get_engine raises DatabaseNotConfiguredError if no DATABASE_URL is configured."""
    reset_engine()
    with patch("app.db.session.settings.DATABASE_URL", ""):
        with pytest.raises(DatabaseNotConfiguredError) as exc_info:
            get_engine()
        assert "DATABASE_URL is not configured" in str(exc_info.value)


def test_get_session_factory_raises_when_unconfigured():
    """Verify get_session_factory raises DatabaseNotConfiguredError if unconfigured."""
    reset_engine()
    with patch("app.db.session.settings.DATABASE_URL", ""):
        with pytest.raises(DatabaseNotConfiguredError):
            get_session_factory()


def test_check_database_connection_safe_when_unconfigured():
    """Verify check_database_connection returns (False, msg) safely when unconfigured."""
    reset_engine()
    with patch("app.db.session.settings.DATABASE_URL", ""):
        ok, msg = check_database_connection()
        assert ok is False
        assert "DATABASE_URL is not configured" in msg
