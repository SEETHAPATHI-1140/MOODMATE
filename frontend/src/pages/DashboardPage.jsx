import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  Flame,
  HeartHandshake,
  MessageCircleHeart,
  NotebookPen,
  Send,
  Sparkles,
  Trophy,
} from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api/client.js";
import { EmotionBadge } from "../components/EmotionBadge.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [quickText, setQuickText] = useState("");
  const [quickResult, setQuickResult] = useState(null);
  const [quickBusy, setQuickBusy] = useState(false);

  const loadDashboard = () => {
    api
      .get("/api/progress/dashboard")
      .then(setData)
      .catch((err) => setError(err.message || "Could not load dashboard."));
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleQuickCheck = async (e) => {
    e.preventDefault();
    if (quickText.trim().length < 3) return;
    setError("");
    setQuickBusy(true);
    try {
      const res = await api.post("/api/emotions/predict", { text: quickText.trim() });
      setQuickResult(res);
      setQuickText("");
      loadDashboard();
    } catch (err) {
      setError(err.message || "Could not analyze text.");
    } finally {
      setQuickBusy(false);
    }
  };

  const summary = data?.summary;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-600 via-indigo-600 to-violet-600 p-6 text-white shadow-lg sm:p-8">
        <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-sky-100">
              Your Emotional Learning Space
            </p>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">
              Hi {user?.name || "Student"}, how are you doing today?
            </h1>
            <p className="mt-2 max-w-xl text-sm text-sky-100">
              Take 3–5 minutes to explore an emotion, compare similar feelings, or try a calm reset.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/detect"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-indigo-700 shadow hover:bg-sky-50"
            >
              <Sparkles className="h-4 w-4" />
              Check My Text
            </Link>
            <Link
              to="/quiz"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/15 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur hover:bg-white/25"
            >
              <Brain className="h-4 w-4" />
              Take a Quiz
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
          {error}
        </div>
      )}

      {user && !user.profile_completed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/80 px-4 py-3 text-xs text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/40 dark:text-sky-200">
          <span>
            <strong>Finish your student profile:</strong> Add your date of birth, age, and school/college details to personalize MoodMate.
          </span>
          <Link
            to="/complete-profile"
            className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 font-bold text-white hover:bg-sky-700"
          >
            Complete Profile <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Quick Emotion Check & Reply */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-sky-500 to-violet-500 text-white">
              <MessageCircleHeart className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold">Quick Emotion Check &amp; Reply</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Type how you feel—MoodMate predicts a possible emotion and replies right here.
              </p>
            </div>
          </div>
          <Link to="/detect" className="text-xs font-semibold text-sky-600 hover:underline dark:text-sky-400">
            Full conversation →
          </Link>
        </div>

        <form onSubmit={handleQuickCheck} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            minLength={3}
            maxLength={1000}
            placeholder="e.g. I am nervous about tomorrow's exam..."
            className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm focus:bg-white dark:border-slate-700 dark:bg-slate-800"
          />
          <button
            type="submit"
            disabled={quickBusy || quickText.trim().length < 3}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow hover:from-sky-700 hover:to-indigo-700 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {quickBusy ? "Replying…" : "Predict & Reply"}
          </button>
        </form>

        {quickResult && (
          <div className="mt-4 space-y-2.5 rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50/80 via-white to-violet-50/50 p-4 dark:border-sky-800/70 dark:from-slate-800/90 dark:to-violet-950/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <EmotionBadge emotion={quickResult.corrected_emotion || quickResult.predicted_emotion} />
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {Math.round(quickResult.confidence_score * 100)}% model conf. · Suggestion only
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">
              {quickResult.reply?.message}
            </p>
            {quickResult.reply?.action_steps?.[0] && (
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                Try next: {quickResult.reply.action_steps[0]}
              </p>
            )}
          </div>
        )}
      </section>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Learning Points</span>
            <Trophy className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">{summary?.points ?? user?.points ?? 0}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Level {summary?.level ?? user?.level ?? 1}: {summary?.level_title || "Curious Beginner"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Gentle Streak</span>
            <Flame className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">
            {summary?.current_streak ?? 0} <span className="text-sm font-medium text-slate-500">days</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Best: {summary?.longest_streak ?? 0} days (breaks are always okay)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Lessons Explored</span>
            <BookOpen className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">
            {(summary?.emotion_cards_completed ?? 0) + (summary?.comparisons_completed ?? 0)}
            <span className="text-sm font-medium text-slate-500">
              /{(summary?.emotion_cards_total ?? 14) + (summary?.comparisons_total ?? 6)}
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Emotions &amp; comparisons</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Badges Unlocked</span>
            <Award className="h-4 w-4 text-violet-500" />
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums">
            {summary?.unlocked_badges_count ?? 0}
            <span className="text-sm font-medium text-slate-500">/{summary?.total_badges_count ?? 9}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Avg quiz score: {summary?.avg_quiz_score ?? 0}%
          </p>
        </div>
      </div>

      {/* Spaced-Repetition Due Reviews */}
      {data?.due_reviews?.length > 0 && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50 via-white to-sky-50 p-5 shadow-xs dark:border-violet-800/70 dark:from-violet-950/40 dark:via-slate-900 dark:to-sky-950/30">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
              Review Due Today · {data.due_reviews.length}{" "}
              {data.due_reviews.length === 1 ? "pair" : "pairs"}
            </p>
            <h2 className="mt-1 text-base font-bold">
              Strengthen confusable emotions with spaced practice
            </h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {data.due_reviews.map((rev) => (
                <span
                  key={rev.pair_slug}
                  className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-white px-3 py-1 text-xs font-semibold text-violet-800 dark:border-violet-700 dark:bg-slate-800 dark:text-violet-200"
                >
                  {rev.left} vs. {rev.right}
                </span>
              ))}
            </div>
          </div>
          <Link
            to="/learn?tab=comparisons"
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white shadow hover:bg-violet-700"
          >
            Review Now <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      )}

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            to: "/learn",
            icon: BookOpen,
            title: "Compare Similar Emotions",
            desc: "Anger vs. Frustration, Fear vs. Anxiety, Sadness vs. Disappointment.",
            accent: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
          },
          {
            to: "/manage",
            icon: HeartHandshake,
            title: "Guided Calm Activities",
            desc: "Try 2-minute box breathing or break a big study task into small steps.",
            accent: "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
          },
          {
            to: "/journal",
            icon: NotebookPen,
            title: "Write in Your Journal",
            desc: "Optional private space to note what happened and how you responded.",
            accent: "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.to}
              to={card.to}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 transition hover:border-sky-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-sky-700"
            >
              <div>
                <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${card.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-3 text-base font-bold">{card.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{card.desc}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-sky-600 group-hover:gap-2 dark:text-sky-400">
                Open <ArrowRight className="h-3.5 w-3.5 transition-all" />
              </span>
            </Link>
          );
        })}
      </div>

      {/* Activity Chart & Recent Notes */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Last 7 Days Check-Ins &amp; Journal</h2>
            <Link to="/progress" className="text-xs font-semibold text-sky-600 hover:underline dark:text-sky-400">
              Full progress
            </Link>
          </div>
          <div className="mt-4 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.weekly_trend || []}>
                <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="entries" fill="#38bdf8" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Recent Reflections</h2>
            <Link to="/journal" className="text-xs font-semibold text-sky-600 hover:underline dark:text-sky-400">
              View journal
            </Link>
          </div>
          {data?.recent_journal?.length ? (
            <div className="mt-4 space-y-2.5">
              {data.recent_journal.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{entry.reason}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{entry.entry_date}</p>
                  </div>
                  <EmotionBadge emotion={entry.emotion} />
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-6 text-center dark:border-slate-700">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                No journal reflections yet—and that&rsquo;s completely okay!
              </p>
              <Link
                to="/journal"
                className="mt-3 inline-block rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
              >
                Add an optional entry
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
