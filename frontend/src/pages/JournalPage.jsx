import React, { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { AlertTriangle, LifeBuoy, Lock, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { api } from "../api/client.js";
import { ConfirmDialog } from "../components/ConfirmDialog.jsx";
import { EmotionBadge } from "../components/EmotionBadge.jsx";
import { VoiceInputButton } from "../components/VoiceInputButton.jsx";

const EMOTION_OPTIONS = [
  "Happiness",
  "Excitement",
  "Gratitude",
  "Relief",
  "Neutral / Calm",
  "Stress",
  "Anxiety",
  "Fear",
  "Frustration",
  "Anger",
  "Disappointment",
  "Sadness",
  "Embarrassment",
  "Remorse",
];

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function JournalPage() {
  const { openHelp } = useOutletContext() || {};
  const [entries, setEntries] = useState([]);
  const [search, setSearch] = useState("");
  const [filterEmotion, setFilterEmotion] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [emotion, setEmotion] = useState("Neutral / Calm");
  const [intensity, setIntensity] = useState(3);
  const [reason, setReason] = useState("");
  const [reflection, setReflection] = useState("");
  const [entryDate, setEntryDate] = useState(todayISO());
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [crisisHit, setCrisisHit] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);

  const loadEntries = async () => {
    const params = new URLSearchParams();
    if (filterEmotion) params.set("emotion", filterEmotion);
    if (search.trim()) params.set("search", search.trim());
    const qs = params.toString() ? `?${params.toString()}` : "";
    const rows = await api.get(`/api/journal${qs}`);
    setEntries(rows);
  };

  useEffect(() => {
    loadEntries().catch((err) => setError(err.message));
  }, [filterEmotion]);

  const resetForm = () => {
    setEditingId(null);
    setEmotion("Neutral / Calm");
    setIntensity(3);
    setReason("");
    setReflection("");
    setEntryDate(todayISO());
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setCrisisHit(false);
    const body = {
      emotion,
      intensity: Number(intensity),
      reason: reason.trim(),
      reflection: reflection.trim(),
      entry_date: entryDate,
    };
    try {
      if (editingId) {
        const updated = await api.put(`/api/journal/${editingId}`, body);
        setMessage("Journal entry updated.");
        if (updated.crisis_flagged) setCrisisHit(true);
      } else {
        const created = await api.post("/api/journal", body);
        setMessage("Journal entry saved privately (+10 pts).");
        if (created.crisis_flagged) setCrisisHit(true);
      }
      resetForm();
      await loadEntries();
    } catch (err) {
      setError(err.message || "Could not save entry.");
    }
  };

  const startEdit = (entry) => {
    setEditingId(entry.id);
    setEmotion(entry.emotion);
    setIntensity(entry.intensity);
    setReason(entry.reason);
    setReflection(entry.reflection);
    setEntryDate(entry.entry_date);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const confirmDelete = async () => {
    if (!pendingDeleteId) return;
    await api.del(`/api/journal/${pendingDeleteId}`);
    if (editingId === pendingDeleteId) resetForm();
    setPendingDeleteId(null);
    await loadEntries();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Personal Emotion Journal</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Optional daily space to notice patterns, reasons, and reflections. Only you can view, edit, or delete your entries.
        </p>
      </div>

      <div className="flex items-center gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200">
        <Lock className="h-4 w-4 shrink-0" />
        <span>
          Privacy note: Entries are scoped strictly to your account and are never used to train ML models. No one monitors notes in real time.
        </span>
      </div>

      {crisisHit && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-100">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="text-xs sm:text-sm">
              Your entry mentions intense distress. Please consider reaching out to a trusted adult, counsellor, or helpline—you don&rsquo;t have to handle this alone.
            </p>
          </div>
          {openHelp && (
            <button
              type="button"
              onClick={openHelp}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
            >
              <LifeBuoy className="h-4 w-4" /> Get Support
            </button>
          )}
        </div>
      )}

      {/* Entry Form */}
      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="text-base font-bold">
          {editingId ? "Edit Journal Entry" : "Add an Optional Reflection"}
        </h2>

        {error && (
          <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/60 dark:text-rose-200">
            {error}
          </p>
        )}
        {message && (
          <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200">
            {message}
          </p>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="j-emotion" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Emotion
            </label>
            <select
              id="j-emotion"
              value={emotion}
              onChange={(e) => setEmotion(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              {EMOTION_OPTIONS.map((em) => (
                <option key={em} value={em}>{em}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="j-date" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Date
            </label>
            <input
              id="j-date"
              type="date"
              required
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div>
            <label htmlFor="j-intensity" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Intensity: {intensity} / 5
            </label>
            <input
              id="j-intensity"
              type="range"
              min={1}
              max={5}
              value={intensity}
              onChange={(e) => setIntensity(e.target.value)}
              className="mt-2.5 w-full accent-sky-600"
            />
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="j-reason" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Main reason or situation
          </label>
          <input
            id="j-reason"
            type="text"
            required
            maxLength={160}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Example: Examination preparation, spending time with friends, completed project"
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="j-reflection" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Personal reflection (optional)
            </label>
            <VoiceInputButton
              label="Voice note"
              onTranscript={(spoken) =>
                setReflection((prev) => (prev ? `${prev} ${spoken}` : spoken))
              }
            />
          </div>
          <textarea
            id="j-reflection"
            rows={3}
            maxLength={2000}
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="What helped, what did you notice, or what small step feels right next?"
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-700"
          >
            <Plus className="h-4 w-4" />
            {editingId ? "Update Entry" : "Save Entry"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") loadEntries();
            }}
            placeholder="Search reasons or notes…"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm dark:border-slate-800 dark:bg-slate-900"
          />
        </div>
        <select
          value={filterEmotion}
          onChange={(e) => setFilterEmotion(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <option value="">All emotions</option>
          {EMOTION_OPTIONS.map((em) => (
            <option key={em} value={em}>{em}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={loadEntries}
          className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white dark:bg-slate-700"
        >
          Search
        </button>
      </div>

      {/* Entries */}
      <div className="space-y-3">
        {entries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
            No journal entries yet. Writing is always optional—start whenever you feel like reflecting.
          </div>
        ) : (
          entries.map((entry) => (
            <article
              key={entry.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <EmotionBadge emotion={entry.emotion} />
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {entry.entry_date}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    Intensity {entry.intensity}/5
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => startEdit(entry)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-sky-50 hover:text-sky-600 dark:hover:bg-sky-950/60"
                    aria-label="Edit entry"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingDeleteId(entry.id)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60"
                    aria-label="Delete entry"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <h3 className="mt-2.5 text-sm font-bold">{entry.reason}</h3>
              {entry.reflection && (
                <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {entry.reflection}
                </p>
              )}
            </article>
          ))
        )}
      </div>

      <ConfirmDialog
        open={pendingDeleteId !== null}
        title="Delete journal entry?"
        message="This reflection will be permanently removed from your private journal."
        confirmLabel="Delete Entry"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setPendingDeleteId(null)}
      />
    </div>
  );
}
