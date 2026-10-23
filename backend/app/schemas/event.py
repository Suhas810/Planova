from datetime import date as DateType
from decimal import Decimal
from enum import Enum
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class EventType(str, Enum):
    WEDDING = "wedding"
    BIRTHDAY = "birthday"
    ANNIVERSARY = "anniversary"
    CORPORATE = "corporate"
    DINNER_PARTY = "dinner_party"
    BABY_SHOWER = "baby_shower"
    GALA = "gala"
    OTHER = "other"


class EventStatus(str, Enum):
    PLANNING = "planning"
    CONFIRMED = "confirmed"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class EventCreate(BaseModel):
    """Schema for creating a new event."""

    title: str = Field(..., min_length=3, max_length=150, description="Event title")
    event_type: EventType = Field(..., description="Type of event")
    date: DateType = Field(..., description="Target event date")
    guest_count: int = Field(..., gt=0, le=10000, description="Expected guest count (must be positive)")
    budget_total: Decimal = Field(..., ge=Decimal("0.00"), description="Target budget envelope (must be non-negative)")
    currency: str = Field(default="USD", min_length=3, max_length=3, description="Currency code")
    location: Optional[str] = Field(default=None, max_length=200, description="Venue or city")
    notes: Optional[str] = Field(default=None, max_length=2000, description="Planning notes or aesthetic vision")

    @field_validator("title")
    @classmethod
    def validate_title_non_empty(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("Event title cannot be blank or whitespace only.")
        return stripped

    @field_validator("date")
    @classmethod
    def validate_future_date(cls, v: DateType) -> DateType:
        today = DateType.today()
        if v < today:
            raise ValueError("Event date cannot be in the past.")
        return v


class EventUpdate(BaseModel):
    """Schema for updating an existing event."""

    title: Optional[str] = Field(default=None, min_length=3, max_length=150)
    event_type: Optional[EventType] = None
    date: Optional[DateType] = None
    guest_count: Optional[int] = Field(default=None, gt=0, le=10000)
    budget_total: Optional[Decimal] = Field(default=None, ge=Decimal("0.00"))
    currency: Optional[str] = Field(default=None, min_length=3, max_length=3)
    location: Optional[str] = Field(default=None, max_length=200)
    notes: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[EventStatus] = None

    @field_validator("title")
    @classmethod
    def validate_title_non_empty(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            stripped = v.strip()
            if not stripped:
                raise ValueError("Event title cannot be blank.")
            return stripped
        return v


class EventResponse(BaseModel):
    """Schema for event responses."""

    model_config = ConfigDict(from_attributes=True)

    id: str = Field(..., description="Unique event identifier")
    title: str = Field(..., description="Event title")
    event_type: EventType = Field(..., description="Type of event")
    date: DateType = Field(..., description="Event date")
    guest_count: int = Field(..., description="Guest count")
    budget_total: Decimal = Field(..., description="Total planned budget")
    currency: str = Field(default="USD", description="Currency code")
    location: Optional[str] = None
    notes: Optional[str] = None
    status: EventStatus = Field(default=EventStatus.PLANNING, description="Current event status")
    days_remaining: int = Field(default=0, description="Calculated days until event")

