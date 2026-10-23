"""Initial relational schema for events, budget items, tasks, vendors, and guests.

Revision ID: 001_initial_schema
Revises: None
Create Date: 2026-10-20 21:30:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # -------------------------------------------------------------------------
    # 1. Events Table
    # -------------------------------------------------------------------------
    op.create_table(
        "events",
        sa.Column("id", sa.UUID(), nullable=False, comment="Unique event identifier"),
        sa.Column("title", sa.String(length=150), nullable=False, comment="Human-readable event title or name"),
        sa.Column("event_type", sa.String(length=50), nullable=False, comment="Event category: wedding, birthday, etc."),
        sa.Column("description", sa.Text(), nullable=True, comment="Detailed description or aesthetic theme notes"),
        sa.Column("event_date", sa.Date(), nullable=False, comment="Scheduled date of the event"),
        sa.Column("timezone", sa.String(length=50), server_default="UTC", nullable=False, comment="Local timezone"),
        sa.Column("location", sa.String(length=255), nullable=True, comment="Venue name, city, or physical address"),
        sa.Column("guest_count", sa.Integer(), nullable=False, comment="Target number of attendees"),
        sa.Column("currency", sa.String(length=3), server_default="USD", nullable=False, comment="ISO 4217 currency code"),
        sa.Column("budget", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False, comment="Total allocated budget"),
        sa.Column("status", sa.String(length=50), server_default="planning", nullable=False, comment="Lifecycle status"),
        sa.Column("owner_id", sa.String(length=100), nullable=True, comment="Account identifier for ownership/RLS"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint("guest_count > 0", name="chk_events_guest_count_positive"),
        sa.CheckConstraint("budget >= 0", name="chk_events_budget_non_negative"),
        sa.CheckConstraint(
            "status IN ('planning', 'confirmed', 'completed', 'cancelled')",
            name="chk_events_status_valid",
        ),
        sa.CheckConstraint(
            "event_type IN ('wedding', 'birthday', 'anniversary', 'corporate', 'dinner_party', 'baby_shower', 'gala', 'other')",
            name="chk_events_type_valid",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_events_title", "events", ["title"], unique=False)
    op.create_index("ix_events_event_date", "events", ["event_date"], unique=False)
    op.create_index("ix_events_status", "events", ["status"], unique=False)
    op.create_index("ix_events_owner_id", "events", ["owner_id"], unique=False)
    op.create_index("idx_events_created_at_desc", "events", [sa.text("created_at DESC")], unique=False)
    op.create_index("idx_events_owner_status", "events", ["owner_id", "status"], unique=False)

    # -------------------------------------------------------------------------
    # 2. Budget Items Table (Expenses)
    # -------------------------------------------------------------------------
    op.create_table(
        "budget_items",
        sa.Column("id", sa.UUID(), nullable=False, comment="Unique budget item identifier"),
        sa.Column("event_id", sa.UUID(), nullable=False, comment="Associated event identifier"),
        sa.Column("category", sa.String(length=100), nullable=False, comment="Budget category"),
        sa.Column("item_name", sa.String(length=150), nullable=False, comment="Description or expense line name"),
        sa.Column("planned_amount", sa.Numeric(precision=12, scale=2), server_default="0.00", nullable=False, comment="Target allocation"),
        sa.Column("actual_amount", sa.Numeric(precision=12, scale=2), nullable=True, comment="Actual invoiced or paid cost"),
        sa.Column("currency", sa.String(length=3), server_default="USD", nullable=False, comment="Currency code"),
        sa.Column("notes", sa.Text(), nullable=True, comment="Payment terms or notes"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint("planned_amount >= 0", name="chk_budget_items_planned_amount_non_negative"),
        sa.CheckConstraint("actual_amount IS NULL OR actual_amount >= 0", name="chk_budget_items_actual_amount_non_negative"),
        sa.ForeignKeyConstraint(["event_id"], ["events.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_budget_items_event_id", "budget_items", ["event_id"], unique=False)
    op.create_index("ix_budget_items_category", "budget_items", ["category"], unique=False)
    op.create_index("idx_budget_items_event_category", "budget_items", ["event_id", "category"], unique=False)

    # -------------------------------------------------------------------------
    # 3. Tasks Table (Timeline & Checklist)
    # -------------------------------------------------------------------------
    op.create_table(
        "tasks",
        sa.Column("id", sa.UUID(), nullable=False, comment="Unique task identifier"),
        sa.Column("event_id", sa.UUID(), nullable=False, comment="Associated event identifier"),
        sa.Column("title", sa.String(length=200), nullable=False, comment="Short actionable task title"),
        sa.Column("description", sa.Text(), nullable=True, comment="Task details or sub-actions"),
        sa.Column("due_date", sa.DateTime(timezone=True), nullable=True, comment="Target completion deadline"),
        sa.Column("status", sa.String(length=50), server_default="todo", nullable=False, comment="Progress status"),
        sa.Column("is_completed", sa.Boolean(), server_default=sa.text("false"), nullable=False, comment="Completion boolean toggle"),
        sa.Column("priority", sa.String(length=20), server_default="medium", nullable=False, comment="Priority level"),
        sa.Column("category", sa.String(length=100), nullable=True, comment="Task category"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint("priority IN ('low', 'medium', 'high', 'urgent')", name="chk_tasks_priority_valid"),
        sa.CheckConstraint("status IN ('todo', 'in_progress', 'completed')", name="chk_tasks_status_valid"),
        sa.ForeignKeyConstraint(["event_id"], ["events.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_tasks_event_id", "tasks", ["event_id"], unique=False)
    op.create_index("ix_tasks_due_date", "tasks", ["due_date"], unique=False)
    op.create_index("idx_tasks_event_status", "tasks", ["event_id", "status"], unique=False)
    op.create_index("idx_tasks_event_due_date", "tasks", ["event_id", "due_date"], unique=False)

    # -------------------------------------------------------------------------
    # 4. Vendors Table
    # -------------------------------------------------------------------------
    op.create_table(
        "vendors",
        sa.Column("id", sa.UUID(), nullable=False, comment="Unique vendor identifier"),
        sa.Column("event_id", sa.UUID(), nullable=False, comment="Associated event identifier"),
        sa.Column("name", sa.String(length=150), nullable=False, comment="Vendor business or contact name"),
        sa.Column("category", sa.String(length=100), nullable=False, comment="Vendor category"),
        sa.Column("contact_info", sa.Text(), nullable=True, comment="Summary of contact details"),
        sa.Column("email", sa.String(length=255), nullable=True, comment="Vendor email address"),
        sa.Column("phone", sa.String(length=50), nullable=True, comment="Vendor telephone number"),
        sa.Column("website", sa.String(length=255), nullable=True, comment="Portfolio or website URL"),
        sa.Column("estimated_cost", sa.Numeric(precision=12, scale=2), nullable=True, comment="Estimated cost estimate"),
        sa.Column("actual_cost", sa.Numeric(precision=12, scale=2), nullable=True, comment="Contracted or paid amount"),
        sa.Column("status", sa.String(length=50), server_default="researching", nullable=False, comment="Booking status"),
        sa.Column("notes", sa.Text(), nullable=True, comment="Notes on proposals or packages"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint("estimated_cost IS NULL OR estimated_cost >= 0", name="chk_vendors_estimated_cost_non_negative"),
        sa.CheckConstraint("actual_cost IS NULL OR actual_cost >= 0", name="chk_vendors_actual_cost_non_negative"),
        sa.CheckConstraint(
            "status IN ('researching', 'contacted', 'booked', 'declined')",
            name="chk_vendors_status_valid",
        ),
        sa.ForeignKeyConstraint(["event_id"], ["events.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_vendors_event_id", "vendors", ["event_id"], unique=False)
    op.create_index("ix_vendors_category", "vendors", ["category"], unique=False)
    op.create_index("ix_vendors_status", "vendors", ["status"], unique=False)
    op.create_index("idx_vendors_event_category", "vendors", ["event_id", "category"], unique=False)

    # -------------------------------------------------------------------------
    # 5. Guests Table
    # -------------------------------------------------------------------------
    op.create_table(
        "guests",
        sa.Column("id", sa.UUID(), nullable=False, comment="Unique guest identifier"),
        sa.Column("event_id", sa.UUID(), nullable=False, comment="Associated event identifier"),
        sa.Column("name", sa.String(length=150), nullable=False, comment="Full guest name"),
        sa.Column("email", sa.String(length=255), nullable=True, comment="Guest email address"),
        sa.Column("rsvp_status", sa.String(length=50), server_default="pending", nullable=False, comment="RSVP status"),
        sa.Column("dietary_notes", sa.Text(), nullable=True, comment="Dietary restrictions or special meals"),
        sa.Column("plus_ones", sa.Integer(), server_default="0", nullable=False, comment="Additional companions"),
        sa.Column("notes", sa.Text(), nullable=True, comment="Seating or guest notes"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.CheckConstraint(
            "rsvp_status IN ('pending', 'attending', 'declined', 'tentative')",
            name="chk_guests_rsvp_status_valid",
        ),
        sa.CheckConstraint("plus_ones >= 0", name="chk_guests_plus_ones_non_negative"),
        sa.ForeignKeyConstraint(["event_id"], ["events.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_guests_event_id", "guests", ["event_id"], unique=False)
    op.create_index("idx_guests_event_rsvp", "guests", ["event_id", "rsvp_status"], unique=False)


def downgrade() -> None:
    # Drop tables in reverse topological order of dependencies
    op.drop_table("guests")
    op.drop_table("vendors")
    op.drop_table("tasks")
    op.drop_table("budget_items")
    op.drop_table("events")
