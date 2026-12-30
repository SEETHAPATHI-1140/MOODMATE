import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Moon, Save, Sparkles, Sun, Trash2 } from "lucide-react";
import { api } from "../api/client.js";
import { ConfirmDialog } from "../components/ConfirmDialog.jsx";
import { StudentProfileFields } from "../components/StudentProfileFields.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";

export default function SettingsPage() {
  const { user, setUser, logout, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || "");
  const [profileValues, setProfileValues] = useState({
    date_of_birth: user?.date_of_birth || "",
    age: user?.age ? String(user.age) : "",
    gender: user?.gender || "",
    education_level: user?.education_level || "",
    institution: user?.institution || "",
    department_or_grade: user?.department_or_grade || "",
    primary_goal: user?.primary_goal || "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [sampleBusy, setSampleBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setProfileValues({
      date_of_birth: user.date_of_birth || "",
      age: user.age ? String(user.age) : "",
      gender: user.gender || "",
      education_level: user.education_level || "",
      institution: user.institution || "",
      department_or_grade: user.department_or_grade || "",
      primary_goal: user.primary_goal || "",
    });
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const updated = await api.put("/api/auth/me", {
        name: name.trim(),
        preferred_theme: theme,
        date_of_birth: profileValues.date_of_birth || null,
        age: profileValues.age ? Number(profileValues.age) : null,
        gender: profileValues.gender || "",
        education_level: profileValues.education_level || "",
        institution: profileValues.institution || "",
        department_or_grade: profileValues.department_or_grade || "",
        primary_goal: profileValues.primary_goal || "",
        profile_completed: Boolean(profileValues.date_of_birth || profileValues.education_level),
      });
      setUser(updated);
      setMessage("Profile details saved.");
    } catch (err) {
      setError(err.message || "Could not update settings.");
    }
  };

  const handleThemeSelect = async (nextTheme) => {
    setTheme(nextTheme);
    try {
      const updated = await api.put("/api/auth/me", { preferred_theme: nextTheme });
      setUser(updated);
    } catch {
      // keep local preference applied
    }
  };

  const handleExport = async () => {
    try {
      const data = await api.get("/api/auth/me/export");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `moodmate-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage("Exported your data as JSON.");
    } catch (err) {
      setError(err.message || "Export failed.");
    }
  };

  const handleLoadSample = async () => {
    setError("");
    setMessage("");
    setSampleBusy(true);
    try {
      const res = await api.post("/api/progress/load-sample-journey", {});
      setMessage(res.message);
      await refreshUser();
    } catch (err) {
      setError(err.message || "Could not load sample journey.");
    } finally {
      setSampleBusy(false);
    }
  };

  const confirmDeleteAccount = async () => {
    setDeleteDialogOpen(false);
    try {
      await api.del("/api/auth/me");
      logout();
      navigate("/");
    } catch (err) {
      setError(err.message || "Could not delete account.");
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Profile &amp; Settings</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage your profile, theme preference, exported data, and privacy controls.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
          {message}
        </div>
      )}

      {/* Profile Form */}
      <form
        onSubmit={handleSave}
        className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="text-base font-bold">Profile</h2>
        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="s-name" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Display name
            </label>
            <input
              id="s-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Email</label>
            <input
              type="email"
              readOnly
              value={user?.email || ""}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400"
            />
          </div>

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Student Details
            </h3>
            <StudentProfileFields
              values={profileValues}
              onChange={setProfileValues}
              required={false}
              idPrefix="settings"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-700"
          >
            <Save className="h-4 w-4" /> Save Changes
          </button>
        </div>
      </form>

      {/* Theme */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold">Appearance</h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleThemeSelect("light")}
            className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold ${
              theme === "light"
                ? "border-sky-500 bg-sky-50 text-sky-800"
                : "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            <Sun className="h-4 w-4" /> Light Mode
          </button>
          <button
            type="button"
            onClick={() => handleThemeSelect("dark")}
            className={`flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold ${
              theme === "dark"
                ? "border-sky-500 bg-sky-950/60 text-sky-200"
                : "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            <Moon className="h-4 w-4" /> Dark Mode
          </button>
        </div>
      </div>

      {/* Demo / Presentation Helper */}
      <div className="rounded-3xl border border-violet-200/80 bg-violet-50/50 p-6 shadow-xs dark:border-violet-800/70 dark:bg-violet-950/25">
        <h2 className="text-base font-bold">Demo / Showcase Helper (Optional)</h2>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
          Presenting MoodMate to faculty or reviewers? Load Rahul&rsquo;s 4-day sample week (labelled <code>[Sample]</code>) plus one due review pair to preview populated charts and spaced repetition. You can edit or delete them anytime in your Journal.
        </p>
        <button
          type="button"
          disabled={sampleBusy}
          onClick={handleLoadSample}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-violet-700 disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" />
          {sampleBusy ? "Loading…" : "Load Sample Student Week"}
        </button>
      </div>

      {/* Data Controls */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold">Privacy &amp; Data Controls</h2>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          Your private journal entries are never used for model training. You can download a copy of all your records or permanently delete your account anytime.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-4 w-4" /> Export My Data (JSON)
          </button>
          <button
            type="button"
            onClick={() => setDeleteDialogOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
          >
            <Trash2 className="h-4 w-4" /> Delete Account &amp; Data
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Delete your account?"
        message="This permanently removes your MoodMate account, journal entries, emotion checks, quiz history, and badges. This cannot be undone."
        confirmLabel="Permanently Delete"
        destructive
        onConfirm={confirmDeleteAccount}
        onCancel={() => setDeleteDialogOpen(false)}
      />
    </div>
  );
}
