"""Comprehensive automated tests for AI event planning service, schemas, and API endpoints."""

from datetime import date
from decimal import Decimal
import json
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient
import httpx
import pytest

from app.core.config import settings
from app.main import app
from app.schemas.event import EventType
from app.schemas.planner import EventPlanRequest, EventPlanResponse
from app.services.ai.base import (
    AIConfigurationError,
    AIOutputParsingError,
    AIProviderAuthenticationError,
    AIProviderUnavailableError,
    AIRateLimitError,
    AITimeoutError,
)
from app.services.ai.huggingface_provider import HuggingFaceProvider
from app.services.ai.output_parser import extract_json_block, parse_model_plan_output
from app.services.ai.prompts import (
    build_planner_messages,
    build_system_prompt,
    build_user_prompt,
)
from app.services.planner_service import PlannerService, planner_service


client = TestClient(app)

SAMPLE_MODEL_JSON = json.dumps({
    "event_summary": "An enchanting autumnal vineyard wedding celebration.",
    "recommended_theme": "Rustic Vineyard & Golden Amber",
    "total_estimated_budget": 18000.00,
    "currency": "USD",
    "budget_breakdown": [
        {
            "category": "Venue",
            "item_name": "Pavilion & Vineyard Lawn Rental",
            "estimated_amount": 6500.00,
            "percentage_of_budget": 36.1,
            "notes": "Covers 8 hours of access",
        },
        {
            "category": "Catering",
            "item_name": "3-Course Plated Dinner & Local Wine",
            "estimated_amount": 5500.00,
            "percentage_of_budget": 30.6,
            "notes": "Estimated at $45/head",
        },
    ],
    "preparation_timeline": [
        {
            "phase_name": "6-9 Months Out",
            "timeframe": "March - May 2026",
            "milestones": ["Confirm venue deposit", "Hire photographer"],
        }
    ],
    "task_checklist": [
        {
            "title": "Select tasting menu with caterer",
            "priority": "high",
            "category": "Catering",
            "deadline_hint": "4 months prior",
        }
    ],
    "venue_suggestions": [
        {
            "name": "Willow Creek Vineyards",
            "venue_type": "Winery",
            "suitability_notes": "Scenic outdoor pavilion suited for 120 guests",
            "estimated_cost_tier": "$$$",
        }
    ],
    "vendor_recommendations": [
        {
            "category": "Photography",
            "service_description": "Full-day documentary style coverage",
            "estimated_cost": 2500.00,
            "selection_tips": "Review golden hour natural lighting work",
        }
    ],
    "food_and_decoration_ideas": [
        "Artisan cheese grazing table with seasonal figs",
        "Eucalyptus garlands with warm taper candles",
    ],
    "guest_experience_ideas": [
        "Welcome sparkling cider on arrival",
        "Acoustic guitar duo for twilight ceremony",
    ],
    "assumptions": [
        "Estimates reflect Saturday peak season rates",
        "Staffing fees included in catering allocation",
    ],
})


# -----------------------------------------------------------------------------
# 1. Request Schema Validation Tests
# -----------------------------------------------------------------------------

def test_request_schema_valid():
    """Verify that a well-formed request validates properly."""
    req = EventPlanRequest(
        event_name="Autumn Vineyard Wedding",
        event_type=EventType.WEDDING,
        event_date=date(2026, 11, 14),
        location="Napa Valley, CA",
        guest_count=120,
        budget=Decimal("18000.00"),
        currency="usd",
    )
    assert req.event_name == "Autumn Vineyard Wedding"
    assert req.guest_count == 120
    assert req.currency == "USD"  # Auto-uppercased
    assert req.budget == Decimal("18000.00")


def test_request_schema_rejects_negative_budget():
    """Verify that negative budget raises validation error."""
    with pytest.raises(ValueError):
        EventPlanRequest(
            event_name="Birthday Party",
            event_type=EventType.BIRTHDAY,
            event_date=date(2026, 10, 1),
            guest_count=20,
            budget=Decimal("-50.00"),
        )


