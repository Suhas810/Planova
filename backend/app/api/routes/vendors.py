"""API routes for vendor directory and service provider management with user authorization."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.models.vendor import Vendor
from app.repositories.event_repository import event_repository
from app.repositories.vendor_repository import vendor_repository
from app.schemas.vendor import VendorCreate, VendorResponse, VendorStatus, VendorUpdate

router = APIRouter(prefix="/events/{event_id}/vendors", tags=["Vendors"])


def vendor_to_response(vendor: Vendor) -> VendorResponse:
    """Map SQLAlchemy Vendor model to VendorResponse schema."""
    return VendorResponse(
        id=str(vendor.id),
        event_id=str(vendor.event_id),
        name=vendor.name,
        category=vendor.category,
        contact_info=vendor.contact_info,
        email=vendor.email,
        phone=vendor.phone,
        website=vendor.website,
        estimated_cost=vendor.estimated_cost,
        actual_cost=vendor.actual_cost,
        status=VendorStatus(vendor.status),
        notes=vendor.notes,
        created_at=vendor.created_at,
        updated_at=vendor.updated_at,
    )


@router.get("", response_model=list[VendorResponse], summary="List Event Vendors")
async def list_event_vendors(
    event_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[VendorResponse]:
    """Retrieve all suppliers and service providers for the user's event."""
    event = event_repository.get_by_id(db, event_id, owner_id=str(current_user.id))
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )
    vendors = vendor_repository.get_by_event(db, event_id)
    return [vendor_to_response(v) for v in vendors]


@router.post(
    "",
    response_model=VendorResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add Vendor",
)
async def create_vendor(
    event_id: str,
    payload: VendorCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> VendorResponse:
    """Add a new vendor record to the user's event."""
    event = event_repository.get_by_id(db, event_id, owner_id=str(current_user.id))
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )
    vendor = vendor_repository.create(db, event_id, payload)
    return vendor_to_response(vendor)


@router.put("/{vendor_id}", response_model=VendorResponse, summary="Update Vendor")
async def update_vendor(
    event_id: str,
    vendor_id: str,
    payload: VendorUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> VendorResponse:
    """Update contact information, pricing quotes, or booking status for a vendor."""
    event = event_repository.get_by_id(db, event_id, owner_id=str(current_user.id))
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )
    vendor = vendor_repository.get_by_id(db, vendor_id)
    if not vendor or str(vendor.event_id) != event_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Vendor '{vendor_id}' not found for event '{event_id}'.",
        )
    updated = vendor_repository.update(db, vendor, payload)
    return vendor_to_response(updated)


@router.delete(
    "/{vendor_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete Vendor",
)
async def delete_vendor(
    event_id: str,
    vendor_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Remove a vendor record from the user's event."""
    event = event_repository.get_by_id(db, event_id, owner_id=str(current_user.id))
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )
    vendor = vendor_repository.get_by_id(db, vendor_id)
    if not vendor or str(vendor.event_id) != event_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Vendor '{vendor_id}' not found for event '{event_id}'.",
        )
    vendor_repository.delete(db, vendor)
