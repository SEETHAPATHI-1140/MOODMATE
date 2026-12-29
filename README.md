# MoodMate — Emotional Awareness Learning Platform

> **Tagline:** *Understand Your Emotions. Understand Yourself.*

A complete, self-contained Emotional Awareness Learning Platform powered by **React + Vite + Tailwind CSS + Recharts + Lucide Icons**, **FastAPI + SQLAlchemy (SQLite / PostgreSQL-ready)**, **JWT authentication**, a **multi-dataset Text Emotion ML model**, and a **multi-dataset Vocal Tone Audio ML model**.

> **Important Positioning:** MoodMate is an **educational learning platform**. It does not diagnose medical/mental-health conditions, provide therapy, or monitor user entries in real time.

---

## Complete Folder Structure

```text
moodmate-web/
├── README.md
├── .gitignore
├── start_moodmate.bat                       # One-click Windows launcher (double-click in File Explorer)
├── docs/
│   ├── reference/                           # Original source documents
│   │   ├── MoodMate_Project_Explanation.pdf
│   │   ├── Literature_review_on_emotional_awareness_learning_apps.pdf
│   │   └── MoodMate_Complete_Product_Development_Prompt.pdf
│   └── archive-phase-0-1/                   # Earlier Phase 0 design docs & offline HTML prototype
├── backend/
│   ├── .env                                 # Local config (SECRET_KEY generated; git-ignored)
│   ├── .env.example
│   ├── requirements.txt                     # Complete Python dependencies (incl. pyarrow, python-multipart)
│   ├── moodmate.db                          # Active SQLite database (auto-created)
│   ├── ml/
│   │   ├── README_ML.md                     # Model card & safety notes
│   │   ├── train_goemotions.py              # Baseline GoEmotions-only text trainer
│   │   ├── train_multidataset_text.py       # Active 3-dataset text trainer (GoEmotions + dair-ai + TweetEval)
│   │   ├── train_audio_emotion.py           # Active 3-dataset audio trainer (RAVDESS Speech/Song + CREMA-D)
│   │   ├── datasets/
│   │   │   ├── GoEmotions_dataset.xlsx
│   │   │   ├── dair_emotion/                # train/validation/test.parquet
│   │   │   ├── tweeteval/                   # train/val/test text + labels
│   │   │   ├── ravdess_speech.zip
│   │   │   ├── ravdess_song.zip
│   │   │   └── cremad_repo/AudioWAV/        # CREMA-D WAV clips (1,772 downloaded)
│   │   └── model_artifacts/
│   │       ├── model.joblib                 # Trained multi-dataset text model
│   │       ├── metrics.json                 # Real held-out text Test metrics
│   │       ├── audio_model.joblib           # Trained multi-dataset audio SER model
│   │       └── audio_metrics.json           # Real actor-independent audio Test metrics
│   ├── app/
│   │   ├── main.py                          # FastAPI entrypoint, CORS, security headers
│   │   ├── config.py                        # Env & path resolution
│   │   ├── database.py                      # SQLAlchemy engine (SQLite default, PostgreSQL-ready)
│   │   ├── models.py                        # Users, ResetTokens, Predictions, Journal, Learning, Quizzes, Achievements, ReviewItems
│   │   ├── schemas.py                       # Pydantic v2 schemas
│   │   ├── auth.py                          # bcrypt hashing & JWT auth
│   │   ├── content.py                       # 14 emotions, 6 comparisons, 18 scenarios, 7 coping tools, help contacts
│   │   ├── gamification.py                  # Points, levels, gentle streaks, 9 badges
│   │   ├── reply_engine.py                  # Context-aware educational MoodMate reply generator
│   │   ├── ml_service.py                    # Text emotion inference + neutral suppression
│   │   ├── audio_features.py                # Pure NumPy/SciPy acoustic SER features (MFCC/CMN/Mel/Spectral/Pitch)
│   │   ├── audio_service.py                 # In-memory audio tone inference
│   │   └── routers/                         # auth, emotions, audio, learning, management, journal, progress
│   └── tests/
│       └── test_api.py                      # 7 automated pytest tests
└── frontend/
    ├── package.json
    ├── index.html
    ├── vite.config.js                       # Proxies /api -> http://127.0.0.1:8000
    ├── public/                              # PWA icons (192/512 PNG + SVG), manifest.webmanifest, sw.js
    └── src/
        ├── App.jsx                          # Lazy-loaded routes (code-split)
        ├── api/client.js                    # JWT fetch wrapper
        ├── context/                         # AuthContext, ThemeContext (Light/Dark)
        ├── components/                      # Layout, HelpDialog, ConfirmDialog, EmotionBadge, BreathingTimer, VoiceInputButton, AudioToneRecorder
        └── pages/                           # All 12 MoodMate pages
```

