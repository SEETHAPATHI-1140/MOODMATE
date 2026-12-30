import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, Clock, Gamepad2, HeartHandshake, Info, Sparkles } from "lucide-react";
import { api } from "../api/client.js";
import { BreathingTimer } from "../components/BreathingTimer.jsx";
import { EmotionBadge } from "../components/EmotionBadge.jsx";
import { ReliefGames } from "../components/ReliefGames.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function ManagementPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const preferredId = searchParams.get("activity") || "";
  const [activities, setActivities] = useState([]);
  const [disclaimer, setDisclaimer] = useState("");
  const [filter, setFilter] = useState("All");
  const [toast, setToast] = useState("");

  const loadActivities = useCallback(async () => {
    const res = await api.get("/api/management/activities");
    setActivities(res.activities);
    setDisclaimer(res.disclaimer);
  }, []);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  useEffect(() => {
    if (!preferredId || activities.length === 0) return;
    setFilter("All");
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`activity-${preferredId}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [preferredId, activities]);

  const markDone = useCallback(
    async (id, title) => {
      const res = await api.post("/api/learning/complete", {
        activity_type: "management",
        item_id: id,
      });
      if (res.already_completed) {
        setToast(`Great job revisiting "${title}"!`);
      } else {
        setToast(`+${res.points_awarded} points for practising "${title}".`);
        await loadActivities();
      }
      setTimeout(() => setToast(""), 4000);
    },
    [loadActivities]
  );

  const categories = ["All", "Games", ...new Set(activities.map((a) => a.category))];
  const visible =
    filter === "All"
      ? activities
      : filter === "Games"
        ? []
        : activities.filter((a) => a.category === filter);
  const showGames = filter === "All" || filter === "Games";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Emotion Management Center</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Short, practical well-being activities to help you pause, breathe, plan, and reset.
        </p>
      </div>

      {disclaimer && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{disclaimer}</span>
        </div>
      )}

      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
          {toast}
        </div>
      )}

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              filter === cat
                ? "border-sky-600 bg-sky-600 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            {cat === "Games" && <Gamepad2 className="h-3.5 w-3.5" />}
            {cat === "Games" ? "Relief Games" : cat}
          </button>
        ))}
      </div>

      {showGames && <ReliefGames onComplete={markDone} userName={user?.name} />}

      {visible.length > 0 && (
      <div className="grid gap-5 lg:grid-cols-2">
        {visible.map((act) => {
          const isPreferred = preferredId === act.id;
          return (
          <div
            key={act.id}
            id={`activity-${act.id}`}
            className={`flex flex-col justify-between rounded-3xl border bg-white p-6 shadow-xs transition dark:bg-slate-900 ${
              isPreferred
                ? "border-emerald-400 ring-2 ring-emerald-300/70 dark:border-emerald-500 dark:ring-emerald-700/60"
                : "border-slate-200/80 dark:border-slate-800"
            } ${act.interactive === "breathing" ? "lg:col-span-2" : ""}`}
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-[11px] font-bold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                    <HeartHandshake className="h-3.5 w-3.5" /> {act.category}
                  </span>
                  {isPreferred && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                      <Sparkles className="h-3 w-3" /> Recommended for you
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Clock className="h-3.5 w-3.5" /> {act.duration}
                </span>
              </div>

              <h2 className="mt-3 text-lg font-extrabold">{act.title}</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{act.description}</p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {act.best_for.map((em) => (
                  <EmotionBadge key={em} emotion={em} />
                ))}
              </div>

              <div className={`mt-5 grid gap-5 ${act.interactive === "breathing" ? "md:grid-cols-2 md:items-center" : ""}`}>
                <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-200">
                  {act.steps.map((step, i) => (
                    <li key={step} className="flex items-start gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>

                {act.interactive === "breathing" && (
                  <BreathingTimer onCycleComplete={() => markDone(act.id, act.title)} />
                )}
              </div>

              <p className="mt-4 text-[11px] italic text-slate-500 dark:text-slate-400">{act.note}</p>
            </div>

            <button
              type="button"
              onClick={() => markDone(act.id, act.title)}
              className={`mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                act.completed
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-sky-600 text-white hover:bg-sky-700"
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {act.completed ? "Completed (+15 pts earned)" : "I Tried This Activity (+15 pts)"}
            </button>
          </div>
          );
        })}
      </div>
      )}
    </div>
  );
}
