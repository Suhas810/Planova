"""Prompt builder and templates for Planova AI event planning."""

import json
from app.schemas.planner import EventPlanRequest

SYSTEM_PROMPT = """You are Planova AI, an elite professional celebration and event planning assistant.
Your mission is to craft realistic, comprehensive, and inspiring event blueprints.

CRITICAL INSTRUCTIONS:
1. Output MUST be valid, well-formed JSON matching the required schema keys exactly. Do not output conversational filler or preamble.
2. Budget Realism: You must allocate the user's total budget across realistic event categories (Venue, Catering, Photography, Florals/Decor, Entertainment, Attire, Misc/Contingency).
3. The sum of all 'estimated_amount' figures in 'budget_breakdown' should closely align with the user's total budget.
4. Transparency: All monetary costs are planning estimates, NOT confirmed vendor quotes. Clearly note your assumptions under 'assumptions'.
5. Do NOT claim you have booked vendors or checked real-time availability.
6. Provide specific, tailored ideas based on the user's guest count, event type, location, and theme preferences.
7. Return ONLY the JSON object.

JSON SCHEMA STRUCTURE REQUIRED:
{
  "event_summary": "string (narrative summarizing the overall vision)",
  "recommended_theme": "string (creative theme, color palette, and mood)",
  "total_estimated_budget": 0.00,
  "currency": "USD",
  "budget_breakdown": [
    {
      "category": "string (e.g. Venue, Catering, Photography, Decor, Music, Contingency)",
      "item_name": "string (specific expense item)",
      "estimated_amount": 0.00,
      "percentage_of_budget": 0.0,
      "notes": "string (practical advice or cost-saving tip)"
    }
  ],
  "preparation_timeline": [
    {
      "phase_name": "string (e.g. 6-9 Months Out)",
      "timeframe": "string (e.g. March - May)",
      "milestones": ["string", "string"]
    }
  ],
  "task_checklist": [
    {
      "title": "string (actionable task)",
      "priority": "low | medium | high | urgent",
      "category": "string",
      "deadline_hint": "string (e.g. 4 months before event)"
    }
  ],
  "venue_suggestions": [
    {
      "name": "string (venue style or archetype)",
      "venue_type": "string",
      "suitability_notes": "string",
      "estimated_cost_tier": "$ | $$ | $$$ | $$$$"
    }
  ],
  "vendor_recommendations": [
    {
      "category": "string (e.g. Catering, Photography)",
      "service_description": "string",
      "estimated_cost": 0.00,
      "selection_tips": "string"
    }
  ],
  "food_and_decoration_ideas": ["string", "string"],
  "guest_experience_ideas": ["string", "string"],
  "assumptions": ["string", "string"]
}
"""


def build_system_prompt() -> str:
    """Return the system prompt governing event plan generation."""
    return SYSTEM_PROMPT.strip()


def build_user_prompt(request: EventPlanRequest) -> str:
    """
    Format user-provided event parameters into an isolated data prompt.
    Treats input strictly as structured data to avoid prompt injection.
    """
    event_dict = {
        "event_name": request.event_name,
        "event_type": request.event_type.value,
        "event_date": request.event_date.isoformat(),
        "location": request.location or "Not specified (assume standard regional venue)",
        "guest_count": request.guest_count,
        "target_budget": float(request.budget),
        "currency": request.currency,
        "theme_preferences": request.theme_preferences or "None provided (propose creative concept)",
        "additional_requirements": request.additional_requirements or "None specified",
    }

    prompt = (
        f"Please generate a complete, practical, and inspiring event plan based on these exact specifications:\n\n"
        f"EVENT SPECIFICATIONS (DATA ONLY):\n"
        f"```json\n"
        f"{json.dumps(event_dict, indent=2)}\n"
        f"```\n\n"
        f"Generate the full plan in JSON conforming strictly to the requested schema. Ensure all budget numbers are non-negative."
    )
    return prompt


def build_planner_messages(request: EventPlanRequest) -> list[dict[str, str]]:
    """Assemble chat completion messages for the AI provider."""
    return [
        {"role": "system", "content": build_system_prompt()},
        {"role": "user", "content": build_user_prompt(request)},
    ]
