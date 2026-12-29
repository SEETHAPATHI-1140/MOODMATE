import React, { useEffect, useRef, useState } from "react";
import { LifeBuoy, PhoneCall, X } from "lucide-react";
import { api } from "../api/client.js";

const FALLBACK_RESOURCES = [
  {
    id: "trusted-adult",
    title: "Talk to a Trusted Adult",
    description: "Reach out to a parent, guardian, mentor, teacher, or school/college counsellor. You don't have to manage heavy feelings alone.",
    phone: null,
    hours: "Whenever you need support",
  },
  {
    id: "tele-manas",
    title: "Tele-MANAS (India)",
    description: "Free confidential mental health support line (verify locally before public release).",
    phone: "14416",
    hours: "24/7",
  },
  {
    id: "childline",
    title: "Childline India (Under 18)",
    description: "Support helpline for children and teens (verify locally before public release).",
    phone: "1098",
    hours: "24/7",
  },
  {
    id: "emergency",
    title: "Emergency Services",
    description: "If you or someone else is in immediate danger, contact local emergency help.",
    phone: "112",
    hours: "24/7",
  },
];

export function HelpDialog({ open, onClose }) {
  const ref = useRef(null);
  const [resources, setResources] = useState(FALLBACK_RESOURCES);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      api
        .get("/api/emotions/help-resources")
        .then((res) => {
          if (res?.resources?.length) setResources(res.resources);
        })
        .catch(() => {
          // keep fallback offline help numbers visible
        });
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-auto w-[min(92vw,34rem)] rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      aria-labelledby="help-dialog-title"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300">
              <LifeBuoy className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="help-dialog-title" className="text-lg font-bold">
                Need Someone to Talk To?
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Support is always okay to ask for.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close help dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
          <strong>Important:</strong> MoodMate is an educational learning app. No one monitors your
          text entries or journal notes in real time, and this app does not provide medical treatment
          or emergency response.
        </div>

        <div className="mt-4 space-y-3">
          {resources.map((r) => (
            <div
              key={r.id}
              className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{r.title}</h3>
                {r.phone && (
                  <a
                    href={`tel:${r.phone}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                    Call {r.phone}
                  </a>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{r.description}</p>
              {r.hours && (
                <p className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Hours: {r.hours}
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-sky-500 dark:hover:bg-sky-600"
          >
            Close
          </button>
        </div>
      </div>
    </dialog>
  );
}
