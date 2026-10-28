"""Comprehensive automated tests for AI event planning service, schemas, and API endpoints."""

from datetime import date
from decimal import Decimal
import json
import logging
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
from app.services.ai.openrouter_provider import OpenRouterProvider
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
            "estimated_amount": 11500.00,
            "percentage_of_budget": 63.9,
            "notes": "Dinner service, beverages, and staffing",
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
            budget=Decimal("18000.00"),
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


def test_request_schema_theme_preferences_limit():
    """Verify theme_preferences adheres strictly to 500 characters max limit."""
    # Exactly 500 characters succeeds
    req = EventPlanRequest(
        event_name="Anniversary Gala",
        event_type=EventType.ANNIVERSARY,
        event_date=date(2026, 10, 1),
        guest_count=50,
        budget=Decimal("5000.00"),
        theme_preferences="A" * 500,
    )
    assert len(req.theme_preferences) == 500

    # 501 characters fails with ValueError
    with pytest.raises(ValueError):
        EventPlanRequest(
            event_name="Anniversary Gala",
            event_type=EventType.ANNIVERSARY,
            event_date=date(2026, 10, 1),
            guest_count=50,
            budget=Decimal("5000.00"),
            theme_preferences="A" * 501,
        )


def test_request_schema_special_requirements_limit():
    """Verify special_requirements adheres to 1000 characters max limit."""
    # Exactly 1000 characters succeeds
    req = EventPlanRequest(
        event_name="Anniversary Gala",
        event_type=EventType.ANNIVERSARY,
        event_date=date(2026, 10, 1),
        guest_count=50,
        budget=Decimal("5000.00"),
        special_requirements="B" * 1000,
    )
    assert len(req.special_requirements) == 1000
    assert req.additional_requirements == "B" * 1000

    # 1001 characters fails with ValueError
    with pytest.raises(ValueError):
        EventPlanRequest(
            event_name="Anniversary Gala",
            event_type=EventType.ANNIVERSARY,
            event_date=date(2026, 10, 1),
            guest_count=50,
            budget=Decimal("5000.00"),
            special_requirements="B" * 1001,
        )


def test_request_schema_prompt_limit():
    """Verify prompt adheres to 2000 characters max limit."""
    # Exactly 2000 characters succeeds
    req = EventPlanRequest(
        event_name="Anniversary Gala",
        event_type=EventType.ANNIVERSARY,
        event_date=date(2026, 10, 1),
        guest_count=50,
        budget=Decimal("5000.00"),
        prompt="C" * 2000,
    )
    assert len(req.prompt) == 2000

    # 2001 characters fails with ValueError
    with pytest.raises(ValueError):
        EventPlanRequest(
            event_name="Anniversary Gala",
            event_type=EventType.ANNIVERSARY,
            event_date=date(2026, 10, 1),
            guest_count=50,
            budget=Decimal("5000.00"),
            prompt="C" * 2001,
        )


def test_request_schema_field_mapping_separation():
    """Verify that a long prompt (e.g. 800 chars) is retained in prompt and never misassigned to theme_preferences."""
    long_prompt = "Plan a luxury lakeside celebration with gourmet dinner and fireworks. " * 12  # ~850 chars
    req = EventPlanRequest(
        event_name="Lakeside Milestone",
        event_type=EventType.BIRTHDAY,
        event_date=date(2026, 10, 1),
        guest_count=80,
        budget=Decimal("12000.00"),
        theme_preferences="Golden Sunset Rustic",
        special_requirements="Wheelchair access and peanut-free catering",
        prompt=long_prompt,
    )
    assert req.theme_preferences == "Golden Sunset Rustic"
    assert req.special_requirements == "Wheelchair access and peanut-free catering"
    assert req.prompt == long_prompt
    assert len(req.prompt) > 500  # Valid in prompt, would have failed if mapped to theme_preferences!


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

    response = parse_model_plan_output(SAMPLE_MODEL_JSON, req, "google/gemma-4-31b-it:free")
    assert isinstance(response, EventPlanResponse)
    assert response.total_estimated_budget == Decimal("18000.00")
    assert len(response.budget_breakdown) == 2
    assert response.budget_breakdown[0].category == "Venue"
    assert response.model_used == "google/gemma-4-31b-it:free"
    assert "disclaimer" in response.model_dump()


