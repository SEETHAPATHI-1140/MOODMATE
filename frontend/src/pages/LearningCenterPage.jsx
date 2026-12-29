import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, RotateCcw, Scale, Search } from "lucide-react";
import { api } from "../api/client.js";
import { EmotionBadge } from "../components/EmotionBadge.jsx";

export default function LearningCenterPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") === "comparisons" ? "comparisons" : "emotions";
  const [tab, setTab] = useState(initialTab); // emotions | comparisons
  const [emotions, setEmotions] = useState([]);
  const [comparisons, setComparisons] = useState([]);
  const [dueReviews, setDueReviews] = useState([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [toast, setToast] = useState("");

  const switchTab = (next) => {
    setTab(next);
    setSearchParams(next === "comparisons" ? { tab: "comparisons" } : {});
  };

  const loadData = async () => {
    const [eRes, cRes, rRes] = await Promise.all([
      api.get("/api/learning/emotions"),
      api.get("/api/learning/comparisons"),
      api.get("/api/learning/reviews/due"),
    ]);
    setEmotions(eRes.emotions);
    setComparisons(cRes.comparisons);
    setDueReviews(rRes.due || []);
    if (!selected && eRes.emotions.length) setSelected(eRes.emotions[0]);
  };

  const handleReviewDone = async (pairSlug, label, confident) => {
    const res = await api.post("/api/learning/reviews/complete", {
      pair_slug: pairSlug,
      confident,
    });
    setToast(
      confident
        ? `Great recall on "${label}"! +${res.points_awarded} pts — scheduled further ahead.`
        : `Kept "${label}" in today's review queue (+${res.points_awarded} pts).`
    );
    await loadData();
    setTimeout(() => setToast(""), 4500);
  };

  useEffect(() => {
    loadData();
  }, []);

  const markComplete = async (activityType, itemId, label) => {
    const res = await api.post("/api/learning/complete", {
      activity_type: activityType,
      item_id: itemId,
    });
    if (res.already_completed) {
      setToast(`Already completed "${label}"!`);
    } else {
      const badgeNote = res.new_badges?.length
        ? ` Unlocked badge: ${res.new_badges.map((b) => b.name).join(", ")}!`
        : "";
      setToast(`+${res.points_awarded} points for learning "${label}".${badgeNote}`);
      await loadData();
    }
    setTimeout(() => setToast(""), 4000);
  };

  const filteredEmotions = emotions.filter(
    (e) =>
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.definition.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Emotion Learning Center</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Explore what each emotion means, how to spot it, and how similar feelings differ from one another.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => switchTab("emotions")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
              tab === "emotions"
                ? "bg-sky-600 text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
            }`}
          >
            Emotion Library ({emotions.length})
          </button>
          <button
            type="button"
            onClick={() => switchTab("comparisons")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
              tab === "comparisons"
                ? "bg-violet-600 text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
            Compare Pairs ({comparisons.length})
            {dueReviews.length > 0 && (
              <span className="ml-1 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                {dueReviews.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
          {toast}
        </div>
      )}

      {tab === "comparisons" && dueReviews.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-violet-200 bg-violet-50/70 p-4 dark:border-violet-800/70 dark:bg-violet-950/35">
          <p className="text-xs font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
            Spaced-Repetition Review Due ({dueReviews.length})
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {dueReviews.map((rev) => (
              <div
                key={rev.pair_slug}
                className="rounded-xl border border-violet-200 bg-white p-4 dark:border-violet-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">{rev.title}</h3>
                  <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-700 dark:bg-violet-900/60 dark:text-violet-200">
                    Box {rev.box_level}/4
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{rev.key_difference}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleReviewDone(rev.pair_slug, rev.title, true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Got it (+10 pts)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReviewDone(rev.pair_slug, rev.title, false)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Review again soon
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "emotions" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* List */}
          <div className="space-y-3 lg:col-span-5">
            <div className="relative">
              <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search emotions…"
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm dark:border-slate-800 dark:bg-slate-900"
              />
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {filteredEmotions.map((item) => {
                const isSelected = selected?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelected(item)}
                    className={`flex items-center justify-between gap-2 rounded-2xl border p-3.5 text-left transition ${
                      isSelected
                        ? "border-sky-400 bg-sky-50/70 shadow-xs dark:border-sky-600 dark:bg-sky-950/40"
                        : "border-slate-200/80 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
                    }`}
                  >
                    <div className="min-w-0">
                      <EmotionBadge emotion={item.name} />
                      <p className="mt-1.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                        {item.definition}
                      </p>
                    </div>
                    {item.completed && (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" aria-label="Completed" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail Card */}
          <div className="lg:col-span-7">
            {selected && (
              <article className="sticky top-20 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <EmotionBadge emotion={selected.name} size="lg" />
                    <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                      {selected.definition}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => markComplete("emotion_card", selected.id, selected.name)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                      selected.completed
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                        : "bg-sky-600 text-white hover:bg-sky-700"
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {selected.completed ? "Learned (+15 pts earned)" : "Mark Learned (+15 pts)"}
                  </button>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Common causes
                    </h3>
                    <ul className="mt-2 list-inside list-disc space-y-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                      {selected.causes.map((c) => <li key={c}>{c}</li>)}
                    </ul>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Real-life examples
                    </h3>
                    <ul className="mt-2 list-inside list-disc space-y-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                      {selected.examples.map((ex) => <li key={ex}>{ex}</li>)}
                    </ul>
                  </div>

                  <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      How to recognize it
                    </h3>
                    <ul className="mt-2 list-inside list-disc space-y-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                      {selected.how_to_recognize.map((r) => <li key={r}>{r}</li>)}
                    </ul>
                  </div>

                  <div className="rounded-2xl bg-emerald-50/70 p-4 dark:bg-emerald-950/40">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      Healthy ways to respond
                    </h3>
                    <ul className="mt-2 list-inside list-disc space-y-1 text-xs leading-relaxed text-emerald-900 dark:text-emerald-100">
                      {selected.healthy_responses.map((h) => <li key={h}>{h}</li>)}
                    </ul>
                  </div>
                </div>

                <div className="mt-4 rounded-2xl border border-violet-200/80 bg-violet-50/70 p-4 text-xs leading-relaxed text-violet-900 dark:border-violet-800/70 dark:bg-violet-950/40 dark:text-violet-200">
                  <strong>Difference from similar emotions:</strong> {selected.similar_notes}
                </div>
              </article>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {comparisons.map((pair) => (
            <div
              key={pair.id}
              className="flex flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <EmotionBadge emotion={pair.left} />
                    <span className="text-xs font-bold text-slate-400">vs</span>
                    <EmotionBadge emotion={pair.right} />
                  </div>
                  {pair.completed && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                    </span>
                  )}
                </div>

                <h2 className="mt-3 text-lg font-extrabold">{pair.title}</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{pair.key_difference}</p>

                <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800/80 dark:text-slate-400">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Aspect</th>
                        <th className="px-3 py-2 font-semibold">{pair.left}</th>
                        <th className="px-3 py-2 font-semibold">{pair.right}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {pair.table.map((row) => (
                        <tr key={row.aspect}>
                          <td className="px-3 py-2 font-semibold text-slate-600 dark:text-slate-300">{row.aspect}</td>
                          <td className="px-3 py-2">{row.left}</td>
                          <td className="px-3 py-2">{row.right}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs italic text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                  Example: {pair.scenario_example}
                </p>
              </div>

              <button
                type="button"
                onClick={() => markComplete("comparison", pair.id, pair.title)}
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white hover:bg-violet-700"
              >
                <CheckCircle2 className="h-4 w-4" />
                {pair.completed ? "Reviewed (+20 pts earned)" : "I Understand the Difference (+20 pts)"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
