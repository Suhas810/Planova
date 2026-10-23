"""SQLAlchemy ORM model for events."""

from datetime import date, datetime
from decimal import Decimal
from typing import TYPE_CHECKING, Optional
import uuid

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.budget_item import BudgetItem
    from app.models.guest import Guest
    from app.models.task import Task
    from app.models.vendor import Vendor


class Event(Base):
    """
    Event entity representing a planned celebration, gathering, or function.
    
    Acts as the parent entity for budget items, tasks, vendors, and guests.
    """

    __tablename__ = "events"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    title: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
        index=True,
        comment="Human-readable event title or name",
    )
    event_type: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        comment="Event category: wedding, birthday, corporate, etc.",
    )
    description: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        comment="Detailed description or aesthetic theme notes",
    )
    event_date: Mapped[date] = mapped_column(
        Date,
        nullable=False,
        index=True,
        comment="Scheduled date of the event",
    )
    timezone: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        server_default="UTC",
        default="UTC",
        comment="Local timezone for event schedule",
    )
    location: Mapped[Optional[str]] = mapped_column(
        String(255),
        nullable=True,
        comment="Venue name, city, or physical address",
    )
    guest_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        comment="Target number of attendees (must be positive)",
    )
    currency: Mapped[str] = mapped_column(
        String(3),
        nullable=False,
        server_default="USD",
        default="USD",
        comment="ISO 4217 3-letter currency code",
    )
    budget: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
        server_default="0.00",
        default=Decimal("0.00"),
        comment="Total allocated budget limit",
    )
    status: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        server_default="planning",
        default="planning",
        index=True,
        comment="Lifecycle status: planning, confirmed, completed, cancelled",
    )
    owner_id: Mapped[Optional[str]] = mapped_column(
        String(100),
        nullable=True,
        index=True,
        comment="Account or user identifier for ownership and multi-tenant security",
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
    budget_items: Mapped[list["BudgetItem"]] = relationship(
        "BudgetItem",
        back_populates="event",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    tasks: Mapped[list["Task"]] = relationship(
        "Task",
        back_populates="event",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    vendors: Mapped[list["Vendor"]] = relationship(
        "Vendor",
        back_populates="event",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    guests: Mapped[list["Guest"]] = relationship(
        "Guest",
        back_populates="event",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    def __init__(self, **kwargs):
        kwargs.setdefault("status", "planning")
        kwargs.setdefault("timezone", "UTC")
        kwargs.setdefault("currency", "USD")
        kwargs.setdefault("budget", Decimal("0.00"))
        super().__init__(**kwargs)

    # Constraints and compound indexes

    __table_args__ = (
        CheckConstraint("guest_count > 0", name="chk_events_guest_count_positive"),
        CheckConstraint("budget >= 0", name="chk_events_budget_non_negative"),
        CheckConstraint(
            "status IN ('planning', 'confirmed', 'completed', 'cancelled')",
            name="chk_events_status_valid",
        ),
        CheckConstraint(
            "event_type IN ('wedding', 'birthday', 'anniversary', 'corporate', 'dinner_party', 'baby_shower', 'gala', 'other')",
            name="chk_events_type_valid",
        ),
        Index("idx_events_created_at_desc", created_at.desc()),
        Index("idx_events_owner_status", owner_id, status),
    )

    # Compatibility properties for schemas
    @property
    def name(self) -> str:
        return self.title

    @property
    def date(self) -> date:
        return self.event_date

    @property
    def budget_total(self) -> Decimal:
        return self.budget

    @property
    def notes(self) -> Optional[str]:
        return self.description

    def __repr__(self) -> str:
        return f"<Event id={self.id} title='{self.title}' date={self.event_date} budget={self.budget}>"
