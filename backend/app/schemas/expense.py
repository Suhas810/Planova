"""Pydantic schemas for budget items, expense tracking, and financial summaries."""

from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class BudgetItemCreate(BaseModel):
    """Schema for creating a new budget line item."""

    category: str = Field(..., min_length=2, max_length=100, description="Budget category (e.g. Venue, Catering)")
    item_name: str = Field(..., min_length=2, max_length=150, description="Name or description of expense item")
    planned_amount: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0.00"), description="Planned cost allocation")
    actual_amount: Optional[Decimal] = Field(default=None, ge=Decimal("0.00"), description="Actual incurred or paid amount")
    currency: str = Field(default="USD", min_length=3, max_length=3, description="Currency code")
    notes: Optional[str] = Field(default=None, max_length=2000, description="Vendor details or payment notes")

    @field_validator("category", "item_name")
    @classmethod
    def validate_non_empty_strings(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("Field cannot be blank.")
        return stripped


class BudgetItemUpdate(BaseModel):
    """Schema for updating an existing budget line item."""

    category: Optional[str] = Field(default=None, min_length=2, max_length=100)
    item_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    planned_amount: Optional[Decimal] = Field(default=None, ge=Decimal("0.00"))
    actual_amount: Optional[Decimal] = Field(default=None, ge=Decimal("0.00"))
    notes: Optional[str] = Field(default=None, max_length=2000)


class BudgetItemResponse(BaseModel):
    """Schema representing a budget item response."""

    model_config = ConfigDict(from_attributes=True)

    id: str = Field(..., description="Unique budget item ID")
    event_id: str = Field(..., description="Associated event ID")
    category: str
    item_name: str
    planned_amount: Decimal
    actual_amount: Optional[Decimal] = None
    currency: str = "USD"
    notes: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class CategorySpending(BaseModel):
    """Aggregated spending breakdown per category."""

    category: str
    planned_total: Decimal
    actual_total: Decimal
    item_count: int


class BudgetSummaryResponse(BaseModel):
    """Authoritative financial summary calculated on the backend with decimal precision."""

    event_id: str
    event_title: str
    currency: str
    total_budget: Decimal
    total_planned: Decimal
    total_actual: Decimal
    remaining_budget: Decimal
    category_breakdown: list[CategorySpending] = []
    items: list[BudgetItemResponse] = []
