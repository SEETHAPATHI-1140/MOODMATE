from __future__ import annotations

import os
import secrets
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def _resolve_model_dir() -> Path:
    raw = os.getenv("MODEL_DIR", "")
    if not raw:
        return (BASE_DIR / "ml" / "model_artifacts").resolve()
    candidate = Path(raw)
    return candidate.resolve() if candidate.is_absolute() else (BASE_DIR / candidate).resolve()


def _resolve_database_url() -> str:
    raw = os.getenv("DATABASE_URL", "").strip()
    if not raw:
        return f"sqlite:///{(BASE_DIR / 'moodmate.db').as_posix()}"
    if raw.startswith("sqlite:///./"):
        rel = raw.removeprefix("sqlite:///./")
        return f"sqlite:///{(BASE_DIR / rel).as_posix()}"
    # Normalize hosted Postgres URLs (Neon / Supabase / Render) for psycopg v3
    if raw.startswith("postgres://"):
        return "postgresql+psycopg://" + raw.removeprefix("postgres://")
    if raw.startswith("postgresql://"):
        return "postgresql+psycopg://" + raw.removeprefix("postgresql://")
    return raw


class Settings:
    """Application configuration loaded from environment variables."""

    SECRET_KEY: str = os.getenv("SECRET_KEY") or secrets.token_urlsafe(48)
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "10080"))
    DATABASE_URL: str = _resolve_database_url()
    CORS_ORIGINS: list[str] = [
        o.strip()
        for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
        if o.strip()
    ]
    MODEL_DIR: Path = _resolve_model_dir()
    SHOW_DEV_RESET_TOKEN: bool = os.getenv("SHOW_DEV_RESET_TOKEN", "true").lower() == "true"
    APP_VERSION: str = "1.0.0"


settings = Settings()
