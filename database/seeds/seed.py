"""
Planova AI — Development Database Seeder Script.

Usage:
    python database/seeds/seed.py

Requirements:
    - DATABASE_URL must be configured in environment or backend/.env
    - ENVIRONMENT must NOT be 'production'
"""

from pathlib import Path
import sys

# Ensure backend directory is in sys.path
BASE_DIR = Path(__file__).resolve().parent.parent.parent
backend_path = BASE_DIR / "backend"
if str(backend_path) not in sys.path:
    sys.path.insert(0, str(backend_path))

from sqlalchemy import text
from app.core.config import settings
from app.db.session import get_engine, is_database_configured


def run_seed() -> None:
    """Execute development_seed.sql against the configured database."""
    print("=" * 60)
    print("Planova AI — Development Database Seeder")
    print("=" * 60)

    if settings.ENVIRONMENT.lower() == "production":
        print("ERROR: Refusing to seed database because ENVIRONMENT is set to 'production'!")
        sys.exit(1)

    if not is_database_configured():
        print("ERROR: DATABASE_URL is not configured. Please set DATABASE_URL in backend/.env.")
        sys.exit(1)

    seed_file = Path(__file__).resolve().parent / "development_seed.sql"
    if not seed_file.exists():
        print(f"ERROR: Seed file not found at {seed_file}")
        sys.exit(1)

    sql_content = seed_file.read_text(encoding="utf-8")

    engine = get_engine()
    print(f"Connecting to database...")

    try:
        with engine.begin() as conn:
            conn.execute(text(sql_content))
        print("SUCCESS: Development seed data loaded successfully!")
    except Exception as exc:
        print(f"ERROR: Failed to load seed data: {exc.__class__.__name__}: {str(exc)}")
        sys.exit(1)


if __name__ == "__main__":
    run_seed()
