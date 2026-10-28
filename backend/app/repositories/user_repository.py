"""Repository for user persistence and credential validation."""

import logging
from typing import Optional
import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import get_password_hash, verify_password
from app.models.user import User
from app.schemas.user import UserCreate

logger = logging.getLogger(__name__)


class UserRepository:
    """Encapsulates SQL operations for the users table."""

    @staticmethod
    def get_by_id(db: Session, user_id: str | uuid.UUID) -> Optional[User]:
        """Fetch a single user by primary UUID or return None."""
        try:
            if isinstance(user_id, str):
                parsed = uuid.UUID(user_id)
            else:
                parsed = user_id
        except (ValueError, AttributeError):
            return None
        return db.get(User, parsed)

    @staticmethod
    def get_by_email(db: Session, email: str) -> Optional[User]:
        """Fetch a single user by case-insensitive normalized email address."""
        normalized = email.strip().lower()
        stmt = select(User).where(func.lower(User.email) == normalized)
        return db.scalars(stmt).first()

    @staticmethod
    def create(db: Session, user_data: UserCreate) -> User:
        """Hash credentials with scrypt and persist a new User account."""
        hashed = get_password_hash(user_data.password)
        normalized_email = user_data.email.strip().lower()
        new_user = User(
            id=uuid.uuid4(),
            email=normalized_email,
            hashed_password=hashed,
            full_name=user_data.full_name.strip(),
            is_active=True,
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        logger.info("Persisted new user id=%s email='%s'", new_user.id, new_user.email)
        return new_user

    @staticmethod
    def authenticate(db: Session, email: str, password: str) -> Optional[User]:
        """
        Validate email credentials against stored cryptographic hash.
        Returns the User if valid and active, else None.
        """
        user = UserRepository.get_by_email(db, email)
        if not user:
            return None
        if not user.is_active:
            return None
        if not verify_password(password, user.hashed_password):
            return None
        return user

    @staticmethod
    def update_profile(
        db: Session,
        user: User,
        full_name: Optional[str] = None,
        email: Optional[str] = None,
    ) -> User:
        """Update user profile attributes and commit changes."""
        if full_name is not None and full_name.strip():
            user.full_name = full_name.strip()
        if email is not None and email.strip():
            user.email = email.strip().lower()
        db.add(user)
        db.commit()
        db.refresh(user)
        logger.info("Updated profile for user id=%s", user.id)
        return user

    @staticmethod
    def change_password(db: Session, user: User, new_password: str) -> User:
        """Hash and persist new password for the given user."""
        user.hashed_password = get_password_hash(new_password)
        db.add(user)
        db.commit()
        db.refresh(user)
        logger.info("Password changed for user id=%s", user.id)
        return user


user_repository = UserRepository()
