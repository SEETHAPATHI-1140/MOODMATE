import React, { useEffect, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";

const PHASES = [
  { label: "Breathe In", seconds: 4, scale: "scale-110", ring: "bg-sky-100 border-sky-400 text-sky-900 dark:bg-sky-950/70 dark:border-sky-500 dark:text-sky-100" },
  { label: "Hold Gently", seconds: 4, scale: "scale-110", ring: "bg-violet-100 border-violet-400 text-violet-900 dark:bg-violet-950/70 dark:border-violet-500 dark:text-violet-100" },
  { label: "Breathe Out", seconds: 4, scale: "scale-90", ring: "bg-emerald-100 border-emerald-400 text-emerald-900 dark:bg-emerald-950/70 dark:border-emerald-500 dark:text-emerald-100" },
  { label: "Rest", seconds: 4, scale: "scale-90", ring: "bg-teal-100 border-teal-400 text-teal-900 dark:bg-teal-950/70 dark:border-teal-500 dark:text-teal-100" },
];

export function BreathingTimer({ onCycleComplete }) {
  const [running, setRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secLeft, setSecLeft] = useState(4);
  const [cycles, setCycles] = useState(0);

  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => {
      setSecLeft((prev) => {
        if (prev > 1) return prev - 1;
        setPhaseIdx((pIdx) => {
          const next = (pIdx + 1) % PHASES.length;
          if (next === 0) {
            setCycles((c) => {
              const updated = c + 1;
              if (updated === 2 && onCycleComplete) onCycleComplete();
              return updated;
            });
          }
          return next;
        });
        return 4;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, onCycleComplete]);

  const phase = PHASES[phaseIdx];

  const reset = () => {
    setRunning(false);
    setPhaseIdx(0);
    setSecLeft(4);
    setCycles(0);
  };

  return (
    <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50/80 p-6 dark:border-slate-800 dark:bg-slate-900/60">
      <div className="flex h-44 w-44 items-center justify-center">
        <div
          className={`mm-breath-ring flex h-36 w-36 flex-col items-center justify-center rounded-full border-4 shadow-lg ${phase.ring} ${running ? phase.scale : "scale-100"}`}
          aria-live="polite"
        >
          <span className="text-sm font-semibold">{running ? phase.label : "Ready?"}</span>
          <span className="mt-1 text-3xl font-bold tabular-nums">{running ? secLeft : "4"}</span>
          <span className="text-[11px] opacity-75">seconds</span>
        </div>
      </div>

      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        Completed cycles: <strong className="text-slate-700 dark:text-slate-200">{cycles}</strong> (stop anytime if lightheaded)
      </p>

      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
        >
          {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {running ? "Pause" : "Start Breathing"}
        </button>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          aria-label="Reset breathing timer"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
      </div>
    </div>
  );
}
