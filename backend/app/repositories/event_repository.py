"""Repository pattern for event database persistence."""

from datetime import date
from typing import Optional
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.event import Event
from app.schemas.event import EventCreate, EventUpdate


def calculate_days_remaining(event_date: date) -> int:
    """Calculate remaining days until target event date (non-negative)."""
    today = date.today()
    return max(0, (event_date - today).days)


class EventRepository:
    """Encapsulates SQL operations for the events table."""

    @staticmethod
    def get_all(
        db: Session,
        limit: int = 100,
        offset: int = 0,
        owner_id: Optional[str] = None,
    ) -> list[Event]:
        """Fetch events ordered by scheduled date ascending, optionally isolated by owner."""
        stmt = select(Event)
        if owner_id is not None:
            stmt = stmt.where(Event.owner_id == owner_id)
        stmt = stmt.order_by(Event.event_date.asc()).limit(limit).offset(offset)
        return list(db.scalars(stmt).all())

    @staticmethod
    def get_by_id(
        db: Session,
        event_id: str,
        owner_id: Optional[str] = None,
    ) -> Optional[Event]:
        """Fetch a single event by UUID string, optionally isolated by owner."""
        try:
            parsed_uuid = uuid.UUID(event_id)
        except (ValueError, AttributeError):
            return None

        if owner_id is not None:
            stmt = select(Event).where(Event.id == parsed_uuid, Event.owner_id == owner_id)
            return db.scalars(stmt).first()

        return db.get(Event, parsed_uuid)

    @staticmethod
    def create(db: Session, event_data: EventCreate, owner_id: Optional[str] = None) -> Event:
        """Create and persist a new Event."""
        new_event = Event(
            id=uuid.uuid4(),
            title=event_data.title,
            event_type=event_data.event_type.value,
            event_date=event_data.date,
            guest_count=event_data.guest_count,
            budget=event_data.budget_total,
            currency=event_data.currency,
            location=event_data.location,
            description=event_data.notes,
            status="planning",
            owner_id=owner_id,
        )
        db.add(new_event)
        db.commit()
        db.refresh(new_event)
        return new_event

    @staticmethod
    def update(db: Session, event: Event, update_data: EventUpdate) -> Event:
        """Update fields on an existing Event."""
        if update_data.title is not None:
            event.title = update_data.title
        if update_data.event_type is not None:
            event.event_type = update_data.event_type.value
        if update_data.date is not None:
            event.event_date = update_data.date
        if update_data.guest_count is not None:
            event.guest_count = update_data.guest_count
        if update_data.budget_total is not None:
            event.budget = update_data.budget_total
        if update_data.currency is not None:
            event.currency = update_data.currency
        if update_data.location is not None:
            event.location = update_data.location
        if update_data.notes is not None:
            event.description = update_data.notes
        if update_data.status is not None:
            event.status = update_data.status.value

        db.commit()
        db.refresh(event)
        return event

    @staticmethod
    def delete(db: Session, event: Event) -> None:
        """Delete an event and cascade-remove related records."""
        db.delete(event)
        db.commit()


event_repository = EventRepository()
