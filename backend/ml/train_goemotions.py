"""
Reproducible GoEmotions Multi-Label Emotion Classifier Training Pipeline.

Trains on the official Train / Validation / Test sheets of GoEmotions_dataset.xlsx
(no re-splitting / zero leakage). Evaluates strictly on the held-out Test split,
tunes per-label thresholds ONLY on Validation, performs basic regex PII scrubbing,
and never stores raw Reddit comments inside model artifacts or logs.

Usage:
    python ml/train_goemotions.py --data "<path-to-GoEmotions_dataset.xlsx>"
"""

from __future__ import annotations

import argparse
import json
import re
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score, precision_score, recall_score
from sklearn.multiclass import OneVsRestClassifier
from sklearn.pipeline import FeatureUnion
from sklearn.preprocessing import MultiLabelBinarizer

# Mapping from the 28 GoEmotions classes to MoodMate's student-friendly categories.
# IMPORTANT: GoEmotions has NO "anxiety" class; we transparently map "nervousness"
# (and note its overlap with "fear") rather than pretending an exact label exists.
GOEMOTIONS_TO_MOODMATE: dict[str, str] = {
    "joy": "Happiness",
    "amusement": "Happiness",
    "love": "Happiness",
    "optimism": "Happiness",
    "pride": "Happiness",
    "excitement": "Excitement",
    "gratitude": "Gratitude",
    "admiration": "Gratitude",
    "caring": "Gratitude",
    "relief": "Relief",
    "sadness": "Sadness",
    "grief": "Sadness",
    "remorse": "Remorse",
    "disappointment": "Disappointment",
    "anger": "Anger",
    "disgust": "Anger",
    "annoyance": "Frustration",
    "disapproval": "Frustration",
    "fear": "Fear",
    "nervousness": "Anxiety",
    "embarrassment": "Embarrassment",
    "confusion": "Stress",
    "curiosity": "Curiosity",
    "surprise": "Surprise",
    "desire": "Excitement",
    "approval": "Neutral",
    "realization": "Neutral",
    "neutral": "Neutral",
}

URL_RE = re.compile(r"https?://\S+|www\.\S+", re.IGNORECASE)
REDDIT_USER_RE = re.compile(r"(?:^|\s)/?u/[A-Za-z0-9_-]+", re.IGNORECASE)
REDDIT_SUB_RE = re.compile(r"(?:^|\s)/?r/[A-Za-z0-9_-]+", re.IGNORECASE)
EMAIL_RE = re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.-]+\b")
WHITESPACE_RE = re.compile(r"\s+")


def clean_text(text: str) -> str:
    """Basic PII/noise scrub suitable for both training and inference."""
    if not isinstance(text, str):
        return ""
    s = text.replace("[NAME]", " someone ").replace("[RELIGION]", " group ")
    s = URL_RE.sub(" ", s)
    s = EMAIL_RE.sub(" ", s)
    s = REDDIT_USER_RE.sub(" ", s)
    s = REDDIT_SUB_RE.sub(" ", s)
    s = WHITESPACE_RE.sub(" ", s).strip()
    return s


def parse_label_ids(raw: object) -> list[int]:
    if raw is None or (isinstance(raw, float) and np.isnan(raw)):
        return []
    parts = [p.strip() for p in str(raw).split(",") if p.strip() != ""]
    out: list[int] = []
    for p in parts:
        try:
            out.append(int(float(p)))
        except ValueError:
            continue
    return sorted(set(out))


def count_pii_signals(series: pd.Series) -> dict[str, int]:
    """Count PII/Reddit patterns without printing any offensive comment text."""
    return {
        "rows_with_reddit_handles": int(series.fillna("").astype(str).str.contains(REDDIT_USER_RE).sum()),
        "rows_with_urls": int(series.fillna("").astype(str).str.contains(URL_RE).sum()),
        "rows_with_emails": int(series.fillna("").astype(str).str.contains(EMAIL_RE).sum()),
        "rows_with_name_placeholder": int(series.fillna("").astype(str).str.contains(r"\[NAME\]", regex=True).sum()),
    }


