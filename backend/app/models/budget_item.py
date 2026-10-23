"""SQLAlchemy ORM model for budget items and expense allocations."""

from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING, Optional
import uuid

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.event import Event


class BudgetItem(Base):
    """
    Budget item or expense line item associated with an event.
    
    Tracks planned vs actual expenditure for categories like Venue, Catering,
    Photography, Flowers, Entertainment, etc.
    """

    __tablename__ = "budget_items"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    event_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("events.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        comment="Associated event identifier",
    )
    category: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        index=True,
        comment="Budget category: venue, catering, decor, etc.",
    )
    item_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
        comment="Description or name of the expense line item",
    )
    planned_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
        server_default="0.00",
        default=Decimal("0.00"),
        comment="Target estimated cost allocation",
    )
    actual_amount: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(12, 2),
        nullable=True,
        comment="Actual invoiced or paid cost, if incurred",
    )
    currency: Mapped[str] = mapped_column(
        String(3),
        nullable=False,
        server_default="USD",
        default="USD",
        comment="Currency code matching parent event",
    )
    notes: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        comment="Payment terms, vendor details, or item notes",
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    # Relationships
    event: Mapped["Event"] = relationship(
        "Event",
        back_populates="budget_items",
    )

    def __init__(self, **kwargs):
        kwargs.setdefault("planned_amount", Decimal("0.00"))
        kwargs.setdefault("currency", "USD")
        super().__init__(**kwargs)

    # Constraints and compound indexes

    __table_args__ = (
        CheckConstraint(
            "planned_amount >= 0",
            name="chk_budget_items_planned_amount_non_negative",
        ),
        CheckConstraint(
            "actual_amount IS NULL OR actual_amount >= 0",
            name="chk_budget_items_actual_amount_non_negative",
        ),
        Index("idx_budget_items_event_category", event_id, category),
    )

    @property
    def name(self) -> str:
        return self.item_name

    def __repr__(self) -> str:
        return f"<BudgetItem id={self.id} item='{self.item_name}' planned={self.planned_amount}>"
