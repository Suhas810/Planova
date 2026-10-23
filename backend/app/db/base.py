"""Declarative base class for SQLAlchemy ORM models."""

from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """
    Base class for all Planova AI database entities.
    
    Provides central metadata registry used by Alembic migrations
    and SQLAlchemy ORM mappings.
    """
    pass
