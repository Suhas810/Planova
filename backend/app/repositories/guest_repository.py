"""Repository for guest list and RSVP management."""

from typing import Optional
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.guest import Guest
from app.schemas.guest import GuestCreate, GuestUpdate


class GuestRepository:
    """Encapsulates SQL operations for the guests table."""

    @staticmethod
    def get_by_event(db: Session, event_id: str) -> list[Guest]:
        """Fetch all guests for an event, ordered by RSVP status and name."""
        try:
            parsed_id = uuid.UUID(event_id)
        except (ValueError, AttributeError):
            return []

        stmt = (
            select(Guest)
            .where(Guest.event_id == parsed_id)
            .order_by(Guest.rsvp_status.asc(), Guest.name.asc())
        )
        return list(db.scalars(stmt).all())

    @staticmethod
    def get_by_id(db: Session, guest_id: str) -> Optional[Guest]:
        """Fetch a single guest by UUID string."""
        try:
            parsed_id = uuid.UUID(guest_id)
        except (ValueError, AttributeError):
            return None
        return db.get(Guest, parsed_id)

    @staticmethod
    def create(db: Session, event_id: str, data: GuestCreate) -> Guest:
        """Create and persist a new guest record."""
        parsed_event_id = uuid.UUID(event_id)
        guest = Guest(
            id=uuid.uuid4(),
            event_id=parsed_event_id,
            name=data.name,
            email=data.email,
            rsvp_status=data.rsvp_status.value,
            dietary_notes=data.dietary_notes,
            plus_ones=data.plus_ones,
            notes=data.notes,
        )
        db.add(guest)
        db.commit()
        db.refresh(guest)
        return guest

    @staticmethod
    def update(db: Session, guest: Guest, data: GuestUpdate) -> Guest:
        """Update fields on an existing guest."""
        if data.name is not None:
            guest.name = data.name
        if data.email is not None:
            guest.email = data.email
        if data.rsvp_status is not None:
            guest.rsvp_status = data.rsvp_status.value
        if data.dietary_notes is not None:
            guest.dietary_notes = data.dietary_notes
        if data.plus_ones is not None:
            guest.plus_ones = data.plus_ones
        if data.notes is not None:
            guest.notes = data.notes

        db.commit()
        db.refresh(guest)
        return guest

    @staticmethod
    def delete(db: Session, guest: Guest) -> None:
        """Delete a guest record."""
        db.delete(guest)
        db.commit()


guest_repository = GuestRepository()