def tune_thresholds(y_val: np.ndarray, probs_val: np.ndarray, label_names: list[str]) -> dict[str, float]:
    """Select per-class probability threshold on Validation to maximize per-class F1."""
    grid = np.linspace(0.20, 0.80, 13)
    thresholds: dict[str, float] = {}
    for i, name in enumerate(label_names):
        col_y = y_val[:, i]
        col_p = probs_val[:, i]
        if col_y.sum() == 0:
            thresholds[name] = 0.5
            continue
        best_t = 0.5
        best_f1 = -1.0
        for t in grid:
            preds = (col_p >= t).astype(int)
            score = f1_score(col_y, preds, zero_division=0)
            if score > best_f1:
                best_f1 = score
                best_t = float(round(t, 2))
        thresholds[name] = best_t
    return thresholds


def main() -> None:
    parser = argparse.ArgumentParser(description="Train GoEmotions classifier for MoodMate.")
    parser.add_argument("--data", required=True, help="Path to GoEmotions_dataset.xlsx")
    parser.add_argument(
        "--output-dir",
        default=str(Path(__file__).resolve().parent / "model_artifacts"),
        help="Directory to write model.joblib and metrics.json",
    )
    args = parser.parse_args()

    data_path = Path(args.data)
    if not data_path.exists():
        raise FileNotFoundError(f"Dataset not found: {data_path}")

    out_dir = Path(args.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    print(f"Loading GoEmotions workbook from: {data_path}")
    emotions_df = pd.read_excel(data_path, sheet_name="Emotions")
    train_df = pd.read_excel(data_path, sheet_name="Train")
    val_df = pd.read_excel(data_path, sheet_name="Validation")
    test_df = pd.read_excel(data_path, sheet_name="Test")

    emotions_df = emotions_df.sort_values("ID").reset_index(drop=True)
    label_ids = emotions_df["ID"].astype(int).tolist()
    label_names = emotions_df["Emotion"].astype(str).tolist()
    id_to_name = dict(zip(label_ids, label_names))

    # Audit PII counts before scrubbing (counts only — zero raw comment printing)
    raw_pii_audit = {
        "train": count_pii_signals(train_df["Text"]),
        "validation": count_pii_signals(val_df["Text"]),
        "test": count_pii_signals(test_df["Text"]),
    }
    print("PII/pattern audit (before scrub):", json.dumps(raw_pii_audit))

    X_train = train_df["Text"].map(clean_text).tolist()
    X_val = val_df["Text"].map(clean_text).tolist()
    X_test = test_df["Text"].map(clean_text).tolist()

    mlb = MultiLabelBinarizer(classes=label_ids)
    y_train = mlb.fit_transform(train_df["Emotion IDs"].map(parse_label_ids))
    y_val = mlb.transform(val_df["Emotion IDs"].map(parse_label_ids))
    y_test = mlb.transform(test_df["Emotion IDs"].map(parse_label_ids))

    # Feature pipeline: word n-grams + char_wb n-grams for short student text robustness
    print("Vectorizing text (word + char_wb TF-IDF)...", flush=True)
    vectorizer = FeatureUnion(
        [
            (
                "word",
                TfidfVectorizer(
                    ngram_range=(1, 2),
                    min_df=3,
                    max_features=30000,
                    sublinear_tf=True,
                    strip_accents="unicode",
                ),
            ),
            (
                "char",
                TfidfVectorizer(
                    analyzer="char_wb",
                    ngram_range=(3, 5),
                    min_df=15,
                    max_features=20000,
                    sublinear_tf=True,
                ),
            ),
        ]
    )

    X_train_vec = vectorizer.fit_transform(X_train)
    X_val_vec = vectorizer.transform(X_val)
    X_test_vec = vectorizer.transform(X_test)
    print(f"Feature matrix shape: train={X_train_vec.shape}, val={X_val_vec.shape}, test={X_test_vec.shape}", flush=True)

    print("Training OneVsRest LogisticRegression (balanced, lbfgs)...", flush=True)
    clf = OneVsRestClassifier(
        LogisticRegression(
            alpha=0.5,
            max_iter=300,
            class_weight="balanced",
            solver="lbfgs",
            random_state=42,
        ),
        n_jobs=1,
    )
    clf.fit(X_train_vec, y_train)

    print("Tuning per-label decision thresholds on Validation split...", flush=True)
    val_probs = clf.predict_proba(X_val_vec)
    thresholds = tune_thresholds(y_val, val_probs, label_names)
    threshold_vec = np.array([thresholds[name] for name in label_names], dtype=float)

    print("Evaluating strictly on held-out Test split...")
    test_probs = clf.predict_proba(X_test_vec)
    test_preds = (test_probs >= threshold_vec).astype(int)

    # Ensure every row gets at least a top-1 prediction only for top-k ranking metrics,
    # while reporting exact thresholded multi-label precision/recall/F1.
    top1_hits = 0
    top3_hits = 0
    for i in range(y_test.shape[0]):
        true_indices = set(np.where(y_test[i] == 1)[0])
        if not true_indices:
            continue
        order = np.argsort(test_probs[i])[::-1]
        if int(order[0]) in true_indices:
            top1_hits += 1
        if any(int(idx) in true_indices for idx in order[:3]):
            top3_hits += 1
    non_empty = int((y_test.sum(axis=1) > 0).sum())

    per_class = []
    for i, name in enumerate(label_names):
        p = precision_score(y_test[:, i], test_preds[:, i], zero_division=0)
        r = recall_score(y_test[:, i], test_preds[:, i], zero_division=0)
        f1 = f1_score(y_test[:, i], test_preds[:, i], zero_division=0)
        per_class.append(
            {
                "id": int(label_ids[i]),
                "emotion": name,
                "moodmate_category": GOEMOTIONS_TO_MOODMATE.get(name, "Neutral"),
                "test_support": int(y_test[:, i].sum()),
                "threshold": thresholds[name],
                "precision": round(float(p), 4),
                "recall": round(float(r), 4),
                "f1": round(float(f1), 4),
            }
        )

    metrics = {
        "model_name": "GoEmotions TF-IDF (word+char_wb) + OneVsRest LogisticRegression",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset_source": "https://github.com/google-research/google-research/tree/master/goemotions",
        "dataset_splits": {
            "train_rows": int(len(train_df)),
            "validation_rows": int(len(val_df)),
            "test_rows": int(len(test_df)),
            "num_labels": int(len(label_names)),
        },
        "pii_audit_pre_scrub": raw_pii_audit,
        "test_metrics": {
            "micro_precision": round(float(precision_score(y_test, test_preds, average="micro", zero_division=0)), 4),
            "micro_recall": round(float(recall_score(y_test, test_preds, average="micro", zero_division=0)), 4),
            "micro_f1": round(float(f1_score(y_test, test_preds, average="micro", zero_division=0)), 4),
            "macro_precision": round(float(precision_score(y_test, test_preds, average="macro", zero_division=0)), 4),
            "macro_recall": round(float(recall_score(y_test, test_preds, average="macro", zero_division=0)), 4),
            "macro_f1": round(float(f1_score(y_test, test_preds, average="macro", zero_division=0)), 4),
            "weighted_f1": round(float(f1_score(y_test, test_preds, average="weighted", zero_division=0)), 4),
            "top1_hit_rate": round(top1_hits / max(non_empty, 1), 4),
            "top3_hit_rate": round(top3_hits / max(non_empty, 1), 4),
        },
        "per_class": per_class,
        "label_mapping": GOEMOTIONS_TO_MOODMATE,
        "limitations": [
            "Trained on adult English Reddit comments (GoEmotions), not student journal entries; sarcasm and domain mismatch reduce real-world accuracy.",
            "GoEmotions does not include an 'anxiety' label; MoodMate maps 'nervousness' (very small support: 23 test rows) to Anxiety as a best-effort educational suggestion.",
            "Rare classes such as grief, relief, pride, and nervousness have very small test support, so their F1 scores carry high variance.",
            "Predictions are educational suggestions only, never measurements of internal state or medical/clinical diagnoses.",
        ],
    }

    artifact = {
        "vectorizer": vectorizer,
        "classifier": clf,
        "label_ids": label_ids,
        "label_names": label_names,
        "id_to_name": id_to_name,
        "thresholds": thresholds,
        "moodmate_mapping": GOEMOTIONS_TO_MOODMATE,
        "trained_at": metrics["trained_at"],
    }

    model_path = out_dir / "model.joblib"
    metrics_path = out_dir / "metrics.json"
    joblib.dump(artifact, model_path, compress=3)
    metrics_path.write_text(json.dumps(metrics, indent=2), encoding="utf-8")

    print("\n=== Test Set Evaluation Summary ===")
    print(json.dumps(metrics["test_metrics"], indent=2))
    print(f"\nSaved model artifact -> {model_path}")
    print(f"Saved evaluation metrics -> {metrics_path}")


if __name__ == "__main__":
    main()
