"""SQLAlchemy ORM model for vendors and event service providers."""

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


class Vendor(Base):
    """
    Vendor or service supplier associated with an event.
    
    Tracks contact information, categories (catering, photography, music, etc.),
    estimated costs, booking status, and notes.
    """

    __tablename__ = "vendors"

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
    name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
        comment="Vendor business or contact name",
    )
    category: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        index=True,
        comment="Vendor category: Catering, Photography, Music/DJ, Venue, Florist, etc.",
    )
    contact_info: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        comment="Summary of contact details, preferred communication channel, or address",
    )
    email: Mapped[Optional[str]] = mapped_column(
        String(255),
        nullable=True,
        comment="Vendor email address",
    )
    phone: Mapped[Optional[str]] = mapped_column(
        String(50),
        nullable=True,
        comment="Vendor telephone or mobile number",
    )
    website: Mapped[Optional[str]] = mapped_column(
        String(255),
        nullable=True,
        comment="Portfolio or website link",
    )
    estimated_cost: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(12, 2),
        nullable=True,
        comment="Estimated cost estimate (not a verified final quote)",
    )
    actual_cost: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(12, 2),
        nullable=True,
        comment="Contracted or paid amount upon booking",
    )
    status: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        server_default="researching",
        default="researching",
        index=True,
        comment="Vendor status: researching, contacted, booked, declined",
    )
    notes: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        comment="Notes on proposals, packages, or cancellation policies",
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
        back_populates="vendors",
    )

    def __init__(self, **kwargs):
        kwargs.setdefault("status", "researching")
        super().__init__(**kwargs)

    # Constraints and compound indexes

    __table_args__ = (
        CheckConstraint(
            "estimated_cost IS NULL OR estimated_cost >= 0",
            name="chk_vendors_estimated_cost_non_negative",
        ),
        CheckConstraint(
            "actual_cost IS NULL OR actual_cost >= 0",
            name="chk_vendors_actual_cost_non_negative",
        ),
        CheckConstraint(
            "status IN ('researching', 'contacted', 'booked', 'declined')",
            name="chk_vendors_status_valid",
        ),
        Index("idx_vendors_event_category", event_id, category),
    )

    def __repr__(self) -> str:
        return f"<Vendor id={self.id} name='{self.name}' category='{self.category}' status={self.status}>"
