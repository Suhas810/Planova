"""Robust parser and validator for AI-generated event plan responses."""

from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
import json
import re
from typing import Any

from pydantic import ValidationError

from app.schemas.planner import (
    EventPlanRequest,
    EventPlanResponse,
    PlanBudgetItem,
    PlanTaskItem,
    PlanTimelinePhase,
    PlanVendorRecommendation,
    PlanVenueSuggestion,
)
from app.services.ai.base import AIOutputParsingError


def extract_json_block(raw_text: str) -> str:
    """
    Extract clean JSON string from raw model text, stripping markdown code fences
    (e.g. ```json ... ```) and leading/trailing conversational text.
    """
    cleaned = raw_text.strip()

    # Match ```json ... ``` or ``` ... ```
    fence_pattern = re.compile(r"```(?:json)?\s*([\s\S]*?)\s*```", re.IGNORECASE)
    match = fence_pattern.search(cleaned)
    if match:
        cleaned = match.group(1).strip()

    # Find the outermost curly braces { ... }
    first_brace = cleaned.find("{")
    last_brace = cleaned.rfind("}")
    if first_brace != -1 and last_brace != -1 and last_brace > first_brace:
        cleaned = cleaned[first_brace : last_brace + 1]

    return cleaned


def parse_model_plan_output(
    raw_text: str,
    request: EventPlanRequest,
    model_id: str,
) -> EventPlanResponse:
    """
    Parse, sanitize, and validate the model's raw string output against EventPlanResponse.
    
    :param raw_text: Raw completion text from AI provider
    :param request: Original user request for defaults and currency validation
    :param model_id: Name of the model that generated the output
    :return: Validated EventPlanResponse instance
    :raises AIOutputParsingError: If output cannot be parsed or validated
    """
    if not raw_text or not raw_text.strip():
        raise AIOutputParsingError("AI model returned an empty response.")

    json_text = extract_json_block(raw_text)

    try:
        data: dict[str, Any] = json.loads(json_text)
    except (json.JSONDecodeError, TypeError) as exc:
        raise AIOutputParsingError(f"Model response was not valid JSON: {str(exc)}") from exc

    if not isinstance(data, dict):
        raise AIOutputParsingError("Model output JSON must be an object, not a list or scalar.")

    required_fields = (
        "event_summary",
        "recommended_theme",
        "total_estimated_budget",
        "currency",
        "budget_breakdown",
        "preparation_timeline",
        "task_checklist",
    )
    missing_fields = [field for field in required_fields if field not in data]
    if missing_fields:
        raise AIOutputParsingError("AI response omitted required planning fields.")

    if not isinstance(data["event_summary"], str) or not data["event_summary"].strip():
        raise AIOutputParsingError("AI response has no event summary.")
    if not isinstance(data["recommended_theme"], str) or not data["recommended_theme"].strip():
        raise AIOutputParsingError("AI response has no recommended theme.")

    target_budget = request.budget.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    try:
        response_budget = Decimal(str(data["total_estimated_budget"])).quantize(
            Decimal("0.01"), rounding=ROUND_HALF_UP
        )
    except (InvalidOperation, TypeError, ValueError) as exc:
        raise AIOutputParsingError("AI response contains an invalid budget total.") from exc
    if response_budget != target_budget:
        raise AIOutputParsingError("AI response budget total does not match the requested budget.")
    if str(data["currency"]).strip().upper() != request.currency:
        raise AIOutputParsingError("AI response currency does not match the requested currency.")

    data["model_used"] = model_id
    data["generated_at"] = datetime.now(timezone.utc)
    data["event_name"] = request.event_name
    data["event_type"] = request.event_type
    data["guest_count"] = request.guest_count
    data["event_date"] = request.event_date
    data["location"] = request.location
    data["total_estimated_budget"] = target_budget
    data["currency"] = request.currency
    data["generation_status"] = "live"
    data["is_sample"] = False

    raw_budget_items = data.get("budget_breakdown")
    if not isinstance(raw_budget_items, list) or not raw_budget_items:
        raise AIOutputParsingError("AI response contains no budget allocations.")

    sanitized_budget_items: list[dict[str, Any]] = []
    for item in raw_budget_items:
        if not isinstance(item, dict) or not item.get("category") or not item.get("item_name"):
            raise AIOutputParsingError("AI response contains an incomplete budget allocation.")
        try:
            amount = Decimal(str(item["estimated_amount"])).quantize(
                Decimal("0.01"), rounding=ROUND_HALF_UP
            )
        except (KeyError, InvalidOperation, TypeError, ValueError) as exc:
            raise AIOutputParsingError("AI response contains an invalid budget allocation.") from exc
        if not amount.is_finite() or amount < 0:
            raise AIOutputParsingError("AI response contains a negative or invalid budget allocation.")
        sanitized_budget_items.append({
            "category": str(item["category"]).strip(),
            "item_name": str(item["item_name"]).strip(),
            "estimated_amount": amount,
            "percentage_of_budget": None,
            "notes": item.get("notes"),
        })

    item_total = sum((item["estimated_amount"] for item in sanitized_budget_items), Decimal("0.00"))
    remainder = target_budget - item_total
    if abs(remainder) > Decimal("0.01"):
        raise AIOutputParsingError("AI response allocations do not match the requested budget.")
    final_amount = sanitized_budget_items[-1]["estimated_amount"] + remainder
    if final_amount < 0:
        raise AIOutputParsingError("AI response rounding would create a negative budget allocation.")
    sanitized_budget_items[-1]["estimated_amount"] = final_amount
    data["budget_breakdown"] = sanitized_budget_items

    if target_budget > 0:
        for item in sanitized_budget_items:
            item["percentage_of_budget"] = round(
                float(item["estimated_amount"] / target_budget * 100), 1
            )
    else:
        for item in sanitized_budget_items:
            item["percentage_of_budget"] = 0.0

    if not isinstance(data["preparation_timeline"], list) or not data["preparation_timeline"]:
        raise AIOutputParsingError("AI response contains no preparation milestones.")
    if not isinstance(data["task_checklist"], list) or not data["task_checklist"]:
        raise AIOutputParsingError("AI response contains no actionable checklist.")

    # Ensure list fields are safe lists
    for list_field in (
        "food_and_decoration_ideas",
        "guest_experience_ideas",
        "assumptions",
    ):
        raw_list = data.get(list_field)
        if not isinstance(raw_list, list):
            data[list_field] = []
        else:
            data[list_field] = [str(x) for x in raw_list if x is not None]

    # Validate against final Pydantic response schema
    try:
        return EventPlanResponse.model_validate(data)
    except ValidationError as exc:
        raise AIOutputParsingError(f"AI response failed schema validation: {str(exc)}") from exc
