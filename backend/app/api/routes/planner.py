"""API routes for AI-powered celebration and event planning."""

import logging
from fastapi import APIRouter, Depends, HTTPException, status

from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.planner import EventPlanRequest, EventPlanResponse
from app.services.ai.base import (
    AIConfigurationError,
    AIOutputParsingError,
    AIProviderAuthenticationError,
    AIProviderUnavailableError,
    AIRateLimitError,
    AIServiceError,
    AITimeoutError,
)
from app.services.planner_service import planner_service

logger = logging.getLogger(__name__)

router = APIRouter(tags=["AI Planner"])


def _public_ai_error_message(exc: AIServiceError) -> str:
    if isinstance(exc, AIConfigurationError):
        return "Live AI planning is not configured. Configure the OpenRouter API key."
    if isinstance(exc, AIProviderAuthenticationError):
        return "OpenRouter rejected the configured API key. Verify the backend credentials."
    if isinstance(exc, AIRateLimitError):
        return "Live AI planning is rate limited or the free-model quota is exhausted. Please retry shortly."
    if isinstance(exc, AITimeoutError):
        return "Live AI planning timed out. Please retry."
    if isinstance(exc, AIOutputParsingError):
        return "The AI provider returned an invalid plan. No live plan was generated."
    if isinstance(exc, AIProviderUnavailableError):
        return "The configured free AI model is unavailable. Please retry later or use offline planning."
    return "Live AI planning failed. No live plan was generated."


@router.post(
    "/plan",
    response_model=EventPlanResponse,
    status_code=status.HTTP_200_OK,
    summary="Generate AI Event Plan",
    description=(
        "Generate a structured, personalized event plan using the configured free OpenRouter model. "
        "Provider failures are returned as errors; use the explicit sample endpoint for offline plans."
    ),
)
async def generate_plan(
    payload: EventPlanRequest,
    current_user: User = Depends(get_current_user),
) -> EventPlanResponse:
    """
    Generate a personalized live plan.
    """
    try:
        return await planner_service.generate_event_plan(payload)
    except AIServiceError as exc:
        logger.warning(
            "Live plan generation failed (%s, HTTP %d).",
            type(exc).__name__,
            exc.status_code,
        )
        raise HTTPException(
            status_code=exc.status_code,
            detail=_public_ai_error_message(exc),
        ) from exc


@router.post(
    "/plan/sample",
    response_model=EventPlanResponse,
    status_code=status.HTTP_200_OK,
    summary="Generate Sample Celebration Plan",
    description=(
        "Generate a tailored celebration plan using Planova's curated event intelligence rules. "
        "Calculates exact decimal budgets, preparation timelines, and task checklists without external AI dependencies."
    ),
)
async def generate_sample_plan(
    payload: EventPlanRequest,
    current_user: User = Depends(get_current_user),
) -> EventPlanResponse:
    """Generate a rich, deterministic celebration plan without calling external model providers."""
    return planner_service.generate_sample_plan(payload)
