from __future__ import annotations

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.audio_service import audio_service
from app.auth import get_current_user
from app.content import find_emotion_for_label
from app.models import User
from app.reply_engine import generate_reply

router = APIRouter(prefix="/api/audio", tags=["Audio Emotion Detection"])

MAX_WAV_BYTES = 15 * 1024 * 1024  # 15 MB


@router.get("/model-info")
def get_audio_model_info() -> dict:
    """Public model card exposing real actor-independent RAVDESS/CREMA-D Test metrics."""
    return audio_service.get_model_info()


@router.post("/predict")
async def predict_audio_emotion(
    file: UploadFile = File(...),
    _current_user: User = Depends(get_current_user),
) -> dict:
    """
    Processes an uploaded PCM .wav voice clip strictly IN MEMORY (never saved to disk)
    and returns vocal-tone emotion estimates + MoodMate educational reply.
    """
    if not audio_service.is_ready:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Audio emotion model is not trained yet.",
        )

    raw = await file.read()
    if len(raw) == 0:
        raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")
    if len(raw) > MAX_WAV_BYTES:
        raise HTTPException(status_code=413, detail="Audio file too large (max 15 MB).")
    if len(raw) < 44 or raw[:4] != b"RIFF" or raw[8:12] != b"WAVE":
        raise HTTPException(
            status_code=400,
            detail="Please upload a standard PCM .wav audio file (or use the built-in Record button).",
        )

    try:
        result = audio_service.predict_wav(raw, top_k=5)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    summary = result["acoustic_summary"]
    tone_note = (
        f"Your voice clip ({summary['duration_seconds']}s) had {summary['energy_level']} energy"
        + (f" and an estimated pitch around {summary['pitch_mean_hz']} Hz." if summary.get("pitch_mean_hz") else ".")
    )

    reply = generate_reply(
        text=f"vocal tone analysis {result['predicted_audio_emotion']}",
        emotion=result["predicted_emotion"],
        alternatives=[
            {"emotion": c["emotion"], "confidence": c["confidence"]}
            for c in result["alternatives"]
        ],
    )
    info = find_emotion_for_label(result["predicted_emotion"])

    return {
        **result,
        "tone_summary_text": tone_note,
        "notice": (
            "Vocal-tone predictions come from a model trained on studio-acted RAVDESS speech. "
            "Noise, accents, and everyday speech affect accuracy—treat this as an educational hint, not a diagnosis. "
            "Your audio clip is processed in memory only and never saved."
        ),
        "related_emotion_id": info["id"] if info else None,
        "reply": reply,
    }
