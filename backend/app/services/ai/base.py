"""Abstract base interface and exceptions for AI model providers."""

from abc import ABC, abstractmethod
from typing import Any, Optional


class AIServiceError(Exception):
    """Base exception for all AI provider and planning service failures."""

    def __init__(self, message: str, status_code: int = 502, details: Optional[Any] = None) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.details = details


class AIConfigurationError(AIServiceError):
    """Raised when required AI configuration (e.g. HF_TOKEN) is missing or misconfigured."""

    def __init__(self, message: str = "AI service is not configured. Hugging Face token is missing.") -> None:
        super().__init__(message=message, status_code=503)


class AIProviderAuthenticationError(AIServiceError):
    """Raised when provider rejects credentials (HTTP 401 or 403)."""

    def __init__(self, message: str = "AI provider rejected credentials. Check your Hugging Face token.") -> None:
        super().__init__(message=message, status_code=503)


class AIRateLimitError(AIServiceError):
    """Raised when upstream provider returns HTTP 429 (rate limit exceeded)."""

    def __init__(self, message: str = "AI inference rate limit exceeded. Please try again shortly.") -> None:
        super().__init__(message=message, status_code=429)


class AITimeoutError(AIServiceError):
    """Raised when the upstream AI provider request times out."""

    def __init__(self, message: str = "Upstream AI provider timed out while generating plan.") -> None:
        super().__init__(message=message, status_code=504)


class AIProviderUnavailableError(AIServiceError):
    """Raised when model or provider service is unavailable, overloaded, or down."""

    def __init__(self, message: str = "AI inference model is currently unavailable on the configured provider.") -> None:
        super().__init__(message=message, status_code=503)


class AIOutputParsingError(AIServiceError):
    """Raised when AI response is not valid JSON or violates expected schema."""

    def __init__(self, message: str = "AI model returned an unparseable or invalid response structure.") -> None:
        super().__init__(message=message, status_code=502)


class BaseAIProvider(ABC):
    """
    Abstract interface for AI inference providers.
    
    Allows swapping Hugging Face for OpenAI, Anthropic, or local inference
    without modifying application logic.
    """

    @abstractmethod
    async def generate_plan(
        self,
        messages: list[dict[str, str]],
        *,
        temperature: Optional[float] = None,
        max_tokens: Optional[int] = None,
    ) -> str:
        """
        Execute chat completion against the provider and return raw text/JSON content.
        
        :param messages: List of chat messages [{"role": "system"|"user", "content": "..."}]
        :param temperature: Sampling temperature
        :param max_tokens: Maximum tokens to generate
        :return: Raw model output string (expected to be JSON)
        """
        pass
