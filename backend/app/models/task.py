"""SQLAlchemy ORM model for tasks and timeline milestones."""

from datetime import datetime
from typing import TYPE_CHECKING, Optional
import uuid

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.event import Event


class Task(Base):
    """
    Actionable task or timeline item associated with an event.
    
    Supports preparation timelines, checklists, priority levels,
    and completion tracking.
    """

    __tablename__ = "tasks"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    event_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("events.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
        comment="Associated event identifier",
    )
    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
        comment="Short actionable task title",
    )
    description: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
        comment="Task details, instructions, or sub-actions",
    )
    due_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
        index=True,
        comment="Target deadline timestamp for task completion",
    )
    status: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        server_default="todo",
        default="todo",
        comment="Progress status: todo, in_progress, completed",
    )
    is_completed: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        server_default="false",
        default=False,
        comment="Quick boolean toggle for completion",
    )
    priority: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        server_default="medium",
        default="medium",
        comment="Priority classification: low, medium, high, urgent",
    )
    category: Mapped[Optional[str]] = mapped_column(
        String(100),
        nullable=True,
        comment="Task category: venue, attire, invitations, decor, etc.",
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    # Relationships
    event: Mapped["Event"] = relationship(
        "Event",
        back_populates="tasks",
    )

    def __init__(self, **kwargs):
        kwargs.setdefault("status", "todo")
        kwargs.setdefault("is_completed", False)
        kwargs.setdefault("priority", "medium")
        super().__init__(**kwargs)

    # Constraints and compound indexes

    __table_args__ = (
        CheckConstraint(
            "priority IN ('low', 'medium', 'high', 'urgent')",
            name="chk_tasks_priority_valid",
        ),
        CheckConstraint(
            "status IN ('todo', 'in_progress', 'completed')",
            name="chk_tasks_status_valid",
        ),
        Index("idx_tasks_event_status", event_id, status),
        Index("idx_tasks_event_due_date", event_id, due_date),
    )

    def __repr__(self) -> str:
        return f"<Task id={self.id} title='{self.title}' status={self.status} priority={self.priority}>"
