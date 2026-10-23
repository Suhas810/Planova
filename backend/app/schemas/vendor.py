"""Pydantic schemas for vendor management and service provider directory."""

from datetime import datetime
from decimal import Decimal
from enum import Enum
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class VendorStatus(str, Enum):
    RESEARCHING = "researching"
    CONTACTED = "contacted"
    BOOKED = "booked"
    DECLINED = "declined"


class VendorCreate(BaseModel):
    """Schema for adding a vendor to an event."""

    name: str = Field(..., min_length=2, max_length=150, description="Vendor business name")
    category: str = Field(..., min_length=2, max_length=100, description="Vendor category (e.g. Photography, Catering)")
    contact_info: Optional[str] = Field(default=None, max_length=1000, description="Contact details")
    email: Optional[str] = Field(default=None, max_length=255, description="Email address")
    phone: Optional[str] = Field(default=None, max_length=50, description="Phone number")
    website: Optional[str] = Field(default=None, max_length=255, description="Website URL")
    estimated_cost: Optional[Decimal] = Field(default=None, ge=Decimal("0.00"), description="Estimated proposal cost")
    actual_cost: Optional[Decimal] = Field(default=None, ge=Decimal("0.00"), description="Contracted or paid cost")
    status: VendorStatus = Field(default=VendorStatus.RESEARCHING, description="Booking status")
    notes: Optional[str] = Field(default=None, max_length=2000, description="Package notes or cancellation terms")

    @field_validator("name", "category")
    @classmethod
    def validate_non_empty(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("Field cannot be blank.")
        return stripped


class VendorUpdate(BaseModel):
    """Schema for updating vendor details."""

    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    category: Optional[str] = Field(default=None, min_length=2, max_length=100)
    contact_info: Optional[str] = Field(default=None, max_length=1000)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=50)
    website: Optional[str] = Field(default=None, max_length=255)
    estimated_cost: Optional[Decimal] = Field(default=None, ge=Decimal("0.00"))
    actual_cost: Optional[Decimal] = Field(default=None, ge=Decimal("0.00"))
    status: Optional[VendorStatus] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class VendorResponse(BaseModel):
    """Schema representing a vendor response."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    event_id: str
    name: str
    category: str
    contact_info: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    estimated_cost: Optional[Decimal] = None
    actual_cost: Optional[Decimal] = None
    status: VendorStatus = VendorStatus.RESEARCHING
    notes: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
