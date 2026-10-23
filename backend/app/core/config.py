import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables from .env file located at backend/.env or root .env
BASE_DIR = Path(__file__).resolve().parent.parent.parent
env_path = BASE_DIR / ".env"
if env_path.exists():
    load_dotenv(dotenv_path=env_path)
else:
    load_dotenv()


class Settings:
    """Planova AI backend configuration settings."""

    PRODUCT_NAME: str = "Planova AI"
    TAGLINE: str = "Your vision. Our intelligence."
    VERSION: str = "0.1.0"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")

    # Server settings
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))

    # Security & Authentication settings
    SECRET_KEY: str = os.getenv("SECRET_KEY", "planova-super-secure-jwt-secret-key-change-in-prod-2026")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", str(60 * 24 * 7)))  # 7 days

    # CORS settings
    FRONTEND_ORIGIN: str = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
    ALLOWED_ORIGINS: list[str] = [
        FRONTEND_ORIGIN,
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    # Hugging Face AI settings
    HF_TOKEN: str = os.getenv("HF_TOKEN", "")
    HF_MODEL_ID: str = os.getenv("HF_MODEL_ID", "Qwen/Qwen2.5-7B-Instruct")
    HF_API_BASE_URL: str = os.getenv("HF_API_BASE_URL", "https://router.huggingface.co/v1")
    HF_TIMEOUT_SECONDS: float = float(os.getenv("HF_TIMEOUT_SECONDS", "45.0"))
    HF_MAX_TOKENS: int = int(os.getenv("HF_MAX_TOKENS", "2500"))
    HF_TEMPERATURE: float = float(os.getenv("HF_TEMPERATURE", "0.7"))

    @property
    def is_ai_configured(self) -> bool:
        """Return True if a non-empty Hugging Face token is configured."""
        return bool(self.HF_TOKEN and self.HF_TOKEN.strip())


    # Database settings
    DATABASE_URL: str = os.getenv("DATABASE_URL", "")

    @property
    def is_database_configured(self) -> bool:
        """Return True if a non-empty DATABASE_URL is configured."""
        return bool(self.DATABASE_URL and self.DATABASE_URL.strip())

    def get_normalized_database_url(self) -> str:
        """
        Return the database URL normalized for SQLAlchemy 2.x and psycopg 3.
        
        Converts 'postgres://' or 'postgresql://' prefixes to 'postgresql+psycopg://'
        and safely URL-encodes passwords with special characters (e.g. '@', '#', '$').
        """
        raw_url = self.DATABASE_URL.strip() if self.DATABASE_URL else ""
        if not raw_url:
            return ""
        
        # Standardize postgres prefix for psycopg 3
        scheme = "postgresql+psycopg"
        if "://" in raw_url:
            prefix, remainder = raw_url.split("://", 1)
            if prefix.startswith("postgres"):
                scheme = "postgresql+psycopg"
            else:
                scheme = prefix
        else:
            remainder = raw_url

        # Safely encode credentials if password contains special characters
        import urllib.parse
        if "@" in remainder:
            userinfo, host_part = remainder.rsplit("@", 1)
            if ":" in userinfo:
                user, password = userinfo.split(":", 1)
                clean_pw = urllib.parse.unquote(password)
                encoded_pw = urllib.parse.quote_plus(clean_pw)
                userinfo = f"{user}:{encoded_pw}"
            return f"{scheme}://{userinfo}@{host_part}"

        return f"{scheme}://{remainder}"


settings = Settings()