def test_output_parser_extracts_from_markdown_code_fence():
    """Verify parser extracts JSON wrapped in ```json ... ``` markdown fences."""
    req = EventPlanRequest(
        event_name="Dinner",
        event_type=EventType.DINNER_PARTY,
        event_date=date(2026, 11, 14),
        guest_count=10,
        budget=Decimal("18000.00"),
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


def test_output_parser_rejects_invalid_budget_and_task_constraints():
    """Budget allocations must balance and task metadata must satisfy the response schema."""
    req = EventPlanRequest(
        event_name="Elena Wedding",
        event_type=EventType.WEDDING,
        guest_count=120,
        budget=Decimal("18000.00"),
    )
    invalid_budget = json.loads(SAMPLE_MODEL_JSON)
    invalid_budget["budget_breakdown"][0]["estimated_amount"] = 1
    with pytest.raises(AIOutputParsingError, match="allocations do not match"):
        parse_model_plan_output(json.dumps(invalid_budget), req, "test-model")

    invalid_priority = json.loads(SAMPLE_MODEL_JSON)
    invalid_priority["task_checklist"][0]["priority"] = "critical"
    with pytest.raises(AIOutputParsingError, match="schema validation"):
        parse_model_plan_output(json.dumps(invalid_priority), req, "test-model")

    invalid_deadline = json.loads(SAMPLE_MODEL_JSON)
    invalid_deadline["task_checklist"][0]["deadline_hint"] = ""
    with pytest.raises(AIOutputParsingError, match="schema validation"):
        parse_model_plan_output(json.dumps(invalid_deadline), req, "test-model")


# -----------------------------------------------------------------------------
# 4. OpenRouterProvider Unit Tests (Mocked HTTPX)
# -----------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_provider_missing_key_raises_configuration_error():
    """Verify that invoking provider without a key raises AIConfigurationError."""
    provider = OpenRouterProvider(api_key="")
    with pytest.raises(AIConfigurationError):
        await provider.generate_plan([{"role": "user", "content": "hi"}])


@pytest.mark.asyncio
async def test_provider_success_uses_openrouter_chat_completions():
    """Verify URL, authorization, free model, JSON mode, and completion parsing."""
    requests = []

    async def handler(request):
        requests.append(request)
        if request.url.path.endswith("/models"):
            return httpx.Response(200, json={"data": [{
                "id": "google/gemma-4-31b-it:free",
                "pricing": {"prompt": "0", "completion": "0"},
            }]})
        return httpx.Response(200, json={"choices": [{"message": {"content": SAMPLE_MODEL_JSON}}]})

    provider = OpenRouterProvider(api_key="test-openrouter-key")
    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as mock_client:
        content = await provider.generate_plan(
            [{"role": "user", "content": "Plan a distinct birthday dinner"}],
            client=mock_client,
        )

    assert content == SAMPLE_MODEL_JSON
    assert [request.url.path.rsplit("/", 1)[-1] for request in requests] == ["models", "completions"]
    assert requests[1].url.path == "/api/v1/chat/completions"
    assert requests[1].headers["authorization"] == "Bearer test-openrouter-key"
    payload = json.loads(requests[1].content)
    assert payload["model"] == "google/gemma-4-31b-it:free"
    assert payload["response_format"] == {"type": "json_object"}
    assert payload["messages"][0]["content"] == "Plan a distinct birthday dinner"


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("status_code", "error_type"),
    [
        (401, AIProviderAuthenticationError),
        (403, AIProviderAuthenticationError),
        (429, AIRateLimitError),
        (402, AIProviderUnavailableError),
        (404, AIProviderUnavailableError),
        (503, AIProviderUnavailableError),
    ],
)
async def test_provider_maps_openrouter_errors_without_exposing_provider_body(status_code, error_type, caplog):
    """Provider status errors are typed and raw upstream bodies are never exposed or logged."""
    private_body = "provider-private-error-detail"

    async def handler(request):
        if request.url.path.endswith("/models"):
            return httpx.Response(200, json={"data": [{
                "id": "google/gemma-4-31b-it:free",
                "pricing": {"prompt": "0", "completion": "0"},
            }]})
        return httpx.Response(status_code, json={"error": private_body})

    provider = OpenRouterProvider(api_key="test-openrouter-key")
    with caplog.at_level(logging.DEBUG):
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as mock_client:
            with pytest.raises(error_type) as exc_info:
                await provider.generate_plan([{"role": "user", "content": "hi"}], client=mock_client)

    assert private_body not in str(exc_info.value)
    assert "test-openrouter-key" not in caplog.text
    assert private_body not in caplog.text