def test_request_schema_rejects_zero_guest_count():
    """Verify that zero or negative guest count raises validation error."""
    with pytest.raises(ValueError):
        EventPlanRequest(
            event_name="Dinner Party",
            event_type=EventType.DINNER_PARTY,
            event_date=date(2026, 10, 1),
            guest_count=0,
            budget=Decimal("1000.00"),
        )


def test_request_schema_rejects_blank_name():
    """Verify that whitespace-only event title raises validation error."""
    with pytest.raises(ValueError):
        EventPlanRequest(
            event_name="   ",
            event_type=EventType.OTHER,
            event_date=date(2026, 10, 1),
            guest_count=10,
            budget=Decimal("500.00"),
        )


# -----------------------------------------------------------------------------
# 2. Prompt Builder Tests
# -----------------------------------------------------------------------------

def test_prompt_builder():
    """Verify system and user prompts are structured safely."""
    req = EventPlanRequest(
        event_name="Annual Tech Summit",
        event_type=EventType.CORPORATE,
        event_date=date(2026, 12, 5),
        location="Boston, MA",
        guest_count=200,
        budget=Decimal("15000.00"),
    )

    sys_prompt = build_system_prompt()
    assert "Planova AI" in sys_prompt
    assert "budget_breakdown" in sys_prompt

    user_prompt = build_user_prompt(req)
    assert "Annual Tech Summit" in user_prompt
    assert "Boston, MA" in user_prompt
    assert "15000.0" in user_prompt

    messages = build_planner_messages(req)
    assert len(messages) == 2
    assert messages[0]["role"] == "system"
    assert messages[1]["role"] == "user"


# -----------------------------------------------------------------------------
# 3. Output Parser & Validation Tests
# -----------------------------------------------------------------------------

def test_output_parser_clean_json():
    """Verify parsing clean JSON string into EventPlanResponse."""
    req = EventPlanRequest(
        event_name="Elena Wedding",
        event_type=EventType.WEDDING,
        event_date=date(2026, 11, 14),
        guest_count=120,
        budget=Decimal("18000.00"),
    )

    response = parse_model_plan_output(SAMPLE_MODEL_JSON, req, "Qwen/Qwen2.5-7B-Instruct")
    assert isinstance(response, EventPlanResponse)
    assert response.total_estimated_budget == Decimal("18000.00")
    assert len(response.budget_breakdown) == 2
    assert response.budget_breakdown[0].category == "Venue"
    assert response.model_used == "Qwen/Qwen2.5-7B-Instruct"
    assert "disclaimer" in response.model_dump()


def test_output_parser_extracts_from_markdown_code_fence():
    """Verify parser extracts JSON wrapped in ```json ... ``` markdown fences."""
    req = EventPlanRequest(
        event_name="Dinner",
        event_type=EventType.DINNER_PARTY,
        event_date=date(2026, 11, 14),
        guest_count=10,
        budget=Decimal("1000.00"),
    )
    wrapped = f"Here is the event plan:\n```json\n{SAMPLE_MODEL_JSON}\n```\nEnjoy planning!"
    response = parse_model_plan_output(wrapped, req, "test-model")
    assert response.total_estimated_budget == Decimal("18000.00")


def test_output_parser_malformed_json_raises():
    """Verify parser raises AIOutputParsingError when model outputs invalid JSON."""
    req = EventPlanRequest(
        event_name="Dinner",
        event_type=EventType.DINNER_PARTY,
        event_date=date(2026, 11, 14),
        guest_count=10,
        budget=Decimal("1000.00"),
    )
    with pytest.raises(AIOutputParsingError):
        parse_model_plan_output("Sorry, I cannot plan this event.", req, "test-model")


def test_output_parser_empty_output_raises():
    """Verify parser raises AIOutputParsingError when model output is empty."""
    req = EventPlanRequest(
        event_name="Dinner",
        event_type=EventType.DINNER_PARTY,
        event_date=date(2026, 11, 14),
        guest_count=10,
        budget=Decimal("1000.00"),
    )
    with pytest.raises(AIOutputParsingError):
        parse_model_plan_output("", req, "test-model")


