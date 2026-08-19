"""
Peblo TV Mini — Application configuration via environment variables.
"""
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql+asyncpg://${POSTGRES_USER:-peblo}:${POSTGRES_PASSWORD:-peblo}@db:5432/${POSTGRES_DB:-peblotv}"

    # Auth tokens
    EDITOR_TOKEN: str = "editor-dev-token"
    ADMIN_TOKEN: str = "admin-dev-token"

    # Storage
    STORAGE_BACKEND: str = "local"  # "local" or "r2"
    STORAGE_PATH: str = "/app/storage"

    # R2 (Cloudflare) — only used when STORAGE_BACKEND=r2
    R2_ACCOUNT_ID: Optional[str] = None
    R2_ACCESS_KEY_ID: Optional[str] = None
    R2_SECRET_ACCESS_KEY: Optional[str] = None
    R2_BUCKET: Optional[str] = None
    R2_ENDPOINT_URL: Optional[str] = None

    # API
    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000
    CORS_ORIGINS: str = "http://localhost:3000,http://localhost:3001"

    # Catalogue
    CATALOGUE_FILENAME: str = "catalogue_current.json"

    model_config = {"env_file": ".env", "extra": "ignore"}


settings = Settings()
