"""Pydantic schemas for authentication and user accounts."""

import re
from datetime import datetime
from typing import Optional
import uuid
from pydantic import BaseModel, ConfigDict, Field, field_validator

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")


class UserBase(BaseModel):
    """Shared base properties for a user account."""
    email: str = Field(..., min_length=5, max_length=255, description="Unique email address for authentication")
    full_name: str = Field(..., min_length=2, max_length=150, description="Display or legal name")

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, v: str) -> str:
        clean = v.strip().lower()
        if not EMAIL_REGEX.match(clean):
            raise ValueError("Invalid email address format.")
        return clean


class UserCreate(UserBase):
    """Request payload for new user registration."""
    password: str = Field(
        ...,
        min_length=8,
        max_length=128,
        description="Plaintext password (minimum 8 characters)",
    )


class UserLogin(BaseModel):
    """Request payload for user authentication."""
    email: str = Field(..., description="Registered email address")
    password: str = Field(..., description="Account password")

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, v: str) -> str:
        clean = v.strip().lower()
        if not EMAIL_REGEX.match(clean):
            raise ValueError("Invalid email address format.")
        return clean


class UserResponse(UserBase):
    """Public user profile information returned by API."""
    id: str = Field(..., description="Unique user UUID string")
    is_active: bool = Field(default=True, description="Account status")
    created_at: datetime = Field(..., description="Registration timestamp")

    model_config = ConfigDict(from_attributes=True)


class TokenResponse(BaseModel):
    """JWT access token response bundle."""
    access_token: str = Field(..., description="Signed JWT Bearer token")
    token_type: str = Field(default="bearer", description="Token scheme identifier")
    expires_in: int = Field(..., description="Token lifespan in seconds")
    user: UserResponse = Field(..., description="Authenticated user profile")


class ForgotPasswordRequest(BaseModel):
    """Payload to request password reset instructions."""
    email: str = Field(..., description="Email address associated with account")

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, v: str) -> str:
        clean = v.strip().lower()
        if not EMAIL_REGEX.match(clean):
            raise ValueError("Invalid email address format.")
        return clean


class ForgotPasswordResponse(BaseModel):
    """Confirmation response for forgot-password requests."""
    message: str = Field(
        default="If an account matches that email address, reset instructions will be sent."
    )


class UserUpdate(BaseModel):
    """Payload for updating user profile information."""
    full_name: Optional[str] = Field(None, min_length=2, max_length=150)
    email: Optional[str] = Field(None, min_length=5, max_length=255)

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        clean = v.strip().lower()
        if not EMAIL_REGEX.match(clean):
            raise ValueError("Invalid email address format.")
        return clean


class PasswordChangeRequest(BaseModel):
    """Payload for changing account password."""
    current_password: str = Field(..., min_length=8, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)


class MessageResponse(BaseModel):
    """Generic message response."""
    message: str
