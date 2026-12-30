import React from "react";
import { ShieldCheck } from "lucide-react";

export const GENDER_OPTIONS = [
  "Prefer not to say",
  "Female",
  "Male",
  "Non-binary",
  "Other",
];

export const EDUCATION_OPTIONS = [
  "School (Grades 8–10)",
  "Higher Secondary (Grades 11–12)",
  "College / Undergraduate (UG)",
  "University / Postgraduate (PG)",
  "Young Adult / Working",
];

export const GOAL_OPTIONS = [
  "Manage exam & study stress",
  "Understand and name my emotions clearly",
  "Build calm daily habits",
  "Handle friendships & social situations better",
  "Track my personal growth & self-awareness",
];

export function calculateAge(dobStr) {
  if (!dobStr) return "";
  const dob = new Date(`${dobStr}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return "";
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? String(age) : "";
}

export function StudentProfileFields({ values, onChange, required = false, idPrefix = "prof" }) {
  const handleDobChange = (nextDob) => {
    const computedAge = calculateAge(nextDob);
    onChange({
      ...values,
      date_of_birth: nextDob,
      age: computedAge,
    });
  };

  const ageNum = Number(values.age);
  const showMinorNote = values.age !== "" && !Number.isNaN(ageNum) && ageNum > 0 && ageNum < 18;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-dob`} className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Date of birth {required && <span className="text-rose-500">*</span>}
          </label>
          <input
            id={`${idPrefix}-dob`}
            type="date"
            required={required}
            max={new Date().toISOString().slice(0, 10)}
            value={values.date_of_birth || ""}
            onChange={(e) => handleDobChange(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <div>
          <label htmlFor={`${idPrefix}-age`} className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Age <span className="font-normal text-slate-400">(auto-calculated)</span>
          </label>
          <input
            id={`${idPrefix}-age`}
            type="number"
            min={10}
            max={99}
            readOnly={Boolean(values.date_of_birth)}
            value={values.age || ""}
            onChange={(e) => onChange({ ...values, age: e.target.value })}
            placeholder="Pick date of birth"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200"
          />
        </div>
      </div>

      {showMinorNote && (
        <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50/80 px-3 py-2 text-[11px] text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/40 dark:text-sky-200">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Under 18 note: MoodMate is an educational learning tool. Please ensure a parent or guardian knows you use this app, and never share sensitive personal details in notes.
          </span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-gender`} className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Gender
          </label>
          <select
            id={`${idPrefix}-gender`}
            value={values.gender || ""}
            onChange={(e) => onChange({ ...values, gender: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="">Select gender (optional)</option>
            {GENDER_OPTIONS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${idPrefix}-edu`} className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Education level {required && <span className="text-rose-500">*</span>}
          </label>
          <select
            id={`${idPrefix}-edu`}
            required={required}
            value={values.education_level || ""}
            onChange={(e) => onChange({ ...values, education_level: e.target.value })}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="">Select level</option>
            {EDUCATION_OPTIONS.map((ed) => (
              <option key={ed} value={ed}>{ed}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-inst`} className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            School / College name
          </label>
          <input
            id={`${idPrefix}-inst`}
            type="text"
            maxLength={120}
            value={values.institution || ""}
            onChange={(e) => onChange({ ...values, institution: e.target.value })}
            placeholder="e.g. RMK Engineering College"
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <div>
          <label htmlFor={`${idPrefix}-dept`} className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Year / Department / Grade
          </label>
          <input
            id={`${idPrefix}-dept`}
            type="text"
            maxLength={80}
            value={values.department_or_grade || ""}
            onChange={(e) => onChange({ ...values, department_or_grade: e.target.value })}
            placeholder="e.g. B.Tech AI&DS — 1st Year"
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
      </div>

      <div>
        <label htmlFor={`${idPrefix}-goal`} className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
          Main goal with MoodMate
        </label>
        <select
          id={`${idPrefix}-goal`}
          value={values.primary_goal || ""}
          onChange={(e) => onChange({ ...values, primary_goal: e.target.value })}
          className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="">Choose a goal (optional)</option>
          {GOAL_OPTIONS.map((goal) => (
            <option key={goal} value={goal}>{goal}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
