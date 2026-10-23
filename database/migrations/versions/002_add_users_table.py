"""Add users table for authentication and user accounts.

Revision ID: 002_add_users_table
Revises: 001_initial_schema
Create Date: 2026-10-23 12:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "002_add_users_table"
down_revision: Union[str, None] = "001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.UUID(), nullable=False, comment="Primary user UUID identifier"),
        sa.Column("email", sa.String(length=255), nullable=False, comment="Normalized unique email address"),
        sa.Column("hashed_password", sa.String(length=255), nullable=False, comment="Salted scrypt hash of password"),
        sa.Column("full_name", sa.String(length=150), nullable=False, comment="User display or legal name"),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False, comment="Whether active"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("email"),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")
