"""Global pytest fixtures and test database isolation."""

import uuid
from fastapi import Depends
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.deps import get_current_user
from app.core.security import get_password_hash
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models.user import User

# Shared in-memory SQLite test engine
test_engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def override_get_db():
    """Dependency override providing an isolated test database session."""
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


DEFAULT_TEST_USER_ID = uuid.UUID("a1b2c3d4-e5f6-4a1b-8c2d-3e4f5a6b7c8d")


def override_get_current_user(db=Depends(override_get_db)) -> User:
    """Dependency override returning active test user for general API tests."""
    user = db.get(User, DEFAULT_TEST_USER_ID)
    if not user:
        user = User(
            id=DEFAULT_TEST_USER_ID,
            email="default_test@planova.ai",
            full_name="Default Test Planner",
            hashed_password=get_password_hash("password123"),
            is_active=True,
        )
        db.add(user)
        db.commit()
    return user


@pytest.fixture(autouse=True)
def isolated_test_db():
    """Create fresh tables for each test and clean them up after."""
    Base.metadata.create_all(bind=test_engine)
    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_get_current_user
    yield
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=test_engine)
