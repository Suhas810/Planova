"""SQLAlchemy ORM model for guests and attendee management."""

from datetime import datetime
from typing import TYPE_CHECKING, Optional
import uuid

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.event import Event


class Guest(Base):
    """
    Guest or attendee invited to an event.
    
    Tracks RSVP status, party size (plus ones), contact email,
    and dietary requirements or allergies.
    """

    __tablename__ = "guests"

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
        comment="Full guest name",
    )
    email: Mapped[Optional[str]] = mapped_column(
        String(255),
        nullable=True,
        comment="Guest contact email address",
    )
    rsvp_status: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        server_default="pending",
        default="pending",
        comment="RSVP status: pending, attending, declined, tentative",
    )
    dietary_notes: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        comment="Dietary restrictions, allergies, or special meal requests",
    )
    plus_ones: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        server_default="0",
        default=0,
        comment="Number of additional companions attending with this guest",
    )
    notes: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        comment="Seating arrangement or other guest notes",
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
        back_populates="guests",
    )

    def __init__(self, **kwargs):
        kwargs.setdefault("rsvp_status", "pending")
        kwargs.setdefault("plus_ones", 0)
        super().__init__(**kwargs)

    # Constraints and compound indexes

    __table_args__ = (
        CheckConstraint(
            "rsvp_status IN ('pending', 'attending', 'declined', 'tentative')",
            name="chk_guests_rsvp_status_valid",
        ),
        CheckConstraint(
            "plus_ones >= 0",
            name="chk_guests_plus_ones_non_negative",
        ),
        Index("idx_guests_event_rsvp", event_id, rsvp_status),
    )

    def __repr__(self) -> str:
        return f"<Guest id={self.id} name='{self.name}' rsvp={self.rsvp_status}>"
