import React, { useEffect, useState } from "react";
import { Award, Brain, CheckCircle2, History, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { api } from "../api/client.js";
import { EmotionBadge } from "../components/EmotionBadge.jsx";

const LEVELS = [
  { id: "beginner", label: "Beginner", desc: "Core everyday student situations", color: "emerald" },
  { id: "intermediate", label: "Intermediate", desc: "Distinguishing similar emotions", color: "sky" },
  { id: "advanced", label: "Advanced", desc: "Mixed & overlapping feelings", color: "violet" },
  { id: "pre_check", label: "Pre-Check", desc: "Baseline unseen skill check", color: "amber" },
  { id: "post_check", label: "Post-Check", desc: "Follow-up unseen skill check", color: "indigo" },
];

export default function QuizPage() {
  const [level, setLevel] = useState("beginner");
  const [scenarios, setScenarios] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadLevel = async (lvl) => {
    setError("");
    setResult(null);
    setAnswers({});
    try {
      const [sRes, hRes] = await Promise.all([
        api.get(`/api/learning/scenarios?level=${lvl}`),
        api.get("/api/learning/quizzes/history"),
      ]);
      setScenarios(sRes.scenarios);
      setHistory(hRes);
    } catch (err) {
      setError(err.message || "Could not load quiz.");
    }
  };

  useEffect(() => {
    loadLevel(level);
  }, [level]);

  const toggleOption = (scenario, option) => {
    setAnswers((prev) => {
      const current = prev[scenario.id] || [];
      if (scenario.multi_select) {
        const exists = current.includes(option);
        return {
          ...prev,
          [scenario.id]: exists ? current.filter((x) => x !== option) : [...current, option],
        };
      }
      return { ...prev, [scenario.id]: [option] };
    });
  };

  const allAnswered = scenarios.length > 0 && scenarios.every((s) => (answers[s.id] || []).length > 0);

  const handleSubmit = async () => {
    setError("");
    setBusy(true);
    try {
      const payload = {
        level,
        answers: scenarios.map((s) => ({
          scenario_id: s.id,
          selected_options: answers[s.id] || [],
        })),
      };
      const res = await api.post("/api/learning/quizzes/submit", payload);
      setResult(res);
      const hRes = await api.get("/api/learning/quizzes/history");
      setHistory(hRes);
    } catch (err) {
      setError(err.message || "Could not submit quiz.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Scenario-Based Quiz</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Practise naming emotions in real-life situations. After submitting, you&rsquo;ll see why more than one emotion can be valid.
        </p>
      </div>

      {/* Level tabs */}
      <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {LEVELS.map((lvl) => (
          <button
            key={lvl.id}
            type="button"
            onClick={() => setLevel(lvl.id)}
            className={`rounded-2xl border p-3.5 text-left transition ${
              level === lvl.id
                ? "border-sky-500 bg-sky-50/80 shadow-xs dark:border-sky-500 dark:bg-sky-950/50"
                : "border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900"
            }`}
          >
            <p className="text-sm font-bold">{lvl.label}</p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{lvl.desc}</p>
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Results View */}
      {result ? (
        <div className="space-y-5">
          <div className="rounded-3xl bg-gradient-to-br from-emerald-500 via-teal-500 to-sky-600 p-6 text-white shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
                  {level.replace("_", " ")} Complete
                </p>
                <h2 className="mt-1 text-3xl font-extrabold">
                  {result.score} / {result.total_questions} ({result.percentage}%)
                </h2>
                <p className="mt-1 text-sm text-emerald-50">
                  +{result.points_awarded} learning points earned · Total: {result.total_points} pts
                </p>
              </div>
              <button
                type="button"
                onClick={() => loadLevel(level)}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-teal-700 hover:bg-emerald-50"
              >
                <RotateCcw className="h-4 w-4" /> Try Again
              </button>
            </div>
            {result.new_badges?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {result.new_badges.map((b) => (
                  <span
                    key={b.id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur"
                  >
                    <Award className="h-3.5 w-3.5" /> Badge Unlocked: {b.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            {result.feedback.map((item, idx) => (
              <div
                key={item.scenario_id}
                className={`rounded-2xl border p-5 ${
                  item.correct
                    ? "border-emerald-200 bg-white dark:border-emerald-800/70 dark:bg-slate-900"
                    : "border-amber-200 bg-white dark:border-amber-800/70 dark:bg-slate-900"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-slate-400">Scenario {idx + 1}</p>
                    <p className="mt-1 text-sm font-semibold">{item.prompt}</p>
                  </div>
                  {item.correct ? (
                    <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-500" />
                  ) : (
                    <XCircle className="h-6 w-6 shrink-0 text-amber-500" />
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-500">Your choice:</span>
                  {item.selected_options.map((o) => <EmotionBadge key={o} emotion={o} />)}
                  <span className="ml-2 font-semibold text-slate-500">Best fit:</span>
                  {item.valid_answers.map((o) => <EmotionBadge key={o} emotion={o} />)}
                </div>

                <p className="mt-3 text-sm text-slate-700 dark:text-slate-200">{item.explanation}</p>
                <p className="mt-2 rounded-xl bg-violet-50/70 px-3 py-2 text-xs text-violet-900 dark:bg-violet-950/40 dark:text-violet-200">
                  <strong>Why multiple emotions can be valid:</strong> {item.multi_emotion_note}
                </p>
                <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  Helpful response tip: {item.tip}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {scenarios.map((s, idx) => {
            const chosen = answers[s.id] || [];
            return (
              <div
                key={s.id}
                className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <Brain className="h-3.5 w-3.5" /> Scenario {idx + 1} of {scenarios.length}
                  </span>
                  {s.multi_select && (
                    <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                      Select one or more
                    </span>
                  )}
                </div>

                <p className="mt-3 text-base font-bold leading-snug">{s.prompt}</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{s.question}</p>

                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {s.options.map((opt) => {
                    const active = chosen.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => toggleOption(s, opt)}
                        aria-pressed={active}
                        className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition ${
                          active
                            ? "border-sky-500 bg-sky-50 text-sky-900 ring-2 ring-sky-200 dark:border-sky-400 dark:bg-sky-950/60 dark:text-sky-100 dark:ring-sky-900"
                            : "border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200"
                        }`}
                      >
                        <span>{opt}</span>
                        {active && <CheckCircle2 className="h-4 w-4 text-sky-600 dark:text-sky-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {allAnswered ? "All scenarios answered! Ready to check your answers." : "Please pick an answer for every scenario above."}
            </span>
            <button
              type="button"
              disabled={!allAnswered || busy}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-violet-600 px-6 py-2.5 text-sm font-bold text-white shadow hover:from-sky-700 hover:to-violet-700 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {busy ? "Checking…" : "Submit & See Explanations"}
            </button>
          </div>
        </div>
      )}

      {/* Quiz History */}
      {history.length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <History className="h-4 w-4 text-sky-500" /> Recent Quiz Attempts
          </h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {history.slice(0, 6).map((q) => (
              <div
                key={q.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/60"
              >
                <div>
                  <p className="font-bold capitalize">{q.level.replace("_", " ")}</p>
                  <p className="text-[11px] text-slate-500">{new Date(q.completed_at).toLocaleDateString()}</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                  {q.score}/{q.total_questions} ({q.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
