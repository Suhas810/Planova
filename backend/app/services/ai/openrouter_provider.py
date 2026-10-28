"""OpenRouter chat-completions client with a free-catalog preflight."""

import logging
from decimal import Decimal, InvalidOperation
from typing import Any, Optional

import httpx

from app.core.config import settings
from app.services.ai.base import (
    AIConfigurationError,
    AIOutputParsingError,
    AIProviderAuthenticationError,
    AIProviderUnavailableError,
    AIRateLimitError,
    AITimeoutError,
    BaseAIProvider,
)

logger = logging.getLogger(__name__)


class OpenRouterProvider(BaseAIProvider):
    """Calls only explicitly configured models listed by OpenRouter at zero cost."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        model_id: Optional[str] = None,
        base_url: Optional[str] = None,
        timeout_seconds: Optional[float] = None,
        max_tokens: Optional[int] = None,
        temperature: Optional[float] = None,
    ) -> None:
        self.api_key = (api_key if api_key is not None else settings.OPENROUTER_API_KEY).strip()
        self.model_id = (model_id if model_id is not None else settings.OPENROUTER_MODEL).strip()
        self.base_url = (base_url if base_url is not None else settings.OPENROUTER_BASE_URL).rstrip("/")
        self.timeout_seconds = timeout_seconds or settings.OPENROUTER_TIMEOUT_SECONDS
        self.max_tokens = max_tokens or settings.OPENROUTER_MAX_TOKENS
        self.temperature = temperature if temperature is not None else settings.OPENROUTER_TEMPERATURE

    def _headers(self) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

    async def generate_plan(
        self,
        messages: list[dict[str, str]],
        *,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
        client: Optional[httpx.AsyncClient] = None,
    ) -> str:
        if not self.api_key:
            raise AIConfigurationError()
        if not self.model_id.endswith(":free"):
            logger.error("OpenRouter model is not explicitly pinned to a free tier.")
            raise AIConfigurationError("Configure OPENROUTER_MODEL with an explicitly free model ID ending in :free.")

        async def send_request(http_client: httpx.AsyncClient) -> str:
            await self._verify_free_model(http_client)
            payload = {
                "model": self.model_id,
                "messages": messages,
                "temperature": temperature if temperature is not None else self.temperature,
                "max_tokens": max_tokens or self.max_tokens,
                "response_format": {"type": "json_object"},
            }
            response = await self._request(
                http_client,
                "POST",
                f"{self.base_url}/chat/completions",
                json=payload,
            )
            self._raise_provider_error(response)

            try:
                body = response.json()
                choices = body.get("choices") if isinstance(body, dict) else None
                message = choices[0].get("message") if isinstance(choices, list) and choices else None
                content = message.get("content") if isinstance(message, dict) else None
            except (ValueError, TypeError, IndexError, AttributeError) as exc:
                logger.error("OpenRouter returned an invalid completion envelope.")
                raise AIOutputParsingError("OpenRouter returned an invalid completion response.") from exc

            if not isinstance(content, str) or not content.strip():
                logger.error("OpenRouter completion did not contain text content.")
                raise AIOutputParsingError("OpenRouter response did not contain text content.")
            return content

        if client is not None:
            return await send_request(client)

        async with httpx.AsyncClient() as default_client:
            return await send_request(default_client)

    async def _verify_free_model(self, client: httpx.AsyncClient) -> None:
        response = await self._request(client, "GET", f"{self.base_url}/models")
        self._raise_provider_error(response)
        try:
            body = response.json()
        except ValueError as exc:
            logger.error("OpenRouter model catalog returned invalid JSON.")
            raise AIProviderUnavailableError("OpenRouter model catalog could not be verified.") from exc

        models = body.get("data") if isinstance(body, dict) else None
        if not isinstance(models, list):
            logger.error("OpenRouter model catalog response was incomplete.")
            raise AIProviderUnavailableError("OpenRouter model catalog could not be verified.")

        model = next(
            (item for item in models if isinstance(item, dict) and item.get("id") == self.model_id),
            None,
        )
        if model is None:
            logger.warning("Configured OpenRouter model is not in the current catalog: %s", self.model_id)
            raise AIProviderUnavailableError(
                "The configured free AI model is currently unavailable. Select an available free model in OPENROUTER_MODEL."
            )

        pricing = model.get("pricing")
        try:
            is_free = (
                isinstance(pricing, dict)
                and Decimal(str(pricing["prompt"])) == 0
                and Decimal(str(pricing["completion"])) == 0
            )
        except (KeyError, InvalidOperation, TypeError, ValueError):
            is_free = False
        if not is_free:
            logger.error("Configured OpenRouter model is not priced at zero.")
            raise AIConfigurationError(
                "The configured model is not currently free. Choose an explicitly free OpenRouter model."
            )

    async def _request(
        self,
        client: httpx.AsyncClient,
        method: str,
        url: str,
        **kwargs: Any,
    ) -> httpx.Response:
        kwargs["headers"] = self._headers()
        kwargs["timeout"] = self.timeout_seconds
        try:
            return await client.request(method, url, **kwargs)
        except httpx.TimeoutException as exc:
            logger.warning("OpenRouter request timed out (%s).", method)
            raise AITimeoutError("The live planning service timed out.") from exc
        except httpx.RequestError as exc:
            logger.warning("OpenRouter network request failed (%s): %s", method, exc.__class__.__name__)
            raise AIProviderUnavailableError("The live planning service could not be reached.") from exc

    @staticmethod
    def _raise_provider_error(response: httpx.Response) -> None:
        status_code = response.status_code
        if status_code < 400:
            return
        if status_code in (401, 403):
            logger.error("OpenRouter rejected the configured API key (HTTP %d).", status_code)
            raise AIProviderAuthenticationError()
        if status_code == 429:
            logger.warning("OpenRouter rate limit or free quota reached (HTTP 429).")
            raise AIRateLimitError("The live planning service is rate limited or its free quota is exhausted.")
        if status_code == 402:
            logger.warning("OpenRouter reported insufficient quota (HTTP 402).")
            raise AIProviderUnavailableError("The live planning service has no available free quota.")
        logger.warning("OpenRouter returned an upstream error (HTTP %d).", status_code)
        raise AIProviderUnavailableError(
            "The configured free AI model is currently unavailable. Planova can use offline planning instead."
        )
