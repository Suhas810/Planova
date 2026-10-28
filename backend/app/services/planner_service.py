"""High-level planner service orchestrating AI plan generation and response validation."""

from typing import Optional
import httpx

from app.core.config import settings
from app.schemas.planner import EventPlanRequest, EventPlanResponse
from app.services.ai.base import BaseAIProvider
from app.services.ai.openrouter_provider import OpenRouterProvider
from app.services.ai.output_parser import parse_model_plan_output
from app.services.ai.prompts import build_planner_messages


class PlannerService:
    """
    Domain service coordinating event planning workflows.
    
    Orchestrates prompt formatting, AI provider execution, output parsing,
    and Pydantic validation.
    """

    def __init__(self, provider: Optional[BaseAIProvider] = None) -> None:
        self.provider = provider or OpenRouterProvider()

    async def generate_event_plan(
        self,
        request: EventPlanRequest,
        client: Optional[httpx.AsyncClient] = None,
    ) -> EventPlanResponse:
        """
        Generate a fully structured event plan from a user request.
        
        :param request: Validated EventPlanRequest from the API layer
        :param client: Optional HTTPX client for testing or connection reuse
        :return: Validated EventPlanResponse ready for client presentation
        """
        messages = build_planner_messages(request)
        
        # Invoke AI model provider (or mock in test)
        if hasattr(self.provider, "generate_plan"):
            if "client" in self.provider.generate_plan.__code__.co_varnames:
                raw_response = await self.provider.generate_plan(messages, client=client)
            else:
                raw_response = await self.provider.generate_plan(messages)
        else:
            raise TypeError("Configured AI provider does not implement generate_plan")

        model_name = getattr(self.provider, "model_id", settings.OPENROUTER_MODEL)
        return parse_model_plan_output(raw_response, request, model_name)

    def generate_sample_plan(self, request: EventPlanRequest) -> EventPlanResponse:
        """
        Generate a rich, deterministic celebration plan without external API dependencies.
        
        Useful for demonstration, fallback, and testing.
        """
        from app.services.ai.sample_generator import generate_tailored_sample_plan

        return generate_tailored_sample_plan(request)


# Global default instance for route dependency injection
planner_service = PlannerService()