@pytest.mark.asyncio
async def test_provider_rejects_model_missing_from_current_free_catalog():
    """An unavailable configured model is rejected before any completion request."""
    requests = []

    async def handler(request):
        requests.append(request)
        return httpx.Response(200, json={"data": [{
            "id": "google/gemma-4-26b-a4b-it:free",
            "pricing": {"prompt": "0", "completion": "0"},
        }]})

    provider = OpenRouterProvider(api_key="test-openrouter-key")
    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as mock_client:
        with pytest.raises(AIProviderUnavailableError):
            await provider.generate_plan([{"role": "user", "content": "hi"}], client=mock_client)

    assert len(requests) == 1
    assert requests[0].url.path.endswith("/models")


@pytest.mark.asyncio
async def test_provider_never_uses_a_paid_or_unverified_model():
    """Paid model IDs and non-zero catalog prices are rejected before completion."""
    paid_model = OpenRouterProvider(
        api_key="test-openrouter-key",
        model_id="google/gemma-4-31b-it",
    )
    async with httpx.AsyncClient(transport=httpx.MockTransport(lambda request: None)) as mock_client:
        with pytest.raises(AIConfigurationError):
            await paid_model.generate_plan([{"role": "user", "content": "hi"}], client=mock_client)

    requests = []

    async def paid_catalog(request):
        requests.append(request)
        return httpx.Response(200, json={"data": [{
            "id": "google/gemma-4-31b-it:free",
            "pricing": {"prompt": "0.01", "completion": "0"},
        }]})

    provider = OpenRouterProvider(api_key="test-openrouter-key")
    async with httpx.AsyncClient(transport=httpx.MockTransport(paid_catalog)) as mock_client:
        with pytest.raises(AIConfigurationError):
            await provider.generate_plan([{"role": "user", "content": "hi"}], client=mock_client)

    assert len(requests) == 1
    assert requests[0].url.path.endswith("/models")


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("network_error", "error_type"),
    [
        (httpx.ConnectError("connection refused"), AIProviderUnavailableError),
        (httpx.ReadTimeout("request timed out"), AITimeoutError),
    ],
)
async def test_provider_maps_network_errors(network_error, error_type):
    """Connection errors and timeouts are surfaced as controlled service errors."""

    async def handler(request):
        raise network_error

    provider = OpenRouterProvider(api_key="test-openrouter-key")
    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as mock_client:
        with pytest.raises(error_type):
            await provider.generate_plan([{"role": "user", "content": "hi"}], client=mock_client)


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "completion",
    [
        {"choices": []},
        {"choices": [{"message": {"content": ""}}]},
    ],
)
async def test_provider_rejects_empty_or_malformed_completion(completion):
    """Empty and malformed completion envelopes do not become successful plans."""

    async def handler(request):
        if request.url.path.endswith("/models"):
            return httpx.Response(200, json={"data": [{
                "id": "google/gemma-4-31b-it:free",
                "pricing": {"prompt": "0", "completion": "0"},
            }]})
        return httpx.Response(200, json=completion)

    provider = OpenRouterProvider(api_key="test-openrouter-key")
    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as mock_client:
        with pytest.raises(AIOutputParsingError):
            await provider.generate_plan([{"role": "user", "content": "hi"}], client=mock_client)


