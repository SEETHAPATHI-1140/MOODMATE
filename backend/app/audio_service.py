from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import joblib
import numpy as np

from app.audio_features import extract_features_and_summary
from app.config import settings


class AudioEmotionService:
    """Serves Speech Emotion Recognition predictions from the trained RAVDESS/CREMA-D model."""

    def __init__(self, model_dir: Path | None = None) -> None:
        self.model_dir = model_dir or settings.MODEL_DIR
        self._artifact: dict[str, Any] | None = None
        self._metrics: dict[str, Any] | None = None
        self._load_error: str | None = None
        self.load()

    def load(self) -> None:
        model_path = self.model_dir / "audio_model.joblib"
        metrics_path = self.model_dir / "audio_metrics.json"
        if metrics_path.exists():
            try:
                self._metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
            except (OSError, json.JSONDecodeError):
                self._metrics = None
        if not model_path.exists():
            self._artifact = None
            self._load_error = (
                "Audio emotion model not trained yet. Run `python ml/train_audio_emotion.py --ravdess-zip <path>`."
            )
            return
        try:
            self._artifact = joblib.load(model_path)
            self._load_error = None
        except Exception as exc:  # noqa: BLE001
            self._artifact = None
            self._load_error = f"Failed to load audio model: {exc}"

    @property
    def is_ready(self) -> bool:
        return self._artifact is not None

    def get_model_info(self) -> dict[str, Any]:
        return {
            "ready": self.is_ready,
            "error": self._load_error,
            "metrics": self._metrics,
        }

    def predict_wav(self, wav_bytes: bytes, top_k: int = 5) -> dict[str, Any]:
        if self._artifact is None:
            raise RuntimeError(self._load_error or "Audio model is not loaded.")

        feat, acoustic_summary = extract_features_and_summary(wav_bytes)
        pipeline = self._artifact["pipeline"]
        classes: list[str] = self._artifact["classes"]
        mapping: dict[str, str] = self._artifact["moodmate_mapping"]

        probs = np.asarray(pipeline.predict_proba(feat.reshape(1, -1)))[0]
        order = np.argsort(probs)[::-1]

        candidates = []
        for idx in order[:top_k]:
            raw_lbl = classes[int(idx)]
            candidates.append(
                {
                    "audio_emotion": raw_lbl,
                    "emotion": mapping.get(raw_lbl, "Neutral / Calm"),
                    "confidence": round(float(probs[int(idx)]), 4),
                }
            )

        top = candidates[0]
        return {
            "predicted_audio_emotion": top["audio_emotion"],
            "predicted_emotion": top["emotion"],
            "confidence_score": top["confidence"],
            "alternatives": candidates,
            "acoustic_summary": acoustic_summary,
        }


audio_service = AudioEmotionService()
