"""
Multi-Dataset Speech Emotion Recognition (SER) Trainer for MoodMate.

Combines:
1. RAVDESS Speech (1,440 clips, 24 actors)
2. RAVDESS Song   (1,012 expressive clips, 24 actors)
3. CREMA-D        (up to 7,442 diverse clips, 91 actors — if --cremad-dir provided)

Features:
- Pure NumPy/SciPy speaker-robust acoustic features (MFCC + Delta + CMN + Spectral + Pitch semitones)
- Training-only mic-noise augmentation (simulates real laptop/phone recordings)
- Strict ACTOR-INDEPENDENT splits (zero speaker leakage across Train / Val / Test!)
- Compares SVC(rbf), LogisticRegression, MLP, and Soft-Voting Ensemble on Validation macro-F1
- Saves honest held-out Test metrics (overall + RAVDESS Speech Test subset for fair BEFORE vs. AFTER)
"""

from __future__ import annotations

import argparse
import json
import sys
import zipfile
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import VotingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.audio_features import extract_from_array, preprocess_audio, read_wav_bytes  # noqa: E402

RAVDESS_EMOTIONS = {
    "01": "neutral",
    "02": "calm",
    "03": "happy",
    "04": "sad",
    "05": "angry",
    "06": "fearful",
    "07": "disgust",
    "08": "surprised",
}

CREMAD_EMOTIONS = {
    "NEU": "neutral",
    "HAP": "happy",
    "SAD": "sad",
    "ANG": "angry",
    "FEA": "fearful",
    "DIS": "disgust",
}

AUDIO_TO_MOODMATE = {
    "neutral": "Neutral / Calm",
    "calm": "Neutral / Calm",
    "happy": "Happiness",
    "sad": "Sadness",
    "angry": "Anger",
    "fearful": "Fear",
    "disgust": "Anger",
    "surprised": "Excitement",
}

RNG = np.random.default_rng(42)


def add_noise_aug(audio: np.ndarray) -> np.ndarray:
    noise_level = float(RNG.uniform(0.004, 0.015))
    gain = float(RNG.uniform(0.75, 1.15))
    aug = audio * gain + RNG.normal(0.0, noise_level, size=audio.shape).astype(np.float32)
    return np.clip(aug, -1.0, 1.0).astype(np.float32)


def load_ravdess_zip(zip_path: Path, modality_code: str, label_tag: str, augment_train: bool = False):
    X_tr, y_tr, X_va, y_va, X_te, y_te = [], [], [], [], [], []
    with zipfile.ZipFile(zip_path, "r") as zf:
        wav_names = sorted(n for n in zf.namelist() if n.lower().endswith(".wav") and "__MACOSX" not in n)
        print(f"Loading {label_tag}: {len(wav_names)} WAV clips from {zip_path.name}", flush=True)
        for i, name in enumerate(wav_names, start=1):
            parts = Path(name).stem.split("-")
            if len(parts) != 7 or parts[0] != "03" or parts[1] != modality_code:
                continue
            emo = RAVDESS_EMOTIONS.get(parts[2])
            if not emo:
                continue
            actor = int(parts[6])
            try:
                raw_audio, sr = read_wav_bytes(zf.read(name))
                audio = preprocess_audio(raw_audio, sr)
                feat, _ = extract_from_array(audio)
            except Exception:
                continue

            if actor <= 18:
                X_tr.append(feat)
                y_tr.append(emo)
                if augment_train:
                    aug_feat, _ = extract_from_array(add_noise_aug(audio))
                    X_tr.append(aug_feat)
                    y_tr.append(emo)
            elif actor <= 20:
                X_va.append(feat)
                y_va.append(emo)
            else:
                X_te.append(feat)
                y_te.append(emo)
            if i % 350 == 0:
                print(f"  {label_tag}: processed {i}/{len(wav_names)}", flush=True)

    print(f"  {label_tag} splits -> train={len(X_tr)}, val={len(X_va)}, test={len(X_te)}", flush=True)
    return X_tr, y_tr, X_va, y_va, X_te, y_te


