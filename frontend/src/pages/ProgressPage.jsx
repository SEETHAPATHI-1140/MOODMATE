import React, { useEffect, useState } from "react";
import { Award, Flame, Info, Lock, Trophy } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../api/client.js";

const PIE_COLORS = ["#38bdf8", "#8b5cf6", "#10b981", "#f59e0b", "#f43f5e", "#6366f1", "#14b8a6"];

export default function ProgressPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/api/progress/dashboard")
      .then(setData)
      .catch((err) => setError(err.message || "Could not load progress."));
  }, []);

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
        {error}
      </div>
    );
  }

  if (!data) {
    return <p className="text-sm text-slate-500">Loading your progress charts…</p>;
  }

  const s = data.summary;
  const pctToNext = s.next_level_points ? Math.min(100, Math.round((s.points / s.next_level_points) * 100)) : 100;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Progress &amp; Gamification</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Track your emotional learning journey, skill checks, trends, and achievement badges.
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50/80 px-4 py-3 text-xs text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/40 dark:text-sky-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{data.disclaimer}</span>
      </div>

      {/* Level Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-indigo-600 via-sky-600 to-emerald-500 p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
              <Trophy className="h-7 w-7" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-100">
                Level {s.level}
              </p>
              <h2 className="text-2xl font-extrabold">{s.level_title}</h2>
              <p className="text-xs text-sky-100">
                {s.points} points earned
                {s.next_level_points ? ` · ${s.next_level_points - s.points} pts to next level` : " · Max level reached!"}
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-2 rounded-2xl bg-white/20 px-4 py-2 text-sm font-bold backdrop-blur">
            <Flame className="h-4 w-4 text-amber-200" />
            {s.current_streak}-day streak (Best: {s.longest_streak})
          </div>
        </div>
        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/25">
          <div className="h-full rounded-full bg-white transition-all" style={{ width: `${pctToNext}%` }} />
        </div>
      </div>

      {/* Pre vs Post skill check */}
      {(data.skill_comparison.pre_check || data.skill_comparison.post_check) && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold">Emotion-Naming Skill Check (Pre vs. Post)</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Unseen parallel scenario sets from the Quiz tab to reflect on how your naming skill changed.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
              <p className="text-xs font-semibold text-slate-500">Pre-Check Baseline</p>
              <p className="mt-1 text-2xl font-extrabold">
                {data.skill_comparison.pre_check
                  ? `${data.skill_comparison.pre_check.score}/${data.skill_comparison.pre_check.total} (${data.skill_comparison.pre_check.percentage}%)`
                  : "Not taken yet"}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800/70 dark:bg-emerald-950/40">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Post-Check Follow-Up</p>
              <p className="mt-1 text-2xl font-extrabold">
                {data.skill_comparison.post_check
                  ? `${data.skill_comparison.post_check.score}/${data.skill_comparison.post_check.total} (${data.skill_comparison.post_check.percentage}%)`
                  : "Not taken yet"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold">Weekly Emotion Check-Ins</h2>
          <div className="mt-4 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.weekly_trend}>
                <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip contentStyle={{ borderRadius: "12px", fontSize: "12px" }} />
                <Area type="monotone" dataKey="entries" stroke="#0284c7" fill="#38bdf8" fillOpacity={0.25} strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold">Most Frequently Recorded Emotions</h2>
          {data.top_emotions.length ? (
            <div className="mt-4 grid items-center gap-4 sm:grid-cols-2">
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.top_emotions}
                      dataKey="count"
                      nameKey="emotion"
                      innerRadius={45}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {data.top_emotions.map((entry, idx) => (
                        <Cell key={entry.emotion} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: "12px", fontSize: "12px" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-1.5 text-xs">
                {data.top_emotions.map((item, idx) => (
                  <li key={item.emotion} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-medium">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                      />
                      {item.emotion}
                    </span>
                    <span className="font-bold tabular-nums">{item.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
              Try an AI Emotion Check or add a journal entry to see your patterns here.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold">Monthly Activity (Last 4 Weeks)</h2>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly_trend}>
                <XAxis dataKey="period" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip contentStyle={{ borderRadius: "12px", fontSize: "12px" }} />
                <Bar dataKey="activities" fill="#8b5cf6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold">Scenario Quiz Scores (%)</h2>
          {data.quiz_trend.length ? (
            <div className="mt-4 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.quiz_trend}>
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <Tooltip contentStyle={{ borderRadius: "12px", fontSize: "12px" }} />
                  <Bar dataKey="percentage" fill="#10b981" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
              Complete a scenario quiz to chart your scores over time.
            </p>
          )}
        </div>
      </div>

      {/* Achievement Badges */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Achievement Badges</h2>
          <span className="text-xs font-semibold text-slate-500">
            {s.unlocked_badges_count} / {s.total_badges_count} unlocked
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.badges.map((b) => (
            <div
              key={b.id}
              className={`rounded-2xl border p-4 transition ${
                b.unlocked
                  ? "border-amber-200 bg-amber-50/70 dark:border-amber-800/70 dark:bg-amber-950/30"
                  : "border-slate-200 bg-slate-50/50 opacity-70 dark:border-slate-800 dark:bg-slate-800/30"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-bold">
                  {b.unlocked ? (
                    <Award className="h-5 w-5 text-amber-500" />
                  ) : (
                    <Lock className="h-4 w-4 text-slate-400" />
                  )}
                  {b.name}
                </span>
                <span className="text-[10px] font-semibold uppercase text-slate-500">
                  {b.criteria}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">{b.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
