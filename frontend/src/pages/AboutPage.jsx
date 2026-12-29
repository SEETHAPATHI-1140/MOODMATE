import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, BookOpen, Cpu, ShieldCheck, Sparkles } from "lucide-react";
import { api } from "../api/client.js";

export default function AboutPage({ isPublic = false }) {
  const [modelInfo, setModelInfo] = useState(null);
  const [audioInfo, setAudioInfo] = useState(null);

  useEffect(() => {
    api
      .get("/api/emotions/model-info")
      .then(setModelInfo)
      .catch(() => setModelInfo(null));
    api
      .get("/api/audio/model-info")
      .then(setAudioInfo)
      .catch(() => setAudioInfo(null));
  }, []);

  const m = modelInfo?.metrics?.test_metrics;
  const splits = modelInfo?.metrics?.dataset_splits;
  const am = audioInfo?.metrics?.test_metrics;
  const aSplits = audioInfo?.metrics?.dataset_splits;

  return (
    <div className={isPublic ? "min-h-screen bg-[var(--mm-bg)] py-10 px-4" : ""}>
      <div className="mx-auto max-w-4xl space-y-6">
        {isPublic && (
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-600 hover:underline dark:text-sky-400"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Home
          </Link>
        )}

        <div className="rounded-3xl bg-gradient-to-br from-sky-600 via-indigo-600 to-emerald-500 p-7 text-white shadow-lg">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" /> About MoodMate
          </div>
          <h1 className="mt-3 text-3xl font-extrabold">Understand Your Emotions. Understand Yourself.</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-sky-50">
            MoodMate is an educational Emotional Awareness Learning Platform built to help students move from
            <em> &ldquo;I don&rsquo;t know what I am feeling&rdquo;</em> to{" "}
            <strong>&ldquo;I understand what I might be feeling, why I might be feeling it, and how I can respond.&rdquo;</strong>
          </p>
        </div>

        {/* Research Foundation */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <BookOpen className="h-5 w-5 text-emerald-500" /> Evidence &amp; Design Principles
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Drawing on a review of 11 emotional-awareness studies (2021–2025), MoodMate deliberately avoids being just another mood logger:
          </p>
          <ul className="mt-3 list-inside list-disc space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
            <li>
              <strong>Repeated contrastive learning:</strong> Short lessons and comparisons (e.g., Anger vs. Frustration, Fear vs. Anxiety) address the limited transfer seen in brief one-off tasks.
            </li>
            <li>
              <strong>Short, low-friction sessions:</strong> 3–5 minute activities with gentle, non-punitive streaks support engagement without pressure.
            </li>
            <li>
              <strong>Safety first:</strong> Optional journaling, clear guidance to seek trusted adults/counsellors, and zero clinical diagnosis claims.
            </li>
            <li>
              <strong>Honest evaluation:</strong> Pre-Check and Post-Check unseen scenarios let students reflect on emotion-naming progress.
            </li>
          </ul>
        </section>

        {/* ML Model Card */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <Cpu className="h-5 w-5 text-sky-500" /> GoEmotions ML Model Card (Evaluated Metrics)
          </h2>

          {m ? (
            <>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {modelInfo.metrics.model_name} · Splits: Train {splits?.train_rows?.toLocaleString()}, Validation{" "}
                {splits?.validation_rows?.toLocaleString()}, Test {splits?.test_rows?.toLocaleString()} ({splits?.num_labels} labels)
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {[
                  { label: "Top-3 Hit Rate (GoEmotions)", value: `${(m.top3_hit_rate * 100).toFixed(1)}%` },
                  { label: "Top-1 Hit Rate (GoEmotions)", value: `${(m.top1_hit_rate * 100).toFixed(1)}%` },
                  { label: "Micro F1 (GoEmotions)", value: m.micro_f1.toFixed(4) },
                  ...(modelInfo.metrics.external_test_metrics?.dair_ai_emotion?.accuracy
                    ? [{ label: "dair-ai/emotion Accuracy", value: `${(modelInfo.metrics.external_test_metrics.dair_ai_emotion.accuracy * 100).toFixed(1)}%` }]
                    : [{ label: "Macro F1 (GoEmotions)", value: m.macro_f1.toFixed(4) }]),
                  ...(modelInfo.metrics.external_test_metrics?.tweeteval_emotion?.accuracy
                    ? [{ label: "TweetEval Emotion Accuracy", value: `${(modelInfo.metrics.external_test_metrics.tweeteval_emotion.accuracy * 100).toFixed(1)}%` }]
                    : [{ label: "Weighted F1 (GoEmotions)", value: m.weighted_f1.toFixed(4) }]),
                  { label: "Micro Precision / Recall", value: `${m.micro_precision.toFixed(2)} / ${m.micro_recall.toFixed(2)}` },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{stat.label}</p>
                    <p className="mt-1 text-xl font-extrabold tabular-nums">{stat.value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-1.5 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
                <p className="font-bold">Known Model &amp; Dataset Limitations:</p>
                <ul className="list-inside list-disc space-y-1">
                  {modelInfo.metrics.limitations.map((lim) => <li key={lim}>{lim}</li>)}
                </ul>
              </div>
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              No evaluated metrics file found yet. Run <code>python ml/train_goemotions.py --data &lt;path&gt;</code> to train the model and publish verified Test metrics here.
            </p>
          )}
        </section>

        {/* Audio SER Model Card */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <Cpu className="h-5 w-5 text-violet-500" /> Vocal Tone Model Card (RAVDESS Audio ML)
          </h2>
          {am ? (
            <>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {audioInfo.metrics.model_name} · {audioInfo.metrics.split_strategy}
                {aSplits ? ` (${aSplits.train_clips} train / ${aSplits.validation_clips} val / ${aSplits.test_clips} test clips, ${aSplits.feature_dims} acoustic dims)` : ""}
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {[
                  { label: "Actor-Independent Accuracy", value: `${(am.accuracy * 100).toFixed(1)}%` },
                  { label: "Top-3 Hit Rate (Test)", value: `${(am.top3_hit_rate * 100).toFixed(1)}%` },
                  { label: "Macro F1 (Test)", value: am.macro_f1.toFixed(4) },
                  { label: "Weighted F1 (Test)", value: am.weighted_f1.toFixed(4) },
                  { label: "Macro Precision", value: am.macro_precision.toFixed(4) },
                  { label: "Macro Recall", value: am.macro_recall.toFixed(4) },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{stat.label}</p>
                    <p className="mt-1 text-xl font-extrabold tabular-nums">{stat.value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-1.5 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
                <p className="font-bold">Known Audio Model Limitations:</p>
                <ul className="list-inside list-disc space-y-1">
                  {audioInfo.metrics.limitations.map((lim) => <li key={lim}>{lim}</li>)}
                </ul>
              </div>
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Audio emotion model not trained yet. Run <code>python ml/train_audio_emotion.py --ravdess-zip &lt;path&gt;</code>.
            </p>
          )}
        </section>

        {/* Privacy */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-lg font-extrabold">
            <ShieldCheck className="h-5 w-5 text-violet-500" /> Privacy &amp; Safety Commitments
          </h2>
          <ul className="mt-2 list-inside list-disc space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
            <li>Passwords are hashed with bcrypt; all private routes require JWT authentication scoped to your user ID.</li>
            <li>Personal journal entries are never used for model training.</li>
            <li>Full JSON data export and permanent account deletion are available in Profile &amp; Settings.</li>
            <li>Raw GoEmotions Reddit comments are never displayed to students or bundled in the frontend.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