def load_cremad_dir(cremad_dir: Path, augment_train: bool = False):
    X_tr, y_tr, X_va, y_va, X_te, y_te = [], [], [], [], [], []
    wav_files = sorted(cremad_dir.glob("*.wav"))
    print(f"Loading CREMA-D: {len(wav_files)} WAV clips from {cremad_dir}", flush=True)
    for i, wf in enumerate(wav_files, start=1):
        parts = wf.stem.split("_")
        if len(parts) < 3:
            continue
        emo = CREMAD_EMOTIONS.get(parts[2])
        if not emo:
            continue
        actor_num = int(parts[0])
        try:
            raw_audio, sr = read_wav_bytes(wf.read_bytes())
            audio = preprocess_audio(raw_audio, sr)
            feat, _ = extract_from_array(audio)
        except Exception:
            continue
        mod = actor_num % 10
        if mod <= 7:
            X_tr.append(feat)
            y_tr.append(emo)
            if augment_train and i % 3 == 0:
                aug_feat, _ = extract_from_array(add_noise_aug(audio))
                X_tr.append(aug_feat)
                y_tr.append(emo)
        elif mod == 8:
            X_va.append(feat)
            y_va.append(emo)
        else:
            X_te.append(feat)
            y_te.append(emo)
        if i % 1500 == 0:
            print(f"  CREMA-D: processed {i}/{len(wav_files)}", flush=True)

    print(f"  CREMA-D splits -> train={len(X_tr)}, val={len(X_va)}, test={len(X_te)}", flush=True)
    return X_tr, y_tr, X_va, y_va, X_te, y_te


