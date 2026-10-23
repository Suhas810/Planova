"""Repository for vendor directory management."""

from typing import Optional
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.vendor import Vendor
from app.schemas.vendor import VendorCreate, VendorUpdate


class VendorRepository:
    """Encapsulates SQL operations for the vendors table."""

    @staticmethod
    def get_by_event(db: Session, event_id: str) -> list[Vendor]:
        """Fetch all vendors for an event, ordered by category and name."""
        try:
            parsed_id = uuid.UUID(event_id)
        except (ValueError, AttributeError):
            return []

        stmt = (
            select(Vendor)
            .where(Vendor.event_id == parsed_id)
            .order_by(Vendor.category.asc(), Vendor.name.asc())
        )
        return list(db.scalars(stmt).all())

    @staticmethod
    def get_by_id(db: Session, vendor_id: str) -> Optional[Vendor]:
        """Fetch a single vendor by UUID string."""
        try:
            parsed_id = uuid.UUID(vendor_id)
        except (ValueError, AttributeError):
            return None
        return db.get(Vendor, parsed_id)

    @staticmethod
    def create(db: Session, event_id: str, data: VendorCreate) -> Vendor:
        """Create and persist a new vendor record."""
        parsed_event_id = uuid.UUID(event_id)
        vendor = Vendor(
            id=uuid.uuid4(),
            event_id=parsed_event_id,
            name=data.name,
            category=data.category,
            contact_info=data.contact_info,
            email=data.email,
            phone=data.phone,
            website=data.website,
            estimated_cost=data.estimated_cost,
            actual_cost=data.actual_cost,
            status=data.status.value,
            notes=data.notes,
        )
        db.add(vendor)
        db.commit()
        db.refresh(vendor)
        return vendor

    @staticmethod
    def update(db: Session, vendor: Vendor, data: VendorUpdate) -> Vendor:
        """Update fields on an existing vendor."""
        if data.name is not None:
            vendor.name = data.name
        if data.category is not None:
            vendor.category = data.category
        if data.contact_info is not None:
            vendor.contact_info = data.contact_info
        if data.email is not None:
            vendor.email = data.email
        if data.phone is not None:
            vendor.phone = data.phone
        if data.website is not None:
            vendor.website = data.website
        if data.estimated_cost is not None:
            vendor.estimated_cost = data.estimated_cost
        if data.actual_cost is not None:
            vendor.actual_cost = data.actual_cost
        if data.status is not None:
            vendor.status = data.status.value
        if data.notes is not None:
            vendor.notes = data.notes

        db.commit()
        db.refresh(vendor)
        return vendor

    @staticmethod
    def delete(db: Session, vendor: Vendor) -> None:
        """Delete a vendor record."""
        db.delete(vendor)
        db.commit()


vendor_repository = VendorRepository()
