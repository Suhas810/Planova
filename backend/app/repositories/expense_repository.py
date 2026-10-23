"""Repository for budget items and expense management."""

from collections import defaultdict
from decimal import Decimal
from typing import Optional
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.budget_item import BudgetItem
from app.models.event import Event
from app.schemas.expense import (
    BudgetItemCreate,
    BudgetItemResponse,
    BudgetItemUpdate,
    BudgetSummaryResponse,
    CategorySpending,
)


class ExpenseRepository:
    """Encapsulates SQL operations for budget_items and financial aggregations."""

    @staticmethod
    def get_by_event(db: Session, event_id: str) -> list[BudgetItem]:
        """Fetch all budget items for an event."""
        try:
            parsed_id = uuid.UUID(event_id)
        except (ValueError, AttributeError):
            return []
        stmt = (
            select(BudgetItem)
            .where(BudgetItem.event_id == parsed_id)
            .order_by(BudgetItem.category.asc(), BudgetItem.item_name.asc())
        )
        return list(db.scalars(stmt).all())

    @staticmethod
    def get_by_id(db: Session, item_id: str) -> Optional[BudgetItem]:
        """Fetch a single budget item by UUID string."""
        try:
            parsed_id = uuid.UUID(item_id)
        except (ValueError, AttributeError):
            return None
        return db.get(BudgetItem, parsed_id)

    @staticmethod
    def create(db: Session, event_id: str, data: BudgetItemCreate) -> BudgetItem:
        """Create and persist a new budget line item."""
        parsed_event_id = uuid.UUID(event_id)
        item = BudgetItem(
            id=uuid.uuid4(),
            event_id=parsed_event_id,
            category=data.category,
            item_name=data.item_name,
            planned_amount=data.planned_amount,
            actual_amount=data.actual_amount,
            currency=data.currency,
            notes=data.notes,
        )
        db.add(item)
        db.commit()
        db.refresh(item)
        return item

    @staticmethod
    def update(db: Session, item: BudgetItem, data: BudgetItemUpdate) -> BudgetItem:
        """Update fields on an existing budget line item."""
        if data.category is not None:
            item.category = data.category
        if data.item_name is not None:
            item.item_name = data.item_name
        if data.planned_amount is not None:
            item.planned_amount = data.planned_amount
        if data.actual_amount is not None:
            item.actual_amount = data.actual_amount
        if data.notes is not None:
            item.notes = data.notes

        db.commit()
        db.refresh(item)
        return item

    @staticmethod
    def delete(db: Session, item: BudgetItem) -> None:
        """Delete a budget line item."""
        db.delete(item)
        db.commit()

    @staticmethod
    def get_summary(db: Session, event: Event) -> BudgetSummaryResponse:
        """
        Calculate authoritative budget summary with exact Decimal precision.
        Never relies on client-side or floating-point rounding.
        """
        items = ExpenseRepository.get_by_event(db, str(event.id))
        
        total_planned = Decimal("0.00")
        total_actual = Decimal("0.00")
        cat_planned: dict[str, Decimal] = defaultdict(lambda: Decimal("0.00"))
        cat_actual: dict[str, Decimal] = defaultdict(lambda: Decimal("0.00"))
        cat_count: dict[str, int] = defaultdict(int)

        item_responses: list[BudgetItemResponse] = []
        for item in items:
            total_planned += item.planned_amount
            actual_val = item.actual_amount or Decimal("0.00")
            total_actual += actual_val

            cat_planned[item.category] += item.planned_amount
            cat_actual[item.category] += actual_val
            cat_count[item.category] += 1

            item_responses.append(
                BudgetItemResponse(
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
            )

        # Remaining budget based on total allocated minus actual costs incurred
        # (or planned if no actual costs entered yet)
        effective_spent = total_actual if total_actual > 0 else total_planned
        remaining_budget = event.budget - effective_spent

        breakdown = [
            CategorySpending(
                category=cat,
                planned_total=cat_planned[cat],
                actual_total=cat_actual[cat],
                item_count=cat_count[cat],
            )
            for cat in sorted(cat_planned.keys())
        ]

        return BudgetSummaryResponse(
            event_id=str(event.id),
            event_title=event.title,
            currency=event.currency,
            total_budget=event.budget,
            total_planned=total_planned,
            total_actual=total_actual,
            remaining_budget=remaining_budget,
            category_breakdown=breakdown,
            items=item_responses,
        )


expense_repository = ExpenseRepository()
