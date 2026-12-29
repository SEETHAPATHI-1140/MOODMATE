import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Brain,
  HeartHandshake,
  LogOut,
  Moon,
  NotebookPen,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";

const FEATURES = [
  {
    icon: Sparkles,
    title: "AI Emotion Suggestions",
    desc: "Write how you feel and explore possible emotions from a GoEmotions-trained ML model—always with honest confidence scores and easy corrections.",
    color: "from-sky-500 to-blue-600",
  },
  {
    icon: BookOpen,
    title: "Emotion Learning Center",
    desc: "Understand 14 everyday emotions plus side-by-side comparisons like Sadness vs. Disappointment and Anger vs. Frustration.",
    color: "from-emerald-500 to-teal-600",
  },
  {
    icon: Brain,
    title: "Scenario-Based Quizzes",
    desc: "Practise real student situations across Beginner, Intermediate, and Advanced levels—learning why multiple emotions can fit at once.",
    color: "from-violet-500 to-purple-600",
  },
  {
    icon: HeartHandshake,
    title: "Calm Emotion Care",
    desc: "Try guided 4-4-4-4 box breathing, 5-4-3-2-1 grounding, screen-free study breaks, and small-step task planners.",
    color: "from-amber-500 to-orange-500",
  },
  {
    icon: NotebookPen,
    title: "Private Personal Journal",
    desc: "Reflect freely with optional daily entries, edit or delete anytime, and keep your notes protected inside your own account.",
    color: "from-pink-500 to-rose-500",
  },
  {
    icon: BarChart3,
    title: "Progress & Badges",
    desc: "Watch your emotional vocabulary grow with weekly/monthly charts, pre/post skill checks, gentle streaks, and achievement badges.",
    color: "from-indigo-500 to-sky-500",
  },
];

export default function LandingPage() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleSwitchAccount = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-[var(--mm-bg)] text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/80 backdrop-blur dark:border-slate-800/80 dark:bg-slate-950/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 via-indigo-500 to-emerald-400 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight">MoodMate</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              to="/about-public"
              className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 sm:inline-block"
            >
              About
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              aria-label="Toggle dark mode"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {user ? (
              <>
                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:text-sm"
                  title="Log out or switch account"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Log out</span>
                </button>
                <Link
                  to="/dashboard"
                  className="rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-sky-700 sm:px-4 sm:text-sm"
                >
                  Dashboard
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Log in
                </Link>
                <Link
                  to="/signup"
                  className="rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-sky-700 hover:to-indigo-700"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mm-gradient-hero relative overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6 lg:py-28">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/80 px-4 py-1.5 text-xs font-semibold text-sky-700 shadow-xs dark:border-sky-800/80 dark:bg-slate-900/80 dark:text-sky-300">
            <Sparkles className="h-3.5 w-3.5" />
            Emotional Awareness Learning Platform for Students
          </div>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
            Understand Your Emotions.{" "}
            <span className="bg-gradient-to-r from-sky-600 via-violet-600 to-emerald-500 bg-clip-text text-transparent">
              Understand Yourself.
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
            Move from <em>&ldquo;I don&rsquo;t know what I am feeling&rdquo;</em> to{" "}
            <strong>&ldquo;I understand what I might be feeling, why, and how I can respond.&rdquo;</strong>{" "}
            Learn through ML-assisted reflections, interactive comparisons, and real-life student scenarios.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={user ? "/dashboard" : "/signup"}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-sky-600 via-indigo-600 to-violet-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-500/20 transition hover:scale-[1.02]"
            >
              {user ? "Continue Learning" : "Start Learning Free"}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/about-public"
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white/90 px-6 py-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100"
            >
              How MoodMate Works
            </Link>
          </div>

          {user && (
            <p className="mt-4 text-xs text-slate-600 dark:text-slate-400">
              Signed in as <strong>{user.name}</strong> ({user.email}) ·{" "}
              <button
                type="button"
                onClick={handleSwitchAccount}
                className="font-semibold text-sky-600 hover:underline dark:text-sky-400"
              >
                Switch account / Log in
              </button>{" "}
              ·{" "}
              <button
                type="button"
                onClick={logout}
                className="font-semibold text-rose-600 hover:underline dark:text-rose-400"
              >
                Log out
              </button>
            </p>
          )}

          <div className="mx-auto mt-10 flex max-w-xl items-center justify-center gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/80 px-4 py-2.5 text-xs font-medium text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>
              Built for learning—not medical diagnosis. Private journals stay in your account and are never used to train models.
            </span>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold sm:text-3xl">More than a mood tracker</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600 dark:text-slate-300">
            Research shows simply logging moods isn&rsquo;t enough. MoodMate focuses on naming feelings precisely,
            comparing look-alikes, and practising healthy responses in short 3–5 minute sessions.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${f.color} text-white shadow-sm`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-bold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-slate-200/80 bg-white/70 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400">
        <div className="mx-auto max-w-6xl px-4">
          MoodMate — Emotional Awareness Learning Platform. Educational resource powered by GoEmotions ML.
        </div>
      </footer>
    </div>
  );
}
