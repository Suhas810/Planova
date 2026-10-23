"""Tests for SQLAlchemy ORM model metadata, constraints, monetary types, and relationships."""

from datetime import date
from decimal import Decimal
import uuid

import pytest
import sqlalchemy as sa
from sqlalchemy.orm import class_mapper

from app.db.base import Base
from app.models import BudgetItem, Event, Expense, Guest, Task, Vendor


def test_all_models_registered_in_metadata():
    """Verify that all core tables are registered with SQLAlchemy Base metadata."""
    expected_tables = {"events", "budget_items", "tasks", "vendors", "guests"}
    actual_tables = set(Base.metadata.tables.keys())
    assert expected_tables.issubset(actual_tables), (
        f"Missing tables in metadata. Expected {expected_tables}, got {actual_tables}"
    )


def test_monetary_fields_are_numeric_not_float():
    """
    CRITICAL: Verify all monetary columns use exact Numeric decimal types,
    and NEVER floating-point types (Float, Real, Double).
    """
    money_columns = [
        ("events", "budget"),
        ("budget_items", "planned_amount"),
        ("budget_items", "actual_amount"),
        ("vendors", "estimated_cost"),
        ("vendors", "actual_cost"),
    ]

    for table_name, col_name in money_columns:
        table = Base.metadata.tables[table_name]
        col = table.columns[col_name]
        assert isinstance(col.type, sa.Numeric), (
            f"Column '{table_name}.{col_name}' must be Numeric, got {type(col.type)}"
        )
        assert not isinstance(col.type, sa.Float), (
            f"Column '{table_name}.{col_name}' must not be a Float"
        )
        assert col.type.scale == 2, f"Column '{table_name}.{col_name}' scale must be 2"
        assert col.type.precision == 12, f"Column '{table_name}.{col_name}' precision must be 12"


def test_foreign_key_relationships_and_cascades():
    """Verify foreign keys from child tables to events.id with ON DELETE CASCADE."""
    child_tables = ["budget_items", "tasks", "vendors", "guests"]

    for table_name in child_tables:
        table = Base.metadata.tables[table_name]
        event_id_col = table.columns.get("event_id")
        assert event_id_col is not None, f"Table '{table_name}' must have an 'event_id' column"

        fks = list(event_id_col.foreign_keys)
        assert len(fks) == 1, f"Table '{table_name}.event_id' must have exactly 1 foreign key"
        fk = fks[0]
        assert fk.target_fullname == "events.id"
        assert fk.ondelete == "CASCADE", f"FK on '{table_name}' must have ondelete='CASCADE'"


def test_check_constraints_defined():
    """Verify check constraints for non-negative amounts, positive guest count, and valid statuses."""
    events_table = Base.metadata.tables["events"]
    budget_items_table = Base.metadata.tables["budget_items"]
    tasks_table = Base.metadata.tables["tasks"]
    vendors_table = Base.metadata.tables["vendors"]
    guests_table = Base.metadata.tables["guests"]

    # Events constraints
    event_chk_names = {c.name for c in events_table.constraints if isinstance(c, sa.CheckConstraint)}
    assert "chk_events_guest_count_positive" in event_chk_names
    assert "chk_events_budget_non_negative" in event_chk_names
    assert "chk_events_status_valid" in event_chk_names
    assert "chk_events_type_valid" in event_chk_names

    # Budget items constraints
    budget_chk_names = {c.name for c in budget_items_table.constraints if isinstance(c, sa.CheckConstraint)}
    assert "chk_budget_items_planned_amount_non_negative" in budget_chk_names
    assert "chk_budget_items_actual_amount_non_negative" in budget_chk_names

    # Tasks constraints
    task_chk_names = {c.name for c in tasks_table.constraints if isinstance(c, sa.CheckConstraint)}
    assert "chk_tasks_priority_valid" in task_chk_names
    assert "chk_tasks_status_valid" in task_chk_names

    # Vendors constraints
    vendor_chk_names = {c.name for c in vendors_table.constraints if isinstance(c, sa.CheckConstraint)}
    assert "chk_vendors_estimated_cost_non_negative" in vendor_chk_names
    assert "chk_vendors_actual_cost_non_negative" in vendor_chk_names
    assert "chk_vendors_status_valid" in vendor_chk_names

    # Guests constraints
    guest_chk_names = {c.name for c in guests_table.constraints if isinstance(c, sa.CheckConstraint)}
    assert "chk_guests_rsvp_status_valid" in guest_chk_names
    assert "chk_guests_plus_ones_non_negative" in guest_chk_names


def test_expense_is_budget_item_alias():
    """Verify that Expense is exported as a canonical alias of BudgetItem."""
    assert Expense is BudgetItem


def test_orm_model_instantiation_and_properties():
    """Test model object creation and schema compatibility properties."""
    evt_id = uuid.uuid4()
    event = Event(
        id=evt_id,
        title="Gala Dinner",
        event_type="gala",
        event_date=date(2026, 12, 1),
        guest_count=150,
        budget=Decimal("15000.00"),
        description="Annual charity gala",
        status="planning",
    )

    # Check properties
    assert event.id == evt_id
    assert event.name == "Gala Dinner"
    assert event.date == date(2026, 12, 1)
    assert event.budget_total == Decimal("15000.00")
    assert event.notes == "Annual charity gala"
    assert "Gala Dinner" in repr(event)

    # Child item creation
    item = BudgetItem(
        event_id=evt_id,
        category="Venue",
        item_name="Grand Ballroom",
        planned_amount=Decimal("5000.00"),
    )
    assert item.name == "Grand Ballroom"
    assert item.planned_amount == Decimal("5000.00")

    task = Task(
        event_id=evt_id,
        title="Print seating chart",
        priority="high",
        status="todo",
    )
    assert task.title == "Print seating chart"
    assert task.is_completed is False

    vendor = Vendor(
        event_id=evt_id,
        name="Sound Pro",
        category="AV",
        estimated_cost=Decimal("1200.00"),
    )
    assert vendor.name == "Sound Pro"
    assert vendor.status == "researching"

    guest = Guest(
        event_id=evt_id,
        name="Alice Smith",
        rsvp_status="attending",
        plus_ones=1,
    )
    assert guest.name == "Alice Smith"
    assert guest.plus_ones == 1
