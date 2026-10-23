"""API routes for AI-powered celebration and event planning."""

import logging
from fastapi import APIRouter, Depends, HTTPException, status

from app.core.config import settings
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


@router.post(
    "/plan",
    response_model=EventPlanResponse,
    status_code=status.HTTP_200_OK,
    summary="Generate AI Event Plan",
    description=(
        "Generate a structured, personalized event plan using the configured Hugging Face "
        "inference model (Qwen/Qwen2.5-7B-Instruct). Produces estimated budgets, preparation "
        "timelines, actionable task checklists, and vendor guidance."
    ),
)
async def generate_plan(
    payload: EventPlanRequest,
    current_user: User = Depends(get_current_user),
) -> EventPlanResponse:
    """
    Generate a personalized event plan using Hugging Face Inference Providers.
    
    Validates input parameters, invokes the AI provider, parses structured output,
    and returns a typed EventPlanResponse.
    """
    if not settings.is_ai_configured:
        logger.warning("AI plan generation requested but HF_TOKEN is not configured.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI planning service is not configured. Hugging Face token is missing.",
        )

    try:
        plan = await planner_service.generate_event_plan(payload)
        return plan

    except AIConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        )

    except AIProviderAuthenticationError as exc:
        logger.error("Upstream AI authentication error: %s", str(exc))
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI provider authentication failure. Please check server credentials.",
        )

    except AIRateLimitError as exc:
        logger.warning("AI provider rate limited: %s", str(exc))
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=str(exc),
        )

    except AITimeoutError as exc:
        logger.error("AI provider timed out: %s", str(exc))
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Upstream AI provider timed out while generating the event plan.",
        )

    except AIProviderUnavailableError as exc:
        logger.error("AI provider unavailable: %s", str(exc))
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        )

    except AIOutputParsingError as exc:
        logger.error("Failed to parse AI output: %s", str(exc))
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The AI model generated an invalid or incomplete response structure. Please try again.",
        )

    except AIServiceError as exc:
        logger.error("AI service error (%d): %s", exc.status_code, exc.message)
        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.message,
        )

    except Exception as exc:
        logger.exception("Unexpected error during AI plan generation: %s", str(exc))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred while generating the event plan.",
        )