def eval_block(model, X, y):
    preds = model.predict(X)
    probs = model.predict_proba(X)
    m_classes = list(model.classes_)
    top3_hits = sum(
        1 for i, t in enumerate(y)
        if t in [m_classes[int(idx)] for idx in np.argsort(probs[i])[::-1][:3]]
    )
    return {
        "clips": int(len(y)),
        "accuracy": round(float(accuracy_score(y, preds)), 4),
        "macro_precision": round(float(precision_score(y, preds, average="macro", zero_division=0)), 4),
        "macro_recall": round(float(recall_score(y, preds, average="macro", zero_division=0)), 4),
        "macro_f1": round(float(f1_score(y, preds, average="macro", zero_division=0)), 4),
        "weighted_f1": round(float(f1_score(y, preds, average="weighted", zero_division=0)), 4),
        "top3_hit_rate": round(top3_hits / max(len(y), 1), 4),
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--ravdess-speech", required=True)
    parser.add_argument("--ravdess-song", default=None)
    parser.add_argument("--cremad-dir", default=None)
    parser.add_argument("--augment", action="store_true")
    parser.add_argument("--output-dir", default=str(Path(__file__).resolve().parent / "model_artifacts"))
    args = parser.parse_args()

    out_dir = Path(args.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    sp_xtr, sp_ytr, sp_xva, sp_yva, sp_xte, sp_yte = load_ravdess_zip(
        Path(args.ravdess_speech), "01", "RAVDESS-Speech", augment_train=args.augment
    )
    datasets = ["RAVDESS Speech (1,440 clips, 24 actors)"]
    X_tr, y_tr = list(sp_xtr), list(sp_ytr)
    X_va, y_va = list(sp_xva), list(sp_yva)
    X_te, y_te = list(sp_xte), list(sp_yte)

    if args.ravdess_song and Path(args.ravdess_song).exists():
        sg_xtr, sg_ytr, sg_xva, sg_yva, sg_xte, sg_yte = load_ravdess_zip(
            Path(args.ravdess_song), "02", "RAVDESS-Song", augment_train=args.augment
        )
        X_tr += sg_xtr; y_tr += sg_ytr
        X_va += sg_xva; y_va += sg_yva
        X_te += sg_xte; y_te += sg_yte
        datasets.append("RAVDESS Song (1,012 expressive clips, 24 actors)")

    if args.cremad_dir and Path(args.cremad_dir).exists():
        cr_xtr, cr_ytr, cr_xva, cr_yva, cr_xte, cr_yte = load_cremad_dir(
            Path(args.cremad_dir), augment_train=args.augment
        )
        if cr_xtr:
            X_tr += cr_xtr; y_tr += cr_ytr
            X_va += cr_xva; y_va += cr_yva
            X_te += cr_xte; y_te += cr_yte
            datasets.append(f"CREMA-D ({len(cr_xtr)} train / {len(cr_xva)} val / {len(cr_xte)} test clips)")

    X_train = np.vstack(X_tr)
    X_val = np.vstack(X_va)
    X_test = np.vstack(X_te)
    X_sp_test = np.vstack(sp_xte)
    classes = sorted(set(y_tr + y_va + y_te))

    print(f"\nCombined totals -> train={len(X_train)}, val={len(X_val)}, test={len(X_test)}, dims={X_train.shape[1]}", flush=True)

    svc_c4 = Pipeline([
        ("scaler", StandardScaler()),
        ("clf", CalibratedClassifierCV(SVC(C=4.0, kernel="rbf", class_weight="balanced", random_state=42), cv=3, ensemble=False)),
    ])
    mlp = Pipeline([
        ("scaler", StandardScaler()),
        ("clf", MLPClassifier(hidden_layer_sizes=(256, 128), alpha=0.05, max_iter=350, early_stopping=True, random_state=42)),
    ])
    logreg = Pipeline([
        ("scaler", StandardScaler()),
        ("clf", LogisticRegression(max_iter=500, class_weight="balanced", random_state=42)),
    ])
    ensemble = VotingClassifier(
        estimators=[("svc", svc_c4), ("mlp", mlp), ("lr", logreg)],
        voting="soft",
        weights=[2, 2, 1],
    )

    candidates = {
        "SVC_RBF_C4": svc_c4,
        "MLP_256_128": mlp,
        "LogReg_Balanced": logreg,
        "SoftVote_Ensemble": ensemble,
    }

    best_name = None
    best_model = None
    best_val_f1 = -1.0
    val_scores = {}

    for name, model in candidates.items():
        print(f"Training {name}...", flush=True)
        model.fit(X_train, y_tr)
        val_preds = model.predict(X_val)
        vf1 = float(f1_score(y_va, val_preds, average="macro", zero_division=0))
        vacc = float(accuracy_score(y_va, val_preds))
        val_scores[name] = {"val_macro_f1": round(vf1, 4), "val_accuracy": round(vacc, 4)}
        print(f"  {name}: val_acc={vacc:.4f}, val_macro_f1={vf1:.4f}", flush=True)
        if vf1 > best_val_f1:
            best_val_f1 = vf1
            best_name = name
            best_model = model

    assert best_model is not None and best_name is not None
    print(f"\nSelected best model: {best_name} (val_macro_f1={best_val_f1:.4f})", flush=True)

    combined_test = eval_block(best_model, X_test, y_te)
    ravdess_speech_test = eval_block(best_model, X_sp_test, sp_yte)

    test_preds = best_model.predict(X_test)
    per_class = []
    for cls in classes:
        y_t = [1 if y == cls else 0 for y in y_te]
        y_p = [1 if y == cls else 0 for y in test_preds]
        per_class.append({
            "emotion": cls,
            "moodmate_category": AUDIO_TO_MOODMATE.get(cls, "Neutral / Calm"),
            "test_support": int(sum(y_t)),
            "precision": round(float(precision_score(y_t, y_p, zero_division=0)), 4),
            "recall": round(float(recall_score(y_t, y_p, zero_division=0)), 4),
            "f1": round(float(f1_score(y_t, y_p, zero_division=0)), 4),
        })

    metrics = {
        "model_name": f"Multi-Dataset Acoustic SER ({best_name}) — MFCC/Delta/CMN/Mel/Spectral/Pitch",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "datasets": datasets,
        "split_strategy": "Actor-independent splits across all datasets (zero speaker leakage).",
        "augmentation": bool(args.augment),
        "dataset_splits": {
            "train_clips": int(len(X_train)),
            "validation_clips": int(len(X_val)),
            "test_clips": int(len(X_test)),
            "feature_dims": int(X_train.shape[1]),
            "num_classes": int(len(classes)),
        },
        "validation_comparison": val_scores,
        "test_metrics": combined_test,
        "ravdess_speech_only_test": ravdess_speech_test,
        "per_class": per_class,
        "label_mapping": AUDIO_TO_MOODMATE,
        "limitations": [
            "Trained on studio-acted English datasets (RAVDESS Speech/Song + CREMA-D); strong room noise or very different accents can still lower accuracy.",
            "Audio emotion recognition estimates vocal energy/pitch cues only—never internal feelings or medical diagnoses.",
            "Microphone recording in browsers requires http://localhost:5173 or HTTPS (file upload works everywhere).",
        ],
    }

    artifact = {
        "pipeline": best_model,
        "classes": list(best_model.classes_),
        "moodmate_mapping": AUDIO_TO_MOODMATE,
        "model_name": metrics["model_name"],
        "trained_at": metrics["trained_at"],
    }

    joblib.dump(artifact, out_dir / "audio_model.joblib", compress=3)
    (out_dir / "audio_metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")

    print("\n=== Held-Out Test Summary (Combined Unseen Actors) ===")
    print(json.dumps(combined_test, indent=2))
    print("\n=== RAVDESS-Speech-Only Held-Out Actors (Fair Before/After) ===")
    print(json.dumps(ravdess_speech_test, indent=2), flush=True)


if __name__ == "__main__":
    main()