# -----------------------------------------------------------------------------
# 5. API Endpoint Tests: POST /api/v1/ai/plan
# -----------------------------------------------------------------------------

def test_api_plan_endpoint_missing_key_returns_503():
    """Verify endpoint returns HTTP 503 when OPENROUTER_API_KEY is unset."""
    with patch.object(planner_service.provider, "api_key", ""):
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
        assert "is_sample" not in data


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

    with patch.object(planner_service.provider, "api_key", "mock_openrouter_key"):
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
            alias_response = client.post("/api/v1/planner/plan", json=payload)
            assert alias_response.status_code == 200
            assert alias_response.json()["event_name"] == payload["event_name"]


def test_api_plan_endpoint_rate_limit_returns_429():
    """Verify endpoint propagates HTTP 429 when provider rate limits."""
    payload = {
        "event_name": "Elena Wedding",
        "event_type": "wedding",
        "event_date": "2026-11-14",
        "guest_count": 120,
        "budget": "18000.00",
    }

    with patch.object(planner_service.provider, "api_key", "mock_openrouter_key"):
        with patch.object(
            planner_service.provider,
            "generate_plan",
            new_callable=AsyncMock,
            side_effect=AIRateLimitError("Rate limit exceeded"),
        ):
            response = client.post("/api/v1/ai/plan", json=payload)
            assert response.status_code == 429
            assert "rate limit" in response.json()["detail"].lower()


def test_api_plan_endpoint_does_not_expose_key_or_fake_success(caplog):
    """Provider failures return an honest error without exposing credentials or sample plans."""
    secret = "test-only-openrouter-secret"
    payload = {
        "event_name": "Elena Wedding",
        "event_type": "wedding",
        "guest_count": 120,
        "budget": "18000.00",
    }

    with patch.object(planner_service.provider, "api_key", secret):
        with patch.object(
            planner_service.provider,
            "generate_plan",
            new_callable=AsyncMock,
            side_effect=AIProviderAuthenticationError(),
        ):
            response = client.post("/api/v1/ai/plan", json=payload)

    assert response.status_code == 503
    assert secret not in response.text
    assert secret not in caplog.text
    assert "is_sample" not in response.json()


def test_api_plan_endpoint_timeout_returns_504():
    """Verify endpoint propagates HTTP 504 when upstream provider times out."""
    payload = {
        "event_name": "Elena Wedding",
        "event_type": "wedding",
        "event_date": "2026-11-14",
        "guest_count": 120,
        "budget": "18000.00",
    }

    with patch.object(planner_service.provider, "api_key", "mock_openrouter_key"):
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

    with patch.object(planner_service.provider, "api_key", "mock_openrouter_key"):
        with patch.object(
            planner_service.provider,
            "generate_plan",
            new_callable=AsyncMock,
            return_value="Plain text without any json",
        ):
            response = client.post("/api/v1/ai/plan", json=payload)
            assert response.status_code == 502
            assert "invalid plan" in response.json()["detail"].lower()


def test_api_plan_endpoint_theme_preferences_over_limit_returns_422():
    """Verify endpoint returns HTTP 422 with theme_preferences in location when exceeding 500 chars."""
    payload = {
        "event_name": "Elena Wedding",
        "event_type": "wedding",
        "event_date": "2026-11-14",
        "guest_count": 120,
        "budget": "18000.00",
        "theme_preferences": "X" * 501,
    }
    response = client.post("/api/v1/ai/plan/sample", json=payload)
    assert response.status_code == 422
    errors = response.json().get("detail", [])
    fields = [err.get("loc", [])[-1] for err in errors]
    assert "theme_preferences" in fields