---

## Features & Modules

1. **Auth & Privacy:** Registration, login, forgot/reset password, logout/switch account on landing page, JSON data export, permanent account deletion.
2. **AI Emotion Detection & Reply (`/detect`):** Multi-dataset text ML predictions, confidence bars, user correction (`Update & Re-reply`), follow-up chips, voice speech-to-text button, and **in-memory Vocal Tone Audio ML** (record or upload `.wav`/`.mp3`).
3. **Emotion Learning Center (`/learn`):** 14 emotions + 6 confusable-pair comparisons + **Spaced-Repetition Review Queue**.
4. **Scenario-Based Quizzes (`/quiz`):** Beginner, Intermediate, Advanced + unseen Pre-Check / Post-Check with multi-answer explanations; missed pairs automatically enter review.
5. **Emotion Management (`/manage`):** Guided 4-4-4-4 box breathing timer, 5-4-3-2-1 grounding, study breaks, task planner, gratitude, mindfulness.
6. **Personal Emotion Journal (`/journal`):** Private CRUD, search/filter, voice note button, accessible delete confirmation modal, crisis support notice.
7. **Progress & Gamification (`/progress`):** Recharts trend/donut/bar charts, pre/post skill check, XP levels, gentle streaks, 9 badges, optional **Load Sample Student Week** demo helper in Settings.
8. **PWA Support:** Installable manifest + PNG icons (`192×192`, `512×512`) + static-shell service worker (never caches private `/api` responses).

---

## How to Run Locally

### Option 1 — Double-Click (Windows File Explorer)
Open `moodmate-web` in **Windows File Explorer** and double-click `start_moodmate.bat`.

### Option 2 — Manual (2 PowerShell Terminals)
**Terminal 1 — Backend:**
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --reload-dir app --port 8000
```
API docs: http://127.0.0.1:8000/docs

**Terminal 2 — Frontend (PC + Wi-Fi):**
```powershell
cd frontend
npm.cmd run dev -- --host
```
Open: http://localhost:5173 *(Note: microphone recording/speech-to-text requires `localhost` or `https://` in browsers; audio file upload works on plain `http://` Wi-Fi IPs too.)*

---

## Run Tests & Retrain Models

```powershell
# Backend test suite (7 tests)
cd backend
.\.venv\Scripts\python.exe -m pytest -v tests\test_api.py

# Frontend production build
cd frontend
npm.cmd run build

# Retrain Text ML (GoEmotions + dair-ai/emotion + TweetEval)
cd backend
.\.venv\Scripts\python.exe ml\train_multidataset_text.py --goemotions ml\datasets\GoEmotions_dataset.xlsx --dair-dir ml\datasets\dair_emotion --tweeteval-dir ml\datasets\tweeteval

# Retrain Audio Tone ML (RAVDESS Speech + Song + CREMA-D)
.\.venv\Scripts\python.exe ml\train_audio_emotion.py --ravdess-speech ml\datasets\ravdess_speech.zip --ravdess-song ml\datasets\ravdess_song.zip --cremad-dir ml\datasets\cremad_repo\AudioWAV --augment
```
