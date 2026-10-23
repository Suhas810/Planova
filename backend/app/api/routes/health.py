from fastapi import APIRouter
from app.core.config import settings
from app.db.session import check_database_connection, is_database_configured
from app.schemas.health import HealthResponse

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("", response_model=HealthResponse, summary="Service Health Check")
def get_health() -> HealthResponse:
    """Return application health, product branding, and database connectivity."""
    db_status = "not_configured"
    if is_database_configured():
        ok, _ = check_database_connection()
        db_status = "connected" if ok else "unreachable"

    return HealthResponse(
        status="healthy",
        product=settings.PRODUCT_NAME,
        version=settings.VERSION,
        environment=settings.ENVIRONMENT,
        database=db_status,
    )

