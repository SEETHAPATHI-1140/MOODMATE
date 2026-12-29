# MoodMate GoEmotions Model Card

## Model Overview
- **Task:** Multi-label emotion classification from short English text.
- **Architecture:** Combined word n-grams (`1–2`) + character n-grams (`3–5`, `char_wb`) TF-IDF features feeding a `OneVsRestClassifier(LogisticRegression(class_weight="balanced"))`.
- **Dataset:** Google Research **GoEmotions** (`Train`: 43,410 | `Validation`: 5,426 | `Test`: 5,427 | `28` labels including `neutral`).
- **Source:** https://github.com/google-research/google-research/tree/master/goemotions
- **Citation:** Demszky et al. (2020), *GoEmotions: A Dataset of Fine-Grained Emotions*.

## Training & Reproducibility
```powershell
cd backend
.\.venv\Scripts\python.exe ml\train_goemotions.py --data "<path-to-GoEmotions_dataset.xlsx>"
```
This writes:
- `ml/model_artifacts/model.joblib` (git-ignored binary artifact)
- `ml/model_artifacts/metrics.json` (real evaluated test metrics surfaced inside the app's **About** and **Detect** pages)

## Safety & Limitations
1. **No raw Reddit text in app:** GoEmotions contains adult Reddit comments with profanity and unredacted `/u/...` handles. `train_goemotions.py` scrubs URLs, emails, and Reddit handles before vectorization and never stores raw comments in the artifact.
2. **Missing `anxiety` class:** GoEmotions has no `anxiety` label. MoodMate transparently maps `nervousness` (208 total; 23 test rows) to `Anxiety` as an educational suggestion only.
3. **Class imbalance:** `neutral` represents ~27.9% of all label occurrences while rare classes (`grief`, `pride`, `relief`, `nervousness`) have very small test support—so per-class F1 scores carry high variance.
4. **Domain mismatch:** Adult Reddit sarcasm differs from how students describe everyday feelings. Always treat predictions as *"a possible suggestion, not an exact measurement or diagnosis."*
5. **Not a clinical/crisis detector:** Self-harm/crisis support uses a separate deterministic keyword check pointing students to a trusted adult, counsellor, or helpline—never the ML classifier.

## Optional Future Upgrade: Transformer Fine-Tuning
To experiment with `DistilBERT` / `distilroberta-base` on GPU later, install `torch` + `transformers`, keep the official `Train/Validation/Test` splits intact, apply class-weighted BCE loss, tune thresholds on `Validation` only, and export the same `metrics.json` schema.
