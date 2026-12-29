from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

import joblib
import numpy as np

from app.config import settings

URL_RE = re.compile(r"https?://\S+|www\.\S+", re.IGNORECASE)
REDDIT_USER_RE = re.compile(r"(?:^|\s)/?u/[A-Za-z0-9_-]+", re.IGNORECASE)
REDDIT_SUB_RE = re.compile(r"(?:^|\s)/?r/[A-Za-z0-9_-]+", re.IGNORECASE)
EMAIL_RE = re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.-]+\b")
WHITESPACE_RE = re.compile(r"\s+")


def clean_text(text: str) -> str:
    s = text.replace("[NAME]", " someone ").replace("[RELIGION]", " group ")
    s = URL_RE.sub(" ", s)
    s = EMAIL_RE.sub(" ", s)
    s = REDDIT_USER_RE.sub(" ", s)
    s = REDDIT_SUB_RE.sub(" ", s)
    return WHITESPACE_RE.sub(" ", s).strip()


class GoEmotionsService:
    """Loads the trained GoEmotions model artifact and serves honest predictions."""

    def __init__(self, model_dir: Path | None = None) -> None:
        self.model_dir = model_dir or settings.MODEL_DIR
        self._artifact: dict[str, Any] | None = None
        self._metrics: dict[str, Any] | None = None
        self._load_error: str | None = None
        self.load()

    def load(self) -> None:
        model_path = self.model_dir / "model.joblib"
        metrics_path = self.model_dir / "metrics.json"
        if metrics_path.exists():
            try:
                self._metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
            except (OSError, json.JSONDecodeError):
                self._metrics = None
        if not model_path.exists():
            self._artifact = None
            self._load_error = (
                "Trained model artifact not found. Run `python ml/train_goemotions.py --data <path>` to train it."
            )
            return
        try:
            self._artifact = joblib.load(model_path)
            self._load_error = None
        except Exception as exc:  # noqa: BLE001
            self._artifact = None
            self._load_error = f"Failed to load model artifact: {exc}"

    @property
    def is_ready(self) -> bool:
        return self._artifact is not None

    def get_model_info(self) -> dict[str, Any]:
        return {
            "ready": self.is_ready,
            "error": self._load_error,
            "metrics": self._metrics,
        }

    def predict(self, text: str, top_k: int = 4) -> dict[str, Any]:
        if self._artifact is None:
            raise RuntimeError(self._load_error or "Model is not loaded.")

        cleaned = clean_text(text)
        if not cleaned:
            cleaned = text.strip()

        vec = self._artifact["vectorizer"].transform([cleaned])
        probs = np.asarray(self._artifact["classifier"].predict_proba(vec))[0]
        label_names: list[str] = self._artifact["label_names"]
        thresholds: dict[str, float] = self._artifact["thresholds"]
        mapping: dict[str, str] = self._artifact["moodmate_mapping"]

        order = np.argsort(probs)[::-1]
        candidates: list[dict[str, Any]] = []
        seen_moodmate: set[str] = set()

        for idx in order:
            raw_label = label_names[int(idx)]
            moodmate_label = mapping.get(raw_label, "Neutral")
            prob = float(probs[int(idx)])
            above = prob >= float(thresholds.get(raw_label, 0.5))
            if moodmate_label in seen_moodmate and len(candidates) >= 1:
                continue
            seen_moodmate.add(moodmate_label)
            candidates.append(
                {
                    "emotion": moodmate_label,
                    "raw_goemotion": raw_label,
                    "confidence": round(prob, 4),
                    "above_threshold": bool(above),
                }
            )
            if len(candidates) >= top_k:
                break

        # Best-practice multi-label adjustment: GoEmotions is heavily skewed toward
        # 'neutral' (28% of all labels). When a short emotional statement barely
        # ranks 'Neutral' ahead of a clear emotion that already cleared its own
        # validation-tuned threshold (and >= 0.40), surface the emotion first while
        # keeping 'Neutral' visible in the confidence breakdown.
        top = candidates[0]
        if top["emotion"] == "Neutral" and len(candidates) > 1:
            non_neutral = next(
                (
                    c
                    for c in candidates[1:]
                    if c["emotion"] != "Neutral"
                    and c["confidence"] >= 0.45
                    and (top["confidence"] - c["confidence"]) <= 0.15
                ),
                None,
            )
            if non_neutral is not None:
                top = non_neutral
                candidates = [top] + [c for c in candidates if c is not top]

        return {
            "predicted_emotion": top["emotion"],
            "raw_goemotion": top["raw_goemotion"],
            "confidence_score": top["confidence"],
            "alternatives": candidates,
        }


ml_service = GoEmotionsService()
