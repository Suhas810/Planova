"""API routes for guest list and RSVP management with user authorization."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.guest import Guest
from app.models.user import User
from app.repositories.event_repository import event_repository
from app.repositories.guest_repository import guest_repository
from app.schemas.guest import GuestCreate, GuestResponse, GuestUpdate, RSVPStatus

router = APIRouter(prefix="/events/{event_id}/guests", tags=["Guests & RSVPs"])


def guest_to_response(guest: Guest) -> GuestResponse:
    """Map SQLAlchemy Guest model to GuestResponse schema."""
    return GuestResponse(
        id=str(guest.id),
        event_id=str(guest.event_id),
        name=guest.name,
        email=guest.email,
        rsvp_status=RSVPStatus(guest.rsvp_status),
        dietary_notes=guest.dietary_notes,
        plus_ones=guest.plus_ones,
        notes=guest.notes,
        created_at=guest.created_at,
        updated_at=guest.updated_at,
    )


@router.get("", response_model=list[GuestResponse], summary="List Event Guests")
async def list_event_guests(
    event_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[GuestResponse]:
    """Retrieve all guests and their RSVP statuses for the user's event."""
    event = event_repository.get_by_id(db, event_id, owner_id=str(current_user.id))
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )
    guests = guest_repository.get_by_event(db, event_id)
    return [guest_to_response(g) for g in guests]


@router.post(
    "",
    response_model=GuestResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add Guest",
)
async def create_guest(
    event_id: str,
    payload: GuestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> GuestResponse:
    """Add a guest to the user's event attendee list."""
    event = event_repository.get_by_id(db, event_id, owner_id=str(current_user.id))
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )
    guest = guest_repository.create(db, event_id, payload)
    return guest_to_response(guest)


@router.put("/{guest_id}", response_model=GuestResponse, summary="Update Guest")
async def update_guest(
    event_id: str,
    guest_id: str,
    payload: GuestUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> GuestResponse:
    """Update guest RSVP status, dietary requirements, or plus-one count."""
    event = event_repository.get_by_id(db, event_id, owner_id=str(current_user.id))
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )
    guest = guest_repository.get_by_id(db, guest_id)
    if not guest or str(guest.event_id) != event_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Guest '{guest_id}' not found for event '{event_id}'.",
        )
    updated = guest_repository.update(db, guest, payload)
    return guest_to_response(updated)


@router.delete(
    "/{guest_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete Guest",
)
async def delete_guest(
    event_id: str,
    guest_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Remove a guest from the user's event attendee list."""
    event = event_repository.get_by_id(db, event_id, owner_id=str(current_user.id))
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )
    guest = guest_repository.get_by_id(db, guest_id)
    if not guest or str(guest.event_id) != event_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Guest '{guest_id}' not found for event '{event_id}'.",
        )
    guest_repository.delete(db, guest)
