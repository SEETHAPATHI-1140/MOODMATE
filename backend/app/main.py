from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.audio_service import audio_service
from app.config import settings
from app.database import Base, engine, ensure_user_profile_columns
from app.ml_service import ml_service
from app.routers import audio, auth, emotions, journal, learning, management, progress

# Create database tables cleanly and add new profile columns safely for existing DBs
Base.metadata.create_all(bind=engine)
ensure_user_profile_columns()

app = FastAPI(
    title="MoodMate API",
    description=(
        "Emotional Awareness Learning Platform API powered by GoEmotions ML. "
        "Educational tool only—not a medical or diagnostic service."
    ),
    version=settings.APP_VERSION,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


app.include_router(auth.router)
app.include_router(emotions.router)
app.include_router(audio.router)
app.include_router(learning.router)
app.include_router(management.router)
app.include_router(journal.router)
app.include_router(progress.router)


@app.get("/api/health", tags=["Health"])
def health_check() -> dict:
    return {
        "status": "ok",
        "version": settings.APP_VERSION,
        "ml_model_ready": ml_service.is_ready,
        "audio_model_ready": audio_service.is_ready,
    }
