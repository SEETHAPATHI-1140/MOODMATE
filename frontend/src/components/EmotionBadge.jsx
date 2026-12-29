import React from "react";
import {
  AlertCircle,
  CloudRain,
  Flame,
  Heart,
  Minus,
  ShieldAlert,
  Sparkles,
  Sun,
  Waves,
  Zap,
} from "lucide-react";

const STYLE_MAP = {
  happiness: {
    bg: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/70",
    Icon: Sun,
  },
  excitement: {
    bg: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/70",
    Icon: Sparkles,
  },
  gratitude: {
    bg: "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-800/70",
    Icon: Heart,
  },
  relief: {
    bg: "bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800/70",
    Icon: Waves,
  },
  sadness: {
    bg: "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-800/70",
    Icon: CloudRain,
  },
  disappointment: {
    bg: "bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-800/70",
    Icon: CloudRain,
  },
  anger: {
    bg: "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800/70",
    Icon: Flame,
  },
  frustration: {
    bg: "bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/60 dark:text-orange-200 dark:border-orange-800/70",
    Icon: Zap,
  },
  fear: {
    bg: "bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-200 dark:border-violet-800/70",
    Icon: ShieldAlert,
  },
  anxiety: {
    bg: "bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-800/70",
    Icon: AlertCircle,
  },
  stress: {
    bg: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/70",
    Icon: Zap,
  },
  embarrassment: {
    bg: "bg-pink-50 text-pink-800 border-pink-200 dark:bg-pink-950/60 dark:text-pink-200 dark:border-pink-800/70",
    Icon: AlertCircle,
  },
  remorse: {
    bg: "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-800/70",
    Icon: Heart,
  },
  neutral: {
    bg: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700",
    Icon: Minus,
  },
};

export function EmotionBadge({ emotion, size = "sm", className = "" }) {
  const key = (emotion || "neutral").toLowerCase().replace("/ calm", "").trim();
  const matched = STYLE_MAP[key] || STYLE_MAP.neutral;
  const Icon = matched.Icon;
  const sizing = size === "lg" ? "px-3.5 py-1.5 text-sm gap-2" : "px-2.5 py-1 text-xs gap-1.5";
  return (
    <span
      className={`inline-flex items-center rounded-full border font-medium whitespace-nowrap ${sizing} ${matched.bg} ${className}`}
    >
      <Icon className={size === "lg" ? "h-4 w-4 shrink-0" : "h-3.5 w-3.5 shrink-0"} aria-hidden="true" />
      <span>{emotion}</span>
    </span>
  );
}
