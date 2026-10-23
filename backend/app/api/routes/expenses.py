"""API routes for budget overview and expense tracking with owner authorization."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.repositories.event_repository import event_repository
from app.repositories.expense_repository import expense_repository
from app.schemas.expense import (
    BudgetItemCreate,
    BudgetItemResponse,
    BudgetItemUpdate,
    BudgetSummaryResponse,
)

router = APIRouter(prefix="/events/{event_id}/budget", tags=["Budget & Expenses"])


@router.get("", response_model=BudgetSummaryResponse, summary="Get Event Budget Summary")
async def get_event_budget(
    event_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BudgetSummaryResponse:
    """
    Retrieve authoritative financial budget summary for an event,
    ensuring the event belongs to the authenticated user.
    """
    event = event_repository.get_by_id(db, event_id, owner_id=str(current_user.id))
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )
    return expense_repository.get_summary(db, event)


@router.post(
    "/items",
    response_model=BudgetItemResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Add Budget Item",
)
async def create_budget_item(
    event_id: str,
    payload: BudgetItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BudgetItemResponse:
    """Create a new budget allocation line item for the specified user event."""
    event = event_repository.get_by_id(db, event_id, owner_id=str(current_user.id))
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )
    item = expense_repository.create(db, event_id, payload)
    return BudgetItemResponse(
        id=str(item.id),
        event_id=str(item.event_id),
        category=item.category,
        item_name=item.item_name,
        planned_amount=item.planned_amount,
        actual_amount=item.actual_amount,
        currency=item.currency,
        notes=item.notes,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


@router.put("/items/{item_id}", response_model=BudgetItemResponse, summary="Update Budget Item")
async def update_budget_item(
    event_id: str,
    item_id: str,
    payload: BudgetItemUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BudgetItemResponse:
    """Update planned amount, actual expense, or notes on a budget line item."""
    event = event_repository.get_by_id(db, event_id, owner_id=str(current_user.id))
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )
    item = expense_repository.get_by_id(db, item_id)
    if not item or str(item.event_id) != event_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Budget item '{item_id}' not found for event '{event_id}'.",
        )
    updated = expense_repository.update(db, item, payload)
    return BudgetItemResponse(
        id=str(updated.id),
        event_id=str(updated.event_id),
        category=updated.category,
        item_name=updated.item_name,
        planned_amount=updated.planned_amount,
        actual_amount=updated.actual_amount,
        currency=updated.currency,
        notes=updated.notes,
        created_at=updated.created_at,
        updated_at=updated.updated_at,
    )


@router.delete(
    "/items/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete Budget Item",
)
async def delete_budget_item(
    event_id: str,
    item_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Remove a budget line item from an event."""
    event = event_repository.get_by_id(db, event_id, owner_id=str(current_user.id))
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event '{event_id}' not found.",
        )
    item = expense_repository.get_by_id(db, item_id)
    if not item or str(item.event_id) != event_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Budget item '{item_id}' not found for event '{event_id}'.",
        )
    expense_repository.delete(db, item)
