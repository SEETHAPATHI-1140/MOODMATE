import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Mic, MicOff } from "lucide-react";

const ERROR_MESSAGES = {
  "not-allowed": "Microphone permission was denied. Allow mic access in your browser settings and try again.",
  "service-not-allowed": "Speech recognition is blocked by this browser. Try opening http://localhost:5173 in Chrome or Edge.",
  "audio-capture": "No microphone was found on this device. Check that a mic is connected and enabled.",
  "no-speech": "Didn't hear anything—try speaking clearly right after clicking Speak.",
  network: "Speech service couldn't connect (needs internet in Chrome/Edge, or open http://localhost:5173).",
  aborted: "",
};

/**
 * Browser Web Speech API microphone input (converts speech -> text for GoEmotions ML).
 * No separate voice dataset download is needed for speech-to-text emotion checks.
 * Shows clear, actionable messages when blocked by HTTP (insecure origin) or mic permissions.
 */
export function VoiceInputButton({ onTranscript, label = "Speak" }) {
  const SpeechRec =
    typeof window !== "undefined"
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const [listening, setListening] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const recRef = useRef(null);

  useEffect(() => {
    return () => {
      try {
        recRef.current?.stop();
      } catch {
        // ignore cleanup errors
      }
    };
  }, []);

  if (!SpeechRec) return null;

  const isLocalhost =
    typeof window !== "undefined" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
  const isSecure = typeof window !== "undefined" && (window.isSecureContext || isLocalhost);

  const toggle = async () => {
    setErrorMsg("");
    setStatusMsg("");

    if (listening) {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }

    if (!isSecure) {
      setErrorMsg(
        `Voice input is blocked by browsers on plain http://${window.location.host}. On this PC, open http://localhost:5173/detect instead (or use HTTPS on your phone).`
      );
      return;
    }

    // Explicitly request mic permission first so permission issues show immediately
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
      } catch (err) {
        if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
          setErrorMsg(ERROR_MESSAGES["not-allowed"]);
        } else if (err?.name === "NotFoundError") {
          setErrorMsg(ERROR_MESSAGES["audio-capture"]);
        } else {
          setErrorMsg(`Could not access microphone (${err?.name || "unknown error"}).`);
        }
        return;
      }
    }

    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let finalText = "";

    rec.onstart = () => {
      setListening(true);
      setStatusMsg("Listening… speak now");
    };

    rec.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const chunk = event.results[i][0]?.transcript || "";
        if (event.results[i].isFinal) {
          finalText += `${chunk} `;
        } else {
          interim += chunk;
        }
      }
      const preview = interim.trim() || finalText.trim();
      if (preview) setStatusMsg(`Heard: "${preview}"`);
    };

    rec.onerror = (event) => {
      const code = event?.error || "unknown";
      const friendly =
        code in ERROR_MESSAGES
          ? ERROR_MESSAGES[code]
          : `Voice input error (${code}). Try Chrome/Edge on http://localhost:5173.`;
      if (friendly) setErrorMsg(friendly);
      setStatusMsg("");
      setListening(false);
    };

    rec.onend = () => {
      setListening(false);
      const cleaned = finalText.trim();
      if (cleaned && onTranscript) {
        onTranscript(cleaned);
        setStatusMsg("Added to text box!");
        setTimeout(() => setStatusMsg(""), 2500);
      } else {
        setStatusMsg("");
      }
    };

    recRef.current = rec;
    try {
      rec.start();
    } catch (err) {
      setListening(false);
      setErrorMsg(`Could not start speech recognition: ${err?.message || "try again"}.`);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1.5">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={listening}
        title={listening ? "Stop voice input" : "Speak instead of typing"}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
          listening
            ? "animate-pulse border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-200"
            : "border-slate-200 bg-slate-50 text-slate-600 hover:border-sky-300 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
        }`}
      >
        {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
        <span>{listening ? "Stop listening" : label}</span>
      </button>

      {statusMsg && (
        <span className="max-w-xs text-right text-[11px] font-medium text-sky-700 dark:text-sky-300" aria-live="polite">
          {statusMsg}
        </span>
      )}

      {errorMsg && (
        <div
          className="flex max-w-sm items-start gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-left text-[11px] text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
    </div>
  );
}
