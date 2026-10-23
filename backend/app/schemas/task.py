"""Pydantic schemas for event tasks, timelines, and checklist milestones."""

from datetime import datetime
from enum import Enum
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator


class TaskPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class TaskStatus(str, Enum):
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


class TaskCreate(BaseModel):
    """Schema for creating a new task."""

    title: str = Field(..., min_length=2, max_length=200, description="Task title")
    description: Optional[str] = Field(default=None, max_length=2000, description="Task notes or instructions")
    due_date: Optional[datetime] = Field(default=None, description="Due date and time")
    priority: TaskPriority = Field(default=TaskPriority.MEDIUM, description="Priority level")
    category: Optional[str] = Field(default=None, max_length=100, description="Task category")

    @field_validator("title")
    @classmethod
    def validate_title_non_empty(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("Task title cannot be blank.")
        return stripped


class TaskUpdate(BaseModel):
    """Schema for modifying a task."""

    title: Optional[str] = Field(default=None, min_length=2, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    due_date: Optional[datetime] = None
    status: Optional[TaskStatus] = None
    is_completed: Optional[bool] = None
    priority: Optional[TaskPriority] = None
    category: Optional[str] = Field(default=None, max_length=100)


class TaskResponse(BaseModel):
    """Schema representing a task response."""

    model_config = ConfigDict(from_attributes=True)

    id: str
    event_id: str
    title: str
    description: Optional[str] = None
    due_date: Optional[datetime] = None
    status: TaskStatus = TaskStatus.TODO
    is_completed: bool = False
    priority: TaskPriority = TaskPriority.MEDIUM
    category: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class TaskBatchImportRequest(BaseModel):
    """Batch creation of tasks (e.g. importing checklist from an AI event plan)."""

    tasks: list[TaskCreate] = Field(..., min_length=1, description="List of tasks to import")
