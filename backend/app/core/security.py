"""Authentication security utilities: password hashing (scrypt) and JWT tokens."""

from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import secrets
from typing import Any, Optional

import jwt
from app.core.config import settings

ALGORITHM = "HS256"


def get_password_hash(password: str) -> str:
    """
    Hash a password using NIST/OWASP-recommended scrypt with a unique random salt.
    Format returned: 'scrypt$<salt_hex>$<hash_hex>'
    """
    salt_bytes = secrets.token_bytes(16)
    hash_bytes = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt_bytes,
        n=16384,
        r=8,
        p=1,
    )
    return f"scrypt${salt_bytes.hex()}${hash_bytes.hex()}"


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verify a plain password against the stored scrypt hash using constant-time comparison.
    """
    try:
        parts = hashed_password.split("$")
        if len(parts) != 3 or parts[0] != "scrypt":
            return False
        salt_bytes = bytes.fromhex(parts[1])
        stored_hash = bytes.fromhex(parts[2])
        computed_hash = hashlib.scrypt(
            plain_password.encode("utf-8"),
            salt=salt_bytes,
            n=16384,
            r=8,
            p=1,
        )
        return hmac.compare_digest(stored_hash, computed_hash)
    except Exception:
        return False


def create_access_token(
    subject: str,
    claims: Optional[dict[str, Any]] = None,
    expires_delta: Optional[timedelta] = None,
) -> str:
    """Generate a signed JWT access token."""
    now = datetime.now(timezone.utc)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)

    to_encode: dict[str, Any] = {
        "sub": str(subject),
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
    }
    if claims:
        to_encode.update(claims)

    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


def decode_access_token(token: str) -> Optional[dict[str, Any]]:
    """Decode and validate a JWT access token. Return payload or None if invalid."""
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[ALGORITHM],
            options={"require": ["exp", "sub"]},
        )
        return payload
    except (jwt.PyJWTError, ValueError):
        return None
