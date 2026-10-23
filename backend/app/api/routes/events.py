"""API routes for event management with database persistence and user isolation."""

import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.event import Event
from app.models.user import User
from app.repositories.event_repository import calculate_days_remaining, event_repository
from app.schemas.event import EventCreate, EventResponse, EventStatus, EventType, EventUpdate

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/events", tags=["Events"])


def event_to_response(event: Event) -> EventResponse:
    """Map SQLAlchemy Event model instance to EventResponse Pydantic schema."""
    return EventResponse(
        id=str(event.id),
        title=event.title,
        event_type=EventType(event.event_type),
        date=event.event_date,
        guest_count=event.guest_count,
        budget_total=event.budget,
        currency=event.currency,
        location=event.location,
        notes=event.description,
        status=EventStatus(event.status),
        days_remaining=calculate_days_remaining(event.event_date),
    )


@router.get("", response_model=list[EventResponse], summary="List Events")
async def list_events(
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[EventResponse]:
    """Retrieve scheduled events belonging exclusively to the authenticated user."""
    events = event_repository.get_all(
        db,
        limit=limit,
        offset=offset,
        owner_id=str(current_user.id),
    )
    return [event_to_response(e) for e in events]


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create Event",
)
async def create_event(
    payload: EventCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EventResponse:
    """Validate and persist a new event bound to the authenticated user's ID."""
    event = event_repository.create(db, payload, owner_id=str(current_user.id))
    logger.info("Created event id=%s title='%s' owner=%s", event.id, event.title, current_user.id)
    return event_to_response(event)


@router.get("/{event_id}", response_model=EventResponse, summary="Get Event by ID")
async def get_event(
    event_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EventResponse:
    """Retrieve a single event owned by the authenticated user."""
    event = event_repository.get_by_id(db, event_id, owner_id=str(current_user.id))
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )
    return event_to_response(event)


@router.put("/{event_id}", response_model=EventResponse, summary="Update Event")
async def update_event(
    event_id: str,
    payload: EventUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EventResponse:
    """Modify details of an existing event owned by the authenticated user."""
    event = event_repository.get_by_id(db, event_id, owner_id=str(current_user.id))
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )
    updated = event_repository.update(db, event, payload)
    logger.info("Updated event id=%s by owner=%s", event_id, current_user.id)
    return event_to_response(updated)


@router.delete(
    "/{event_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete Event",
)
async def delete_event(
    event_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Delete an event and cascade-remove all child resources owned by the user."""
    event = event_repository.get_by_id(db, event_id, owner_id=str(current_user.id))
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )
    event_repository.delete(db, event)
    logger.info("Deleted event id=%s and cascaded relations by owner=%s", event_id, current_user.id)
