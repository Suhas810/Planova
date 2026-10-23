"""Repository for tasks, timeline milestones, and checklist management."""

from typing import Optional
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.task import Task
from app.schemas.task import TaskCreate, TaskUpdate


class TaskRepository:
    """Encapsulates SQL operations for the tasks table."""

    @staticmethod
    def get_by_event(db: Session, event_id: str) -> list[Task]:
        """Fetch all tasks for an event, ordered by completion status, due date, and creation."""
        try:
            parsed_id = uuid.UUID(event_id)
        except (ValueError, AttributeError):
            return []

        stmt = (
            select(Task)
            .where(Task.event_id == parsed_id)
            .order_by(Task.is_completed.asc(), Task.due_date.asc().nulls_last(), Task.created_at.asc())
        )
        return list(db.scalars(stmt).all())

    @staticmethod
    def get_by_id(db: Session, task_id: str) -> Optional[Task]:
        """Fetch a single task by UUID string."""
        try:
            parsed_id = uuid.UUID(task_id)
        except (ValueError, AttributeError):
            return None
        return db.get(Task, parsed_id)

    @staticmethod
    def create(db: Session, event_id: str, data: TaskCreate) -> Task:
        """Create and persist a new task."""
        parsed_event_id = uuid.UUID(event_id)
        task = Task(
            id=uuid.uuid4(),
            event_id=parsed_event_id,
            title=data.title,
            description=data.description,
            due_date=data.due_date,
            priority=data.priority.value,
            status="todo",
            is_completed=False,
            category=data.category,
        )
        db.add(task)
        db.commit()
        db.refresh(task)
        return task

    @staticmethod
    def update(db: Session, task: Task, data: TaskUpdate) -> Task:
        """Update fields on an existing task."""
        if data.title is not None:
            task.title = data.title
        if data.description is not None:
            task.description = data.description
        if data.due_date is not None:
            task.due_date = data.due_date
        if data.priority is not None:
            task.priority = data.priority.value
        if data.category is not None:
            task.category = data.category
        if data.status is not None:
            task.status = data.status.value
            if task.status == "completed":
                task.is_completed = True
            elif task.status in ("todo", "in_progress"):
                task.is_completed = False
        if data.is_completed is not None:
            task.is_completed = data.is_completed
            task.status = "completed" if task.is_completed else "todo"

        db.commit()
        db.refresh(task)
        return task

    @staticmethod
    def delete(db: Session, task: Task) -> None:
        """Delete a task."""
        db.delete(task)
        db.commit()

    @staticmethod
    def batch_create(db: Session, event_id: str, tasks_data: list[TaskCreate]) -> list[Task]:
        """Batch insert tasks into an event (e.g. importing checklist from an AI plan)."""
        parsed_event_id = uuid.UUID(event_id)
        created_tasks: list[Task] = []
        for data in tasks_data:
            task = Task(
                id=uuid.uuid4(),
                event_id=parsed_event_id,
                title=data.title,
                description=data.description,
                due_date=data.due_date,
                priority=data.priority.value,
                status="todo",
                is_completed=False,
                category=data.category,
            )
            db.add(task)
            created_tasks.append(task)

        db.commit()
        for t in created_tasks:
            db.refresh(t)
        return created_tasks


task_repository = TaskRepository()
