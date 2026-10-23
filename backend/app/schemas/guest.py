"""Pydantic schemas for event guest list and RSVP management."""

from datetime import datetime
from enum import Enum
from typing import Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class RSVPStatus(str, Enum):
    PENDING = "pending"
    ATTENDING = "attending"
    DECLINED = "declined"
    TENTATIVE = "tentative"


class GuestCreate(BaseModel):
    """Schema for adding an attendee to an event."""

    name: str = Field(..., min_length=2, max_length=150, description="Full guest name")
    email: Optional[str] = Field(default=None, max_length=255, description="Contact email")
    rsvp_status: RSVPStatus = Field(default=RSVPStatus.PENDING, description="RSVP status")
    dietary_notes: Optional[str] = Field(default=None, max_length=1000, description="Dietary restrictions or meal requests")
    plus_ones: int = Field(default=0, ge=0, le=20, description="Additional companions")
    notes: Optional[str] = Field(default=None, max_length=1000, description="Seating or grouping notes")

    @field_validator("name")
    @classmethod
    def validate_name_not_empty(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("Guest name cannot be blank.")
        return stripped

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v.strip():
            # Basic email validation
            if "@" not in v or "." not in v.split("@")[-1]:
                raise ValueError("Invalid email format.")
            return v.strip().lower()
        return None


class GuestUpdate(BaseModel):
    """Schema for updating a guest."""

    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    email: Optional[str] = Field(default=None, max_length=255)
    rsvp_status: Optional[RSVPStatus] = None
    dietary_notes: Optional[str] = Field(default=None, max_length=1000)
    plus_ones: Optional[int] = Field(default=None, ge=0, le=20)
    notes: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and v.strip():
            if "@" not in v or "." not in v.split("@")[-1]:
                raise ValueError("Invalid email format.")
            return v.strip().lower()
        return None


class GuestResponse(BaseModel):
    """Schema representing a guest record."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    event_id: str
    name: str
    email: Optional[str] = None
    rsvp_status: RSVPStatus = RSVPStatus.PENDING
    dietary_notes: Optional[str] = None
    plus_ones: int = 0
    notes: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
