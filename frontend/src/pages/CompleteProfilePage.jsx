import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, GraduationCap, Lock, Sparkles } from "lucide-react";
import { api } from "../api/client.js";
import { StudentProfileFields } from "../components/StudentProfileFields.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function CompleteProfilePage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState({
    date_of_birth: user?.date_of_birth || "",
    age: user?.age ? String(user.age) : "",
    gender: user?.gender || "",
    education_level: user?.education_level || "",
    institution: user?.institution || "",
    department_or_grade: user?.department_or_grade || "",
    primary_goal: user?.primary_goal || "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const payload = {
        date_of_birth: values.date_of_birth || null,
        age: values.age ? Number(values.age) : null,
        gender: values.gender || "",
        education_level: values.education_level || "",
        institution: values.institution || "",
        department_or_grade: values.department_or_grade || "",
        primary_goal: values.primary_goal || "",
        profile_completed: true,
      };
      const updated = await api.put("/api/auth/me", payload);
      setUser(updated);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Could not save your profile details.");
    } finally {
      setBusy(false);
    }
  };

  const handleSkip = () => {
    navigate("/dashboard");
  };

  return (
    <div className="mm-gradient-hero flex min-h-screen items-center justify-center bg-[var(--mm-bg)] px-4 py-10">
      <div className="w-full max-w-2xl rounded-3xl border border-slate-200/80 bg-white p-7 shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 via-indigo-500 to-emerald-400 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight">MoodMate</span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-[11px] font-semibold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
            <GraduationCap className="h-3.5 w-3.5" />
            Step 2 of 2
          </span>
        </div>

        <h1 className="mt-5 text-2xl font-extrabold sm:text-3xl">
          Welcome, {user?.name || "Student"}! Complete your profile
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Share a few basic student details so MoodMate can personalize your learning experience. You can update or delete these anytime in Settings.
        </p>

        {error && (
          <div
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
            role="alert"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <StudentProfileFields values={values} onChange={setValues} required idPrefix="onb" />

          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
            <Lock className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>
              Minimum necessary data only. Your details stay inside your account, are never sold, and can be exported or deleted anytime.
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleSkip}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              Skip for now
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-md hover:from-sky-700 hover:to-indigo-700 disabled:opacity-60"
            >
              {busy ? "Saving…" : "Save & Go to Dashboard"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
