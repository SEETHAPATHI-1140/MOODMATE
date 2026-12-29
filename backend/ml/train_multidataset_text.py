"""
Multi-Dataset Text Emotion Classifier Trainer for MoodMate.

Combines three public emotion datasets while keeping held-out official Test splits
100% untouched (zero leakage) for honest BEFORE vs. AFTER evaluation:
1. Google GoEmotions (43,410 train / 5,426 val / 5,427 test; 28 labels)
2. dair-ai/emotion (16,000 train / 2,000 val / 2,000 test; 6 everyday personal labels)
3. cardiffnlp/tweeteval emotion (3,257 train / 374 val / 1,421 test; 4 short expressive labels)

Preserves the exact same model.joblib + metrics.json contract expected by ml_service.py.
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
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
from sklearn.multiclass import OneVsRestClassifier
from sklearn.pipeline import FeatureUnion
from sklearn.preprocessing import MultiLabelBinarizer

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

DAIR_LABEL_MAP = {0: "sadness", 1: "joy", 2: "love", 3: "anger", 4: "fear", 5: "surprise"}
TWEETEVAL_LABEL_MAP = {0: "anger", 1: "joy", 2: "optimism", 3: "sadness"}

URL_RE = re.compile(r"https?://\S+|www\.\S+", re.IGNORECASE)
REDDIT_USER_RE = re.compile(r"(?:^|\s)/?u/[A-Za-z0-9_-]+", re.IGNORECASE)
REDDIT_SUB_RE = re.compile(r"(?:^|\s)/?r/[A-Za-z0-9_-]+", re.IGNORECASE)
MENTION_RE = re.compile(r"@[A-Za-z0-9_]+")
EMAIL_RE = re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.-]+\b")
WHITESPACE_RE = re.compile(r"\s+")


def clean_text(text: str) -> str:
    if not isinstance(text, str):
        return ""
    s = text.replace("[NAME]", " someone ").replace("[RELIGION]", " group ")
    s = URL_RE.sub(" ", s)
    s = EMAIL_RE.sub(" ", s)
    s = REDDIT_USER_RE.sub(" ", s)
    s = REDDIT_SUB_RE.sub(" ", s)
    s = MENTION_RE.sub(" ", s)
    return WHITESPACE_RE.sub(" ", s).strip()


def parse_label_ids(raw: object) -> list[int]:
    if raw is None or (isinstance(raw, float) and np.isnan(raw)):
        return []
    out = []
    for p in str(raw).split(","):
        p = p.strip()
        if not p:
            continue
        try:
            out.append(int(float(p)))
        except ValueError:
            continue
    return sorted(set(out))


def tune_thresholds(y_val: np.ndarray, probs_val: np.ndarray, label_names: list[str]) -> dict[str, float]:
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
            score = f1_score(col_y, (col_p >= t).astype(int), zero_division=0)
            if score > best_f1:
                best_f1 = score
                best_t = float(round(t, 2))
        thresholds[name] = best_t
    return thresholds


def load_tweeteval(te_dir: Path, split: str, name_to_id: dict[str, int]) -> tuple[list[str], list[list[int]]]:
    txt_path = te_dir / f"{split}_text.txt"
    lbl_path = te_dir / f"{split}_labels.txt"
    if not txt_path.exists() or not lbl_path.exists():
        return [], []
    texts = [clean_text(line) for line in txt_path.read_text(encoding="utf-8").splitlines()]
    raw_labels = [line.strip() for line in lbl_path.read_text(encoding="utf-8").splitlines()]
    out_x, out_y = [], []
    for t, rl in zip(texts, raw_labels):
        if not t or not rl.isdigit():
            continue
        emo_name = TWEETEVAL_LABEL_MAP.get(int(rl))
        if emo_name and emo_name in name_to_id:
            out_x.append(t)
            out_y.append([name_to_id[emo_name]])
    return out_x, out_y


def load_dair(da_dir: Path, split: str, name_to_id: dict[str, int]) -> tuple[list[str], list[list[int]]]:
    pq_path = da_dir / f"{split}.parquet"
    if not pq_path.exists():
        return [], []
    df = pd.read_parquet(pq_path)
    out_x, out_y = [], []
    for text, lbl in zip(df["text"].tolist(), df["label"].tolist()):
        cleaned = clean_text(text)
        emo_name = DAIR_LABEL_MAP.get(int(lbl))
        if cleaned and emo_name and emo_name in name_to_id:
            out_x.append(cleaned)
            out_y.append([name_to_id[emo_name]])
    return out_x, out_y


def main() -> None:
    parser = argparse.ArgumentParser(description="Train multi-dataset emotion model for MoodMate.")
    parser.add_argument("--goemotions", required=True, help="Path to GoEmotions_dataset.xlsx")
    parser.add_argument("--dair-dir", required=True, help="Path to dair-ai/emotion parquet folder")
    parser.add_argument("--tweeteval-dir", required=True, help="Path to cardiffnlp/tweeteval emotion folder")
    parser.add_argument(
        "--output-dir",
        default=str(Path(__file__).resolve().parent / "model_artifacts"),
    )
    args = parser.parse_args()

    out_dir = Path(args.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    print("Loading GoEmotions...", flush=True)
    emotions_df = pd.read_excel(args.goemotions, sheet_name="Emotions").sort_values("ID").reset_index(drop=True)
    go_train = pd.read_excel(args.goemotions, sheet_name="Train")
    go_val = pd.read_excel(args.goemotions, sheet_name="Validation")
    go_test = pd.read_excel(args.goemotions, sheet_name="Test")

    label_ids = emotions_df["ID"].astype(int).tolist()
    label_names = emotions_df["Emotion"].astype(str).tolist()
    id_to_name = dict(zip(label_ids, label_names))
    name_to_id = {n: i for i, n in zip(label_ids, label_names)}

    X_go_tr = go_train["Text"].map(clean_text).tolist()
    y_go_tr = go_train["Emotion IDs"].map(parse_label_ids).tolist()
    X_go_va = go_val["Text"].map(clean_text).tolist()
    y_go_va = go_val["Emotion IDs"].map(parse_label_ids).tolist()
    X_go_te = go_test["Text"].map(clean_text).tolist()
    y_go_te = go_test["Emotion IDs"].map(parse_label_ids).tolist()

    print("Loading dair-ai/emotion & TweetEval...", flush=True)
    da_dir = Path(args.dair_dir)
    te_dir = Path(args.tweeteval_dir)
    X_da_tr, y_da_tr = load_dair(da_dir, "train", name_to_id)
    X_da_va, y_da_va = load_dair(da_dir, "validation", name_to_id)
    X_da_te, y_da_te = load_dair(da_dir, "test", name_to_id)

    X_te_tr, y_te_tr = load_tweeteval(te_dir, "train", name_to_id)
    X_te_va, y_te_va = load_tweeteval(te_dir, "val", name_to_id)
    X_te_te, y_te_te = load_tweeteval(te_dir, "test", name_to_id)

    X_train_all = X_go_tr + X_da_tr + X_te_tr
    y_train_all = y_go_tr + y_da_tr + y_te_tr
    print(
        f"Combined training rows -> {len(X_train_all)} "
        f"(GoEmotions={len(X_go_tr)}, dair-ai={len(X_da_tr)}, TweetEval={len(X_te_tr)})",
        flush=True,
    )

    mlb = MultiLabelBinarizer(classes=label_ids)
    Y_train = mlb.fit_transform(y_train_all)
    Y_go_val = mlb.transform(y_go_va)
    Y_go_test = mlb.transform(y_go_te)

    # Slightly richer TF-IDF vocabulary across the 3-dataset corpus
    print("Vectorizing combined corpus (word 1-2 + char_wb 3-5)...", flush=True)
    vectorizer = FeatureUnion(
        [
            (
                "word",
                TfidfVectorizer(
                    ngram_range=(1, 2),
                    min_df=2,
                    max_features=45000,
                    sublinear_tf=True,
                    strip_accents="unicode",
                ),
            ),
            (
                "char",
                TfidfVectorizer(
                    analyzer="char_wb",
                    ngram_range=(3, 5),
                    min_df=12,
                    max_features=25000,
                    sublinear_tf=True,
                ),
            ),
        ]
    )

    Xtr_vec = vectorizer.fit_transform(X_train_all)
    Xva_go_vec = vectorizer.transform(X_go_va)
    Xte_go_vec = vectorizer.transform(X_go_te)
    print(f"Feature shape: {Xtr_vec.shape}", flush=True)

    print("Training OneVsRest LogisticRegression (balanced, lbfgs, alpha=0.4)...", flush=True)
    clf = OneVsRestClassifier(
        LogisticRegression(
            alpha=0.4,
            max_iter=350,
            class_weight="balanced",
            solver="lbfgs",
            random_state=42,
        ),
        n_jobs=1,
    )
    clf.fit(Xtr_vec, Y_train)

    print("Tuning per-label thresholds on GoEmotions Validation...", flush=True)
    val_probs = clf.predict_proba(Xva_go_vec)
    thresholds = tune_thresholds(Y_go_val, val_probs, label_names)
    t_vec = np.array([thresholds[n] for n in label_names], dtype=float)

    print("Evaluating strictly on held-out GoEmotions Test...", flush=True)
    go_probs = clf.predict_proba(Xte_go_vec)
    go_preds = (go_probs >= t_vec).astype(int)

    top1_hits = top3_hits = 0
    for i in range(Y_go_test.shape[0]):
        true_idx = set(np.where(Y_go_test[i] == 1)[0])
        if not true_idx:
            continue
        order = np.argsort(go_probs[i])[::-1]
        if int(order[0]) in true_idx:
            top1_hits += 1
        if any(int(j) in true_idx for j in order[:3]):
            top3_hits += 1
    non_empty = int((Y_go_test.sum(axis=1) > 0).sum())

    # Secondary honest evaluation: dair-ai/emotion Test (restrict argmax to its 6 classes!)
    def eval_single_label_subset(X_sub: list[str], y_sub: list[list[int]], valid_ids: list[int]) -> dict:
        if not X_sub:
            return {}
        vec_sub = vectorizer.transform(X_sub)
        probs_sub = clf.predict_proba(vec_sub)[:, valid_ids]
        pred_ids = [valid_ids[int(np.argmax(row))] for row in probs_sub]
        true_ids = [y[0] for y in y_sub]
        return {
            "rows": len(X_sub),
            "accuracy": round(float(accuracy_score(true_ids, pred_ids)), 4),
            "macro_f1": round(float(f1_score(true_ids, pred_ids, average="macro", zero_division=0)), 4),
        }

    dair_valid_ids = [name_to_id[n] for n in DAIR_LABEL_MAP.values()]
    te_valid_ids = [name_to_id[n] for n in TWEETEVAL_LABEL_MAP.values()]
    dair_test_metrics = eval_single_label_subset(X_da_te, y_da_te, dair_valid_ids)
    te_test_metrics = eval_single_label_subset(X_te_te, y_te_te, te_valid_ids)

    per_class = []
    for i, name in enumerate(label_names):
        per_class.append(
            {
                "id": int(label_ids[i]),
                "emotion": name,
                "moodmate_category": GOEMOTIONS_TO_MOODMATE.get(name, "Neutral"),
                "test_support": int(Y_go_test[:, i].sum()),
                "threshold": thresholds[name],
                "precision": round(float(precision_score(Y_go_test[:, i], go_preds[:, i], zero_division=0)), 4),
                "recall": round(float(recall_score(Y_go_test[:, i], go_preds[:, i], zero_division=0)), 4),
                "f1": round(float(f1_score(Y_go_test[:, i], go_preds[:, i], zero_division=0)), 4),
            }
        )

    metrics = {
        "model_name": "Multi-Dataset Emotion Classifier (GoEmotions + dair-ai/emotion + TweetEval)",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "datasets": [
            "Google GoEmotions (43,410 train / 5,426 val / 5,427 test; 28 labels)",
            f"dair-ai/emotion ({len(X_da_tr)} train / {len(X_da_va)} val / {len(X_da_te)} test; 6 everyday personal labels)",
            f"cardiffnlp/tweeteval emotion ({len(X_te_tr)} train / {len(X_te_va)} val / {len(X_te_te)} test; 4 short expressive labels)",
        ],
        "dataset_splits": {
            "train_rows": int(len(X_train_all)),
            "validation_rows": int(len(X_go_va)),
            "test_rows": int(len(X_go_te)),
            "num_labels": int(len(label_names)),
        },
        "test_metrics": {
            "micro_precision": round(float(precision_score(Y_go_test, go_preds, average="micro", zero_division=0)), 4),
            "micro_recall": round(float(recall_score(Y_go_test, go_preds, average="micro", zero_division=0)), 4),
            "micro_f1": round(float(f1_score(Y_go_test, go_preds, average="micro", zero_division=0)), 4),
            "macro_precision": round(float(precision_score(Y_go_test, go_preds, average="macro", zero_division=0)), 4),
            "macro_recall": round(float(recall_score(Y_go_test, go_preds, average="macro", zero_division=0)), 4),
            "macro_f1": round(float(f1_score(Y_go_test, go_preds, average="macro", zero_division=0)), 4),
            "weighted_f1": round(float(f1_score(Y_go_test, go_preds, average="weighted", zero_division=0)), 4),
            "top1_hit_rate": round(top1_hits / max(non_empty, 1), 4),
            "top3_hit_rate": round(top3_hits / max(non_empty, 1), 4),
        },
        "external_test_metrics": {
            "dair_ai_emotion": dair_test_metrics,
            "tweeteval_emotion": te_test_metrics,
        },
        "per_class": per_class,
        "label_mapping": GOEMOTIONS_TO_MOODMATE,
        "limitations": [
            "Trained on GoEmotions (Reddit), dair-ai/emotion (personal sentences), and TweetEval (tweets)—still distinct from Indian student exam reflections.",
            "GoEmotions has no 'anxiety' label; MoodMate maps 'nervousness' (small support) to Anxiety as a best-effort educational suggestion.",
            "Predictions are educational suggestions only, never exact measurements or medical diagnoses.",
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

    print("\n=== GoEmotions Held-Out Test Summary ===")
    print(json.dumps(metrics["test_metrics"], indent=2))
    print("\n=== External Held-Out Test Summary ===")
    print(json.dumps(metrics["external_test_metrics"], indent=2), flush=True)


if __name__ == "__main__":
    main()
