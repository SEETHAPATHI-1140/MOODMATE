# Deploy MoodMate Online (Free HTTPS — Works on Any Phone or PC 24/7)

Deploying MoodMate online gives you:
- **24/7 HTTPS URL** (works anywhere, even when your laptop is off)
- **Working live microphone** (`Speak feeling` & `Record Voice Tone`) on Android/iOS phones
- **One-tap PWA "Install App"** on mobile browsers

Your repo already includes **both trained ML models** (`backend/ml/model_artifacts/model.joblib` ~14.8 MB and `audio_model.joblib` ~0.84 MB), so **no retraining is needed during deployment**.

---

## Step 1 — Free PostgreSQL Database (Neon)
1. Go to https://neon.tech and sign in with GitHub.
2. Create a new project (e.g. `moodmate`).
3. Copy the **Connection String** (looks like `postgresql://...`).
   *(MoodMate automatically converts `postgres://` or `postgresql://` for SQLAlchemy + `psycopg`.)*

---

## Step 2 — Backend API + ML Models (Render)
1. Go to https://render.com and sign in with GitHub.
2. Click **New → Blueprint** and select **`SEETHAPATHI-1140/MOODMATE`** *(uses `render.yaml` automatically!)*  
   — OR click **New → Web Service** with **Root Directory:** `backend`, **Runtime:** `Docker`.
3. Fill in the two environment variables when prompted:
   - `DATABASE_URL` = *(paste your Neon connection string from Step 1)*
   - `CORS_ORIGINS` = `https://your-vercel-app.vercel.app` *(update this in Step 4 after Vercel gives you the URL)*
4. Click **Deploy**.
5. Once live, open `https://<your-render-url>/api/health` and confirm:
   ```json
   {"status":"ok","version":"1.0.0","ml_model_ready":true,"audio_model_ready":true}
   ```
   Copy your Render backend URL (e.g. `https://moodmate-api.onrender.com`).

*(Note: On Render's free tier, the backend sleeps after ~15 min idle and wakes in ~30–50s on the first request.)*

---

## Step 3 — Frontend PWA (Vercel)
1. Go to https://vercel.com and sign in with GitHub.
2. Click **Add New → Project** and import **`SEETHAPATHI-1140/MOODMATE`**.
3. Set **Root Directory** to **`frontend`** (Framework Preset: **Vite**).
4. Under **Environment Variables**, add:
   - Name: `VITE_API_BASE_URL`
   - Value: `https://<your-render-url>` *(NO trailing slash! e.g. `https://moodmate-api.onrender.com`)*
5. Click **Deploy**.
6. Copy your live Vercel URL (e.g. `https://moodmate-xxx.vercel.app`).

---

## Step 4 — Connect CORS (Final 30-Second Step)
1. Back in **Render → moodmate-api → Environment**, update:
   - `CORS_ORIGINS` = `https://moodmate-xxx.vercel.app` *(exact URL, NO trailing slash)*
2. Render redeploys automatically.
3. Open `https://moodmate-xxx.vercel.app` on **any phone or laptop** — sign up, test AI Emotion Detection, Speak Feeling, and Record Voice Tone!

*(Tip: Before launching to real students, review the content & crisis keyword list with a qualified counsellor, verify helpline numbers `14416`/`1098`, and configure a real email/SMTP service if enabling forgot-password emails in production.)*
