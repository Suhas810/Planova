"""Robust parser and validator for AI-generated event plan responses."""

from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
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

    # Apply defaults if model omitted root fields
    data.setdefault("currency", request.currency)
    data.setdefault("recommended_theme", request.theme_preferences or f"Classic {request.event_type.value.capitalize()}")
    data.setdefault("event_summary", f"Custom planned blueprint for {request.event_name}.")
    data["model_used"] = model_id
    data["generated_at"] = datetime.now(timezone.utc)

    # Process and sanitize budget breakdown
    raw_budget_items = data.get("budget_breakdown")
    sanitized_budget_items: list[dict[str, Any]] = []

    if isinstance(raw_budget_items, list):
        for item in raw_budget_items:
            if not isinstance(item, dict):
                continue
            category = str(item.get("category", "General")).strip()
            item_name = str(item.get("item_name", "Expense Allocation")).strip()
            raw_amt = item.get("estimated_amount", 0.0)
            try:
                est_amount = Decimal(str(raw_amt))
                if est_amount < 0:
                    est_amount = Decimal("0.00")
            except (InvalidOperation, TypeError, ValueError):
                est_amount = Decimal("0.00")

            sanitized_budget_items.append({
                "category": category,
                "item_name": item_name,
                "estimated_amount": est_amount,
                "percentage_of_budget": item.get("percentage_of_budget"),
                "notes": item.get("notes"),
            })

    data["budget_breakdown"] = sanitized_budget_items

    # Compute or validate total estimated budget
    raw_total = data.get("total_estimated_budget")
    try:
        if raw_total is not None:
            total_budget = Decimal(str(raw_total))
            if total_budget < 0:
                total_budget = request.budget
        else:
            # Fall back to sum of items or user request budget
            item_sum = sum((item["estimated_amount"] for item in sanitized_budget_items), Decimal("0.00"))
            total_budget = item_sum if item_sum > 0 else request.budget
    except (InvalidOperation, TypeError, ValueError):
        total_budget = request.budget

    data["total_estimated_budget"] = total_budget

    # Recompute item percentages if missing
    if total_budget > Decimal("0.00"):
        for item in data["budget_breakdown"]:
            if item.get("percentage_of_budget") is None:
                item["percentage_of_budget"] = round(float(item["estimated_amount"] / total_budget * 100), 1)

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
