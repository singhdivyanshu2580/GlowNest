import os
import secrets
from pathlib import Path
from urllib.parse import quote_plus

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env")


def _build_mysql_uri() -> str:
    """Build SQLAlchemy MySQL URI from environment variables."""
    explicit_url = os.environ.get("DATABASE_URL")
    if explicit_url:
        return explicit_url

    host = os.environ.get("DB_HOST", "localhost")
    port = os.environ.get("DB_PORT", "3306")
    name = os.environ.get("DB_NAME", "glownest_db")
    user = os.environ.get("DB_USER", "root")
    password = quote_plus(os.environ.get("DB_PASSWORD", ""))

    if password:
        return f"mysql+pymysql://{user}:{password}@{host}:{port}/{name}?charset=utf8mb4"
    return f"mysql+pymysql://{user}@{host}:{port}/{name}?charset=utf8mb4"


def _parse_bool(value: str | None, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _parse_origins(raw: str | None) -> list[str]:
    if not raw:
        return ["http://localhost:5173", "http://127.0.0.1:5173"]
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


_DEFAULT_DB_URI = _build_mysql_uri()
_DEFAULT_ENGINE_OPTIONS: dict = {
    "pool_pre_ping": True,
    "pool_recycle": 280,
}
if _DEFAULT_DB_URI.startswith("mysql"):
    _DEFAULT_ENGINE_OPTIONS["connect_args"] = {"connect_timeout": 5}


class BaseConfig:
    """Shared Flask configuration loaded from environment variables."""

    SECRET_KEY = os.environ.get("SECRET_KEY")
    SQLALCHEMY_DATABASE_URI = _DEFAULT_DB_URI
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = _DEFAULT_ENGINE_OPTIONS

    # Cookie & Server-Side Session Settings
    SESSION_COOKIE_NAME = os.environ.get("SESSION_COOKIE_NAME", "glownest_session")
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = os.environ.get("SESSION_COOKIE_SAMESITE", "Lax")
    SESSION_COOKIE_SECURE = _parse_bool(os.environ.get("SESSION_COOKIE_SECURE"), False)
    SESSION_LIFETIME_SECONDS = int(os.environ.get("SESSION_LIFETIME_SECONDS", "86400"))

    # CSRF Cookie Settings
    CSRF_COOKIE_NAME = os.environ.get("CSRF_COOKIE_NAME", "glownest_csrf")
    CSRF_TOKEN_MAX_AGE = int(os.environ.get("CSRF_TOKEN_MAX_AGE", "86400"))

    # CORS Settings (strictly restricted to configured frontend origins)
    CORS_ORIGINS = _parse_origins(os.environ.get("CORS_ORIGINS"))

    # Rate Limiting
    RATELIMIT_ENABLED = _parse_bool(os.environ.get("RATELIMIT_ENABLED"), True)
    RATELIMIT_HEADERS_ENABLED = True
    RATELIMIT_SIGNUP = os.environ.get("RATELIMIT_SIGNUP", "5 per minute")
    RATELIMIT_LOGIN = os.environ.get("RATELIMIT_LOGIN", "10 per minute")


class DevelopmentConfig(BaseConfig):
    """Local development configuration."""

    DEBUG = True
    # Ephemeral secret fallback only for local development when .env is not yet created
    SECRET_KEY = os.environ.get("SECRET_KEY") or secrets.token_hex(32)


class ProductionConfig(BaseConfig):
    """Production configuration enforcing HTTPS cookies and explicit SECRET_KEY."""

    DEBUG = False
    SESSION_COOKIE_SECURE = _parse_bool(os.environ.get("SESSION_COOKIE_SECURE"), True)


class TestingConfig(BaseConfig):
    """Isolated test configuration."""

    TESTING = True
    DEBUG = False
    SECRET_KEY = os.environ.get("SECRET_KEY") or "test-ephemeral-secret-key-for-pytest-only"
    SQLALCHEMY_DATABASE_URI = os.environ.get("TEST_DATABASE_URL", "sqlite:///:memory:")
    SQLALCHEMY_ENGINE_OPTIONS = {}
    SESSION_COOKIE_SECURE = False
    RATELIMIT_ENABLED = False


CONFIG_MAP = {
    "development": DevelopmentConfig,
    "production": ProductionConfig,
    "testing": TestingConfig,
}
