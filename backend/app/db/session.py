"""Central SQLAlchemy engine configuration and session lifecycle management."""

from collections.abc import Generator
from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy import Engine, create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings


class DatabaseNotConfiguredError(RuntimeError):
    """Raised when a database operation is requested but DATABASE_URL is not set."""

    def __init__(
        self,
        message: str = "DATABASE_URL is not configured. Set DATABASE_URL in your environment or .env file.",
    ) -> None:
        super().__init__(message)


_engine: Optional[Engine] = None
_SessionFactory: Optional[sessionmaker[Session]] = None


from sqlalchemy.engine import make_url

def get_engine(db_url: Optional[str] = None) -> Engine:
    """
    Retrieve or create the SQLAlchemy engine.
    
    If no URL is explicitly passed, settings.get_normalized_database_url() is used.
    Raises DatabaseNotConfiguredError if DATABASE_URL is missing.
    """
    global _engine
    url = db_url or settings.get_normalized_database_url()

    if not url:
        raise DatabaseNotConfiguredError()

    if _engine is None or (db_url is not None and make_url(_engine.url) != make_url(url)):
        # Engine options based on dialect
        connect_args = {}
        engine_kwargs = {
            "pool_pre_ping": True,  # Test connections before checkout
        }

        if url.startswith("sqlite"):
            connect_args["check_same_thread"] = False
            if ":memory:" in url:
                from sqlalchemy.pool import StaticPool
                engine_kwargs["poolclass"] = StaticPool
        else:
            # PostgreSQL connection pool settings
            connect_args["connect_timeout"] = 3
            engine_kwargs["pool_size"] = 5
            engine_kwargs["max_overflow"] = 10

        _engine = create_engine(url, connect_args=connect_args, **engine_kwargs)
        return _engine

    return _engine


def get_session_factory(db_url: Optional[str] = None) -> sessionmaker[Session]:
    """Retrieve or create the session factory bound to the engine."""
    global _SessionFactory
    engine = get_engine(db_url)
    if _SessionFactory is None or _SessionFactory.kw.get("bind") is not engine:
        _SessionFactory = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    return _SessionFactory




def reset_engine() -> None:
    """Reset cached engine and session factory (primarily used for test teardowns)."""
    global _engine, _SessionFactory
    if _engine is not None:
        _engine.dispose()
    _engine = None
    _SessionFactory = None


def is_database_configured() -> bool:
    """Check if a database URL has been configured in the environment."""
    return settings.is_database_configured


def check_database_connection() -> tuple[bool, str]:
    """
    Perform a safe health check ping against the configured database.
    
    Returns (True, 'connected') on success, or (False, error_detail).
    Does not raise exceptions.
    """
    if not is_database_configured():
        return False, "DATABASE_URL is not configured"

    try:
        engine = get_engine()
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True, "connected"
    except Exception as exc:
        return False, f"Connection failed: {exc.__class__.__name__}: {str(exc)}"


def get_db() -> Generator[Session, None, None]:
    """
    FastAPI dependency that provides an isolated SQLAlchemy session.
    
    Rolls back uncommitted transactions on exception and closes the session
    upon request completion. Raises HTTP 503 if the database is not configured.
    """
    if not is_database_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is not configured on this server.",
        )

    session_factory = get_session_factory()
    db: Session = session_factory()
    try:
        yield db
    except Exception:
        try:
            db.rollback()
        except Exception:
            pass
        raise
    finally:
        try:
            db.close()
        except Exception:
            pass
