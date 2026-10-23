"""Alembic migration environment configuration for Planova AI."""

import os
from pathlib import Path
import sys
from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine, pool

# Ensure backend directory is in sys.path
BASE_DIR = Path(__file__).resolve().parent.parent.parent
backend_path = BASE_DIR / "backend"
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

# Import application settings and ORM models
from app.core.config import settings
from app.db.base import Base
# Importing app.models ensures all model tables are attached to Base.metadata
import app.models  # noqa: F401

config = context.config

# Interpret the config file for Python logging
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Set target metadata for 'autogenerate' support
target_metadata = Base.metadata


def get_url() -> str:
    """Retrieve normalized database URL from settings or environment."""
    url = settings.get_normalized_database_url()
    if url:
        return url
    
    # Check if configured on Alembic config object
    main_url = config.get_main_option("sqlalchemy.url")
    if main_url:
        return main_url

    # Check if passed directly via alembic -x db_url=...
    x_args = context.get_x_argument(as_dictionary=True)
    if "db_url" in x_args:
        return x_args["db_url"]
    
    # If generating offline SQL migrations, default to postgresql dialect placeholder
    if context.is_offline_mode():
        return "postgresql+psycopg://postgres:postgres@localhost:5432/planova_db"

    raise RuntimeError(
        "DATABASE_URL is not configured. Set DATABASE_URL in backend/.env "
        "or pass via -x db_url=<connection_string>."
    )



def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode (generates SQL script without DB connection)."""
    url = get_url()
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
        compare_server_default=True,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode (connects to live PostgreSQL database)."""
    # If connection was provided programmatically (e.g., from test runner)
    connectable = config.attributes.get("connection", None)

    if connectable is not None:
        context.configure(
            connection=connectable,
            target_metadata=target_metadata,
            compare_type=True,
            compare_server_default=True,
        )
        with context.begin_transaction():
            context.run_migrations()
        return

    url = get_url()
    connect_args = {}
    if url.startswith("sqlite"):
        connect_args["check_same_thread"] = False

    engine = create_engine(
        url,
        poolclass=pool.NullPool,
        connect_args=connect_args,
    )

    with engine.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
            compare_server_default=True,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
