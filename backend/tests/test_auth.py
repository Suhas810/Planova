"""Unit and integration tests for authentication, JWT issuance, password hashing, and user profile."""

from datetime import timedelta
import pytest
from fastapi.testclient import TestClient

from app.core.deps import get_current_user
from app.core.security import create_access_token, get_password_hash, verify_password
from app.main import app

client = TestClient(app)


@pytest.fixture(autouse=True)
def restore_real_auth():
    """Ensure real get_current_user dependency runs for auth tests."""
    app.dependency_overrides.pop(get_current_user, None)
    yield


# -----------------------------------------------------------------------------
# Security utilities tests
# -----------------------------------------------------------------------------

def test_password_hashing_and_verification():
    """Verify that password hashing uses scrypt and validates correctly."""
    raw_pw = "SuperSecretEvent2026!"
    hashed = get_password_hash(raw_pw)

    assert hashed.startswith("scrypt$")
    assert verify_password(raw_pw, hashed) is True
    assert verify_password("WrongPassword!", hashed) is False
    assert verify_password("", hashed) is False


def test_jwt_token_creation_and_expiration():
    """Verify JWT access token issuance and signature validation."""
    sub = "user-123-uuid"
    token = create_access_token(sub, claims={"email": "planner@planova.ai"}, expires_delta=timedelta(minutes=5))
    assert isinstance(token, str)
    assert len(token) > 20

    # Token with negative delta should be expired
    expired_token = create_access_token(sub, expires_delta=timedelta(seconds=-10))
    from app.core.security import decode_access_token
    assert decode_access_token(expired_token) is None


# -----------------------------------------------------------------------------
# API Route Tests: Signup
# -----------------------------------------------------------------------------

def test_signup_success():
    """Test registering a new account successfully."""
    payload = {
        "email": "sophia.events@planova.ai",
        "password": "ValidPassword2026!",
        "full_name": "Sophia Vance",
    }
    response = client.post("/api/v1/auth/signup", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["expires_in"] > 0
    assert data["user"]["email"] == "sophia.events@planova.ai"
    assert data["user"]["full_name"] == "Sophia Vance"
    assert "id" in data["user"]


def test_signup_duplicate_email_fails():
    """Test registering with an existing email returns HTTP 400."""
    payload = {
        "email": "unique@planova.ai",
        "password": "Password123!",
        "full_name": "First User",
    }
    resp1 = client.post("/api/v1/auth/signup", json=payload)
    assert resp1.status_code == 201

    # Attempt duplicate registration with different case
    dup_payload = {
        "email": "UNIQUE@planova.ai",
        "password": "DifferentPassword123!",
        "full_name": "Duplicate User",
    }
    resp2 = client.post("/api/v1/auth/signup", json=dup_payload)
    assert resp2.status_code == 400
    assert "already registered" in resp2.json()["detail"].lower()


def test_signup_short_password_fails():
    """Test passwords shorter than 8 characters fail with HTTP 422."""
    payload = {
        "email": "short@planova.ai",
        "password": "short",
        "full_name": "Short Password",
    }
    response = client.post("/api/v1/auth/signup", json=payload)
    assert response.status_code == 422


# -----------------------------------------------------------------------------
# API Route Tests: Login
# -----------------------------------------------------------------------------

def test_login_success():
    """Test authenticating with valid credentials returns JWT token."""
    signup_payload = {
        "email": "marcus@planova.ai",
        "password": "MarcusSecurePass2026!",
        "full_name": "Marcus Aurelius",
    }
    client.post("/api/v1/auth/signup", json=signup_payload)

    login_payload = {
        "email": "marcus@planova.ai",
        "password": "MarcusSecurePass2026!",
    }
    response = client.post("/api/v1/auth/login", json=login_payload)
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "marcus@planova.ai"
    assert data["user"]["full_name"] == "Marcus Aurelius"


def test_login_invalid_password_fails():
    """Test login with incorrect password returns HTTP 401."""
    signup_payload = {
        "email": "elena@planova.ai",
        "password": "ElenaPassword2026!",
        "full_name": "Elena Rostova",
    }
    client.post("/api/v1/auth/signup", json=signup_payload)

    login_payload = {
        "email": "elena@planova.ai",
        "password": "WrongPassword123!",
    }
    response = client.post("/api/v1/auth/login", json=login_payload)
    assert response.status_code == 401
    assert "incorrect email or password" in response.json()["detail"].lower()


def test_login_nonexistent_email_fails():
    """Test login with nonexistent email returns HTTP 401."""
    response = client.post("/api/v1/auth/login", json={
        "email": "nobody@planova.ai",
        "password": "SomePassword123!",
    })
    assert response.status_code == 401


# -----------------------------------------------------------------------------
# API Route Tests: /auth/me profile
# -----------------------------------------------------------------------------

def test_get_me_authenticated():
    """Test accessing /auth/me with valid Bearer token returns profile."""
    signup_resp = client.post("/api/v1/auth/signup", json={
        "email": "profile_test@planova.ai",
        "password": "SecurePassword123!",
        "full_name": "Profile Tester",
    })
    token = signup_resp.json()["access_token"]

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "profile_test@planova.ai"
    assert data["full_name"] == "Profile Tester"
    assert data["is_active"] is True


def test_get_me_unauthenticated_fails():
    """Test accessing /auth/me without token returns HTTP 401."""
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401


def test_get_me_tampered_token_fails():
    """Test accessing /auth/me with invalid or tampered token returns HTTP 401."""
    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer not-a-valid-jwt-token"},
    )
    assert response.status_code == 401


# -----------------------------------------------------------------------------
# API Route Tests: Forgot Password
# -----------------------------------------------------------------------------

def test_forgot_password_endpoint():
    """Test forgot-password endpoint returns neutral success message."""
    response = client.post("/api/v1/auth/forgot-password", json={
        "email": "any_address@planova.ai",
    })
    assert response.status_code == 200
    assert "instructions" in response.json()["message"].lower()
