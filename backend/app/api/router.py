from fastapi import APIRouter
from app.api.routes.health import router as health_router
from app.api.routes.auth import router as auth_router
from app.api.routes.events import router as events_router
from app.api.routes.expenses import router as expenses_router
from app.api.routes.tasks import router as tasks_router
from app.api.routes.vendors import router as vendors_router
from app.api.routes.guests import router as guests_router
from app.api.routes.planner import router as planner_router

api_router = APIRouter(prefix="/api/v1")

# Mount route modules
api_router.include_router(health_router)
api_router.include_router(auth_router)
api_router.include_router(events_router)
api_router.include_router(expenses_router)
api_router.include_router(tasks_router)
api_router.include_router(vendors_router)
api_router.include_router(guests_router)
api_router.include_router(planner_router, prefix="/ai")
api_router.include_router(planner_router, prefix="/planner")