# -----------------------------------------------------------------------------
# 4. HuggingFaceProvider Unit Tests (Mocked HTTPX)
# -----------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_provider_missing_token_raises_configuration_error():
    """Verify that invoking provider without token raises AIConfigurationError."""
    provider = HuggingFaceProvider(token="")
    with pytest.raises(AIConfigurationError):
        await provider.generate_plan([{"role": "user", "content": "hi"}])


@pytest.mark.asyncio
async def test_provider_401_raises_authentication_error():
    """Verify provider raises AIProviderAuthenticationError on HTTP 401."""
    mock_resp = httpx.Response(401, json={"error": "Invalid token"})
    mock_client = AsyncMock(spec=httpx.AsyncClient)
    mock_client.post.return_value = mock_resp

    provider = HuggingFaceProvider(token="bad_token")
    with pytest.raises(AIProviderAuthenticationError):
        await provider.generate_plan([{"role": "user", "content": "hi"}], client=mock_client)


@pytest.mark.asyncio
async def test_provider_429_raises_rate_limit_error():
    """Verify provider raises AIRateLimitError on HTTP 429."""
    mock_resp = httpx.Response(429, json={"error": "Rate limit exceeded"})
    mock_client = AsyncMock(spec=httpx.AsyncClient)
    mock_client.post.return_value = mock_resp

    provider = HuggingFaceProvider(token="valid_token")
    with pytest.raises(AIRateLimitError):
        await provider.generate_plan([{"role": "user", "content": "hi"}], client=mock_client)


@pytest.mark.asyncio
async def test_provider_timeout_raises_timeout_error():
    """Verify provider raises AITimeoutError on httpx.TimeoutException."""
    mock_client = AsyncMock(spec=httpx.AsyncClient)
    mock_client.post.side_effect = httpx.ReadTimeout("Timeout reading response")

    provider = HuggingFaceProvider(token="valid_token")
    with pytest.raises(AITimeoutError):
        await provider.generate_plan([{"role": "user", "content": "hi"}], client=mock_client)


@pytest.mark.asyncio
async def test_provider_503_raises_unavailable_error():
    """Verify provider raises AIProviderUnavailableError on HTTP 503."""
    mock_resp = httpx.Response(503, json={"error": "Model is overloaded"})
    mock_client = AsyncMock(spec=httpx.AsyncClient)
    mock_client.post.return_value = mock_resp

    provider = HuggingFaceProvider(token="valid_token")
    with pytest.raises(AIProviderUnavailableError):
        await provider.generate_plan([{"role": "user", "content": "hi"}], client=mock_client)


@pytest.mark.asyncio
async def test_provider_success():
    """Verify provider successfully returns completion content on HTTP 200."""
    response_data = {
        "choices": [
            {
                "message": {
                    "role": "assistant",
                    "content": SAMPLE_MODEL_JSON,
                }
            }
        ]
    }
    mock_resp = httpx.Response(200, json=response_data)
    mock_client = AsyncMock(spec=httpx.AsyncClient)
    mock_client.post.return_value = mock_resp

    provider = HuggingFaceProvider(token="valid_token")
    content = await provider.generate_plan([{"role": "user", "content": "hi"}], client=mock_client)
    assert content == SAMPLE_MODEL_JSON


# -----------------------------------------------------------------------------
# 5. API Endpoint Tests: POST /api/v1/ai/plan
# -----------------------------------------------------------------------------

def test_api_plan_endpoint_missing_token_returns_503():
    """Verify endpoint returns HTTP 503 when HF_TOKEN is unset."""
    with patch("app.api.routes.planner.settings.HF_TOKEN", ""):
        payload = {
            "event_name": "Summer Gala",
            "event_type": "gala",
            "event_date": "2026-11-14",
            "guest_count": 100,
            "budget": "20000.00",
        }
        response = client.post("/api/v1/ai/plan", json=payload)
        assert response.status_code == 503
        data = response.json()
        assert "not configured" in data["detail"].lower()