def test_api_plan_endpoint_distinct_fields_success():
    """Verify endpoint successfully accepts separated prompt, theme_preferences, and special_requirements."""
    long_prompt = "Plan a comprehensive autumn vineyard celebration. " * 15  # ~765 chars
    payload = {
        "event_name": "Marcus & Elena Wedding",
        "event_type": "wedding",
        "event_date": "2026-11-14",
        "guest_count": 120,
        "budget": "18000.00",
        "currency": "USD",
        "theme_preferences": "Rustic Vineyard & Golden Amber",
        "special_requirements": "Gluten-free catering and ramp accessibility",
        "prompt": long_prompt,
    }
    response = client.post("/api/v1/ai/plan/sample", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["recommended_theme"] == "Rustic Vineyard & Golden Amber"
    assert any("Special requirements accommodated" in a for a in data["assumptions"])


# -----------------------------------------------------------------------------
# 6. Regression Tests: Requests A, B, and C (Garden Birthday, Corporate, Wedding)
# -----------------------------------------------------------------------------

def test_regression_request_a_garden_birthday():
    """
    Request A: Garden birthday, 60 guests, INR 80,000.
    Verify inputs reach service, calculations are accurate in INR, and content is birthday-specific.
    """
    payload = {
        "event_name": "Maya's 30th Garden Celebration",
        "event_type": "birthday",
        "event_date": "2026-12-05",
        "location": "Delhi Botanical Grounds",
        "guest_count": 60,
        "budget": "80000.00",
        "currency": "INR",
        "theme_preferences": "Organic Botanical Garden & Warm Brass Accents",
        "special_requirements": "Vegetarian farm-to-table menu and acoustic music",
        "prompt": "Plan a garden birthday celebration for 60 guests within ₹80,000 with organic floral design.",
    }

    # 1. Verify prompt messages contain all user inputs
    req = EventPlanRequest(**payload)
    messages = build_planner_messages(req)
    user_prompt = messages[1]["content"]
    assert "Maya's 30th Garden Celebration" in user_prompt
    assert "birthday" in user_prompt
    assert "80000" in user_prompt
    assert "INR" in user_prompt
    assert "60" in user_prompt
    assert "Delhi Botanical Grounds" in user_prompt

    # 2. Test tailored plan generation
    response = client.post("/api/v1/ai/plan/sample", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["currency"] == "INR"
    assert float(data["total_estimated_budget"]) == 80000.00
    assert data["is_sample"] is True
    assert "Offline Mode" in data["model_used"]

    # Verify exact sum of budget items equals 80,000.00
    total_items = sum(Decimal(str(item["estimated_amount"])) for item in data["budget_breakdown"])
    assert total_items == Decimal("80000.00")

    # Verify birthday-specific categories and tasks
    cat_names = [item["category"] for item in data["budget_breakdown"]]
    assert any("Decor & Styling" in c or "Entertainment" in c or "Catering" in c for c in cat_names)
    assert any("DJ" in t["title"] or "cake" in t["title"].lower() or "balloon" in t["title"].lower() for t in data["task_checklist"])
    assert any("Lounge" in v["name"] or "Loft" in v["name"] for v in data["venue_suggestions"])
    assert any("DJ" in v["category"] or "Culinary" in v["category"] for v in data["vendor_recommendations"])


def test_regression_request_b_corporate_conference():
    """
    Request B: Corporate technology conference, 250 guests, INR 500,000.
    Verify inputs reach service, calculations are accurate in INR, and content is corporate-specific.
    """
    payload = {
        "event_name": "DevSummit 2026 Tech Conference",
        "event_type": "corporate",
        "event_date": "2026-11-20",
        "location": "Bangalore Innovation Convention Center",
        "guest_count": 250,
        "budget": "500000.00",
        "currency": "INR",
        "theme_preferences": "Contemporary Innovation & Slate Tech Hall",
        "style_preferences": "Contemporary and polished",
        "color_palette": "Slate, ivory, and electric blue",
        "atmosphere_preferences": "High-energy, collaborative, and welcoming",
        "venue_preferences": "Step-free convention space with breakout rooms",
        "catering_preferences": "Vegetarian lunch with allergen labels",
        "special_requirements": "High-density Wi-Fi, dual 4K LED stage backdrop, allergen-safe lunch boxes",
        "prompt": "Plan a corporate technology conference for 250 attendees within ₹500,000 with keynote stage and live streaming.",
    }

    # 1. Verify prompt messages contain all user inputs
    req = EventPlanRequest(**payload)
    messages = build_planner_messages(req)
    user_prompt = messages[1]["content"]
    assert "DevSummit 2026 Tech Conference" in user_prompt
    assert "corporate" in user_prompt
    assert "500000" in user_prompt
    assert "INR" in user_prompt
    assert "250" in user_prompt
    assert "Bangalore Innovation Convention Center" in user_prompt

    # 2. Test tailored plan generation
    response = client.post("/api/v1/ai/plan/sample", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["currency"] == "INR"
    assert float(data["total_estimated_budget"]) == 500000.00
    assert data["is_sample"] is True

    # Verify exact sum of budget items equals 500,000.00
    total_items = sum(Decimal(str(item["estimated_amount"])) for item in data["budget_breakdown"])
    assert total_items == Decimal("500000.00")

    # Verify corporate-specific categories and tasks
    cat_names = [item["category"] for item in data["budget_breakdown"]]
    assert any("AV & Production" in c or "Signage & Swag" in c or "Venue & Facilities" in c for c in cat_names)
    assert any("keynote" in t["title"].lower() or "badges" in t["title"].lower() or "av" in t["title"].lower() for t in data["task_checklist"])
    assert any("Convention" in v["name"] or "Tech Hub" in v["name"] for v in data["venue_suggestions"])
    assert any("AV & Production" in v["category"] or "Corporate" in v["category"] for v in data["vendor_recommendations"])


def test_regression_request_c_intimate_wedding():
    """
    Request C: Intimate wedding, 40 guests, INR 200,000.
    Verify inputs reach service, calculations are accurate in INR, and content is wedding-specific.
    """
    payload = {
        "event_name": "Aarav & Diya Intimate Wedding",
        "event_type": "wedding",
        "event_date": "2026-12-18",
        "location": "Nashik Valley Vineyards",
        "guest_count": 40,
        "budget": "200000.00",
        "currency": "INR",
        "theme_preferences": "Rustic Vineyard & Golden Amber Sunset",
        "special_requirements": "Sunset ceremony lawn, gluten-free dessert table, and sommelier wine pairings",
        "prompt": "Plan an intimate vineyard wedding for 40 guests within ₹200,000 with scenic sunset ceremony and local wine pairings.",
    }

    # 1. Verify prompt messages contain all user inputs
    req = EventPlanRequest(**payload)
    messages = build_planner_messages(req)
    user_prompt = messages[1]["content"]
    assert "Aarav & Diya Intimate Wedding" in user_prompt
    assert "wedding" in user_prompt
    assert "200000" in user_prompt
    assert "INR" in user_prompt
    assert "40" in user_prompt
    assert "Nashik Valley Vineyards" in user_prompt

    # 2. Test tailored plan generation
    response = client.post("/api/v1/ai/plan/sample", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["currency"] == "INR"
    assert float(data["total_estimated_budget"]) == 200000.00
    assert data["is_sample"] is True

    # Verify exact sum of budget items equals 200,000.00
    total_items = sum(Decimal(str(item["estimated_amount"])) for item in data["budget_breakdown"])
    assert total_items == Decimal("200000.00")

    # Verify wedding-specific categories and tasks
    cat_names = [item["category"] for item in data["budget_breakdown"]]
    assert any("Floral & Decor" in c or "Photography" in c or "Venue" in c for c in cat_names)
    assert any("rehearsal" in t["title"].lower() or "ceremony" in t["title"].lower() or "bouquet" in t["title"].lower() for t in data["task_checklist"])
    assert any("Conservatory" in v["name"] or "Manor" in v["name"] for v in data["venue_suggestions"])
    assert any("Floral" in v["category"] or "Photography" in v["category"] for v in data["vendor_recommendations"])


def test_regression_distinct_plans_across_requests():
    """Verify that requests A, B, and C produce substantially different outputs."""
    res_a = client.post("/api/v1/ai/plan/sample", json={
        "event_name": "Maya Birthday",
        "event_type": "birthday",
        "event_date": "2026-12-05",
        "guest_count": 60,
        "budget": "80000.00",
        "currency": "INR",
    }).json()

    res_b = client.post("/api/v1/ai/plan/sample", json={
        "event_name": "Tech Conference",
        "event_type": "corporate",
        "event_date": "2026-11-20",
        "guest_count": 250,
        "budget": "500000.00",
        "currency": "INR",
    }).json()

    res_c = client.post("/api/v1/ai/plan/sample", json={
        "event_name": "Intimate Wedding",
        "event_type": "wedding",
        "event_date": "2026-12-18",
        "guest_count": 40,
        "budget": "200000.00",
        "currency": "INR",
    }).json()

    # Themes must be distinct
    assert res_a["recommended_theme"] != res_b["recommended_theme"]
    assert res_b["recommended_theme"] != res_c["recommended_theme"]

    # Budget totals must match their respective inputs
    assert float(res_a["total_estimated_budget"]) == 80000.00
    assert float(res_b["total_estimated_budget"]) == 500000.00
    assert float(res_c["total_estimated_budget"]) == 200000.00

    # Tasks must be distinct
    tasks_a = [t["title"] for t in res_a["task_checklist"]]
    tasks_b = [t["title"] for t in res_b["task_checklist"]]
    tasks_c = [t["title"] for t in res_c["task_checklist"]]
    assert tasks_a != tasks_b
    assert tasks_b != tasks_c

    # Vendors must be distinct
    vendors_a = [v["category"] for v in res_a["vendor_recommendations"]]
    vendors_b = [v["category"] for v in res_b["vendor_recommendations"]]
    assert vendors_a != vendors_b


def test_regression_live_ai_endpoint_with_mocked_provider():
    """Verify live AI endpoint passes inputs and returns validated output via mocked provider."""
    mock_model_output = json.dumps({
        "event_summary": "Bespoke technology summit designed for 250 participants in Bangalore.",
        "recommended_theme": "Modern Innovation & Slate Tech",
        "total_estimated_budget": 500000.00,
        "currency": "INR",
        "budget_breakdown": [
            {
                "category": "Venue & Facilities",
                "item_name": "Convention Center Lease",
                "estimated_amount": 160000.00,
                "percentage_of_budget": 32.0,
                "notes": "Includes auditorium access and fiber internet",
            },
            {
                "category": "Catering",
                "item_name": "Executive Luncheon & Coffee Breaks",
                "estimated_amount": 140000.00,
                "percentage_of_budget": 28.0,
                "notes": "Full day service for 250 attendees",
            },
            {
                "category": "AV & Production",
                "item_name": "Stage LED Display & Streaming Rig",
                "estimated_amount": 100000.00,
                "percentage_of_budget": 20.0,
                "notes": "Dedicated sound and video technicians",
            },
            {
                "category": "Contingency",
                "item_name": "Operational Reserve",
                "estimated_amount": 100000.00,
                "percentage_of_budget": 20.0,
                "notes": "Reserve for technical overtime",
            },
        ],
        "preparation_timeline": [
            {
                "phase_name": "Phase 1: Production",
                "timeframe": "4 Months Out",
                "milestones": ["Contract convention hall", "Open sponsor registration"],
            }
        ],
        "task_checklist": [
            {
                "title": "Confirm keynote speaker contracts and travel accommodations",
                "priority": "urgent",
                "category": "Programming",
                "deadline_hint": "3 months out",
            }
        ],
        "venue_suggestions": [
            {
                "name": "Bangalore Tech Pavilion",
                "venue_type": "Convention Center",
                "suitability_notes": "Tiered presentation seating for 250",
                "estimated_cost_tier": "$$$",
            }
        ],
        "vendor_recommendations": [
            {
                "category": "AV & Production Engineering",
                "service_description": "Stage LED display and live broadcast rig",
                "estimated_cost": 100000.00,
                "selection_tips": "Ensure on-site technician is dedicated full time",
            }
        ],
        "food_and_decoration_ideas": ["Barista-attended continuous espresso bar"],
        "guest_experience_ideas": ["QR code fast check-in kiosks"],
        "assumptions": ["Based on 250 registered attendees"],
    })

    payload = {
        "event_name": "DevSummit 2026 Tech Conference",
        "event_type": "corporate",
        "event_date": "2026-11-20",
        "location": "Bangalore Innovation Convention Center",
        "guest_count": 250,
        "budget": "500000.00",
        "currency": "INR",
        "theme_preferences": "Contemporary Innovation & Slate Tech Hall",
        "style_preferences": "Contemporary and polished",
        "color_palette": "Slate, ivory, and electric blue",
        "atmosphere_preferences": "High-energy, collaborative, and welcoming",
        "venue_preferences": "Step-free convention space with breakout rooms",
        "catering_preferences": "Vegetarian lunch with allergen labels",
        "special_requirements": "Step-free access, vegetarian catering, and stage captioning",
        "prompt": "Create a networking-focused summit with an accessible presentation stage.",
    }

    with patch.object(planner_service.provider, "api_key", "test_openrouter_key"):
        with patch.object(
            planner_service.provider,
            "generate_plan",
            new_callable=AsyncMock,
            return_value=mock_model_output,
        ) as mock_generate:
            response = client.post("/api/v1/ai/plan", json=payload)
            assert response.status_code == 200
            data = response.json()

            # Verify provider received the request prompt with user specifications
            assert mock_generate.called
            called_messages = mock_generate.call_args[0][0]
            assert any("500000" in m["content"] for m in called_messages)
            assert any("250" in m["content"] for m in called_messages)
            assert any("INR" in m["content"] for m in called_messages)
            assert any("Bangalore Innovation Convention Center" in m["content"] for m in called_messages)
            assert any("Contemporary Innovation & Slate Tech Hall" in m["content"] for m in called_messages)
            assert any("Slate, ivory, and electric blue" in m["content"] for m in called_messages)
            assert any("High-energy, collaborative, and welcoming" in m["content"] for m in called_messages)
            assert any("Step-free convention space with breakout rooms" in m["content"] for m in called_messages)
            assert any("Vegetarian lunch with allergen labels" in m["content"] for m in called_messages)
            assert any("Step-free access, vegetarian catering, and stage captioning" in m["content"] for m in called_messages)
            assert any("networking-focused summit" in m["content"] for m in called_messages)

            # Verify response is typed, uncorrupted, and accurately validated
            assert data["currency"] == "INR"
            assert float(data["total_estimated_budget"]) == 500000.00
            assert data["event_name"] == payload["event_name"]
            assert data["event_type"] == payload["event_type"]
            assert data["event_date"] == payload["event_date"]
            assert data["location"] == payload["location"]
            assert data["guest_count"] == payload["guest_count"]
            assert len(data["budget_breakdown"]) == 4
            assert data["task_checklist"][0]["title"] == "Confirm keynote speaker contracts and travel accommodations"
            assert data["is_sample"] is False