def test_api_plan_endpoint_invalid_payload_returns_422():
    """Verify endpoint returns HTTP 422 for invalid request data (negative budget)."""
    payload = {
        "event_name": "Summer Gala",
        "event_type": "gala",
        "event_date": "2026-11-14",
        "guest_count": 100,
        "budget": "-500.00",
    }
    response = client.post("/api/v1/ai/plan", json=payload)
    assert response.status_code == 422


def test_api_plan_endpoint_success_with_mock():
    """Verify full end-to-end endpoint execution returns HTTP 200 with structured plan."""
    payload = {
        "event_name": "Elena & Marcus Autumn Wedding",
        "event_type": "wedding",
        "event_date": "2026-11-14",
        "location": "Napa Valley, CA",
        "guest_count": 120,
        "budget": "18000.00",
        "theme_preferences": "Rustic elegance with golden accents",
    }

    with patch("app.api.routes.planner.settings.HF_TOKEN", "mock_valid_hf_token"):
        with patch.object(
            planner_service.provider,
            "generate_plan",
            new_callable=AsyncMock,
            return_value=SAMPLE_MODEL_JSON,
        ):
            response = client.post("/api/v1/ai/plan", json=payload)
            assert response.status_code == 200
            data = response.json()

            assert data["recommended_theme"] == "Rustic Vineyard & Golden Amber"
            assert float(data["total_estimated_budget"]) == 18000.00
            assert len(data["budget_breakdown"]) == 2
            assert data["budget_breakdown"][0]["category"] == "Venue"
            assert len(data["venue_suggestions"]) == 1
            assert len(data["vendor_recommendations"]) == 1
            assert len(data["preparation_timeline"]) == 1
            assert len(data["task_checklist"]) == 1
            assert "disclaimer" in data


def test_api_plan_endpoint_rate_limit_returns_429():
    """Verify endpoint propagates HTTP 429 when provider rate limits."""
    payload = {
        "event_name": "Elena Wedding",
        "event_type": "wedding",
        "event_date": "2026-11-14",
        "guest_count": 120,
        "budget": "18000.00",
    }

    with patch("app.api.routes.planner.settings.HF_TOKEN", "mock_token"):
        with patch.object(
            planner_service.provider,
            "generate_plan",
            new_callable=AsyncMock,
            side_effect=AIRateLimitError("Rate limit exceeded"),
        ):
            response = client.post("/api/v1/ai/plan", json=payload)
            assert response.status_code == 429
            assert "rate limit" in response.json()["detail"].lower()


def test_api_plan_endpoint_timeout_returns_504():
    """Verify endpoint propagates HTTP 504 when upstream provider times out."""
    payload = {
        "event_name": "Elena Wedding",
        "event_type": "wedding",
        "event_date": "2026-11-14",
        "guest_count": 120,
        "budget": "18000.00",
    }

    with patch("app.api.routes.planner.settings.HF_TOKEN", "mock_token"):
        with patch.object(
            planner_service.provider,
            "generate_plan",
            new_callable=AsyncMock,
            side_effect=AITimeoutError("Provider timed out"),
        ):
            response = client.post("/api/v1/ai/plan", json=payload)
            assert response.status_code == 504
            assert "timed out" in response.json()["detail"].lower()


def test_api_plan_endpoint_malformed_output_returns_502():
    """Verify endpoint returns HTTP 502 when model outputs invalid JSON."""
    payload = {
        "event_name": "Elena Wedding",
        "event_type": "wedding",
        "event_date": "2026-11-14",
        "guest_count": 120,
        "budget": "18000.00",
    }

    with patch("app.api.routes.planner.settings.HF_TOKEN", "mock_token"):
        with patch.object(
            planner_service.provider,
            "generate_plan",
            new_callable=AsyncMock,
            return_value="Plain text without any json",
        ):
            response = client.post("/api/v1/ai/plan", json=payload)
            assert response.status_code == 502
            assert "invalid or incomplete" in response.json()["detail"].lower()
