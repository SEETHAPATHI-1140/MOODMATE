import React, { useEffect, useRef, useState } from "react";
import { AudioWaveform, Info, Mic, Square, Upload } from "lucide-react";
import { apiUrl, getToken } from "../api/client.js";
import { EmotionBadge } from "./EmotionBadge.jsx";

function writeString(view, offset, string) {
  for (let i = 0; i < string.length; i += 1) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

/**
 * Encodes mono Float32 PCM samples into a clean 16-bit PCM WAV Blob.
 */
function encodeWav(samples, sampleRate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, "data");
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Blob([view], { type: "audio/wav" });
}

function downsampleBuffer(buffer, inRate, outRate) {
  if (inRate <= outRate) return buffer;
  const ratio = inRate / outRate;
  const newLength = Math.round(buffer.length / ratio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i += 1) {
      accum += buffer[i];
      count += 1;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult += 1;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

export function AudioToneRecorder() {
  const [modelInfo, setModelInfo] = useState(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const streamRef = useRef(null);
  const ctxRef = useRef(null);
  const procRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetch(apiUrl("/api/audio/model-info"))
      .then((r) => r.json())
      .then(setModelInfo)
      .catch(() => setModelInfo(null));

    return () => {
      clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      ctxRef.current?.close?.().catch(() => {});
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, []);

  const uploadWavBlob = async (blob, filename = "voice_clip.wav") => {
    setBusy(true);
    setError("");
    setResult(null);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(URL.createObjectURL(blob));

    try {
      const formData = new FormData();
      formData.append("file", blob, filename);
      const token = getToken();
      const res = await fetch(apiUrl("/api/audio/predict"), {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || `Audio analysis failed (${res.status})`);
      }
      setResult(data);
    } catch (err) {
      setError(err.message || "Could not analyze audio.");
    } finally {
      setBusy(false);
    }
  };

  const startRecording = async () => {
    setError("");
    setResult(null);
    const isLocalhost = ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
    if (!(window.isSecureContext || isLocalhost)) {
      setError(
        `Recording requires http://localhost:5173 or HTTPS (blocked on plain http://${window.location.host}). You can still upload any .wav/.mp3 audio file below!`
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      ctxRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(4096, 1, 1);
      procRef.current = processor;
      chunksRef.current = [];

      processor.onaudioprocess = (event) => {
        chunksRef.current.push(new Float32Array(event.inputBuffer.getChannelData(0)));
      };
      source.connect(processor);
      processor.connect(ctx.destination);

      setRecording(true);
      setSeconds(0);
      timerRef.current = setInterval(() => {
        setSeconds((s) => {
          if (s >= 9) {
            stopRecording();
            return 10;
          }
          return s + 1;
        });
      }, 1000);
    } catch (err) {
      setError(
        err?.name === "NotAllowedError"
          ? "Microphone permission was denied. Allow mic access or upload an audio file instead."
          : `Could not start recording: ${err?.message || "check microphone"}.`
      );
    }
  };

  const stopRecording = async () => {
    clearInterval(timerRef.current);
    setRecording(false);
    try {
      procRef.current?.disconnect();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      const inRate = ctxRef.current?.sampleRate || 44100;
      await ctxRef.current?.close?.();

      const totalLen = chunksRef.current.reduce((acc, arr) => acc + arr.length, 0);
      if (totalLen < 2000) {
        setError("Recording was too short—please speak for at least 1–2 seconds.");
        return;
      }
      const merged = new Float32Array(totalLen);
      let offset = 0;
      for (const chunk of chunksRef.current) {
        merged.set(chunk, offset);
        offset += chunk.length;
      }
      const down = downsampleBuffer(merged, inRate, 16000);
      const wavBlob = encodeWav(down, 16000);
      await uploadWavBlob(wavBlob, "recorded_voice.wav");
    } catch (err) {
      setError(err.message || "Could not process recorded audio.");
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setResult(null);

    try {
      // If it's already a standard WAV, send directly; otherwise decode & encode to 16kHz PCM WAV in browser
      const lower = file.name.toLowerCase();
      if (lower.endsWith(".wav")) {
        await uploadWavBlob(file, file.name);
      } else {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        const arrayBuf = await file.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arrayBuf);
        await ctx.close?.();
        const mono = new Float32Array(decoded.length);
        for (let ch = 0; ch < decoded.numberOfChannels; ch += 1) {
          const data = decoded.getChannelData(ch);
          for (let i = 0; i < data.length; i += 1) mono[i] += data[i] / decoded.numberOfChannels;
        }
        const down = downsampleBuffer(mono, decoded.sampleRate, 16000);
        const wavBlob = encodeWav(down, 16000);
        await uploadWavBlob(wavBlob, "uploaded_audio.wav");
      }
    } catch (err) {
      setError(`Could not read that audio file. Please try a PCM .wav clip (${err?.message || "decode error"}).`);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const metrics = modelInfo?.metrics?.test_metrics;

  return (
    <section className="rounded-3xl border border-violet-200/80 bg-white p-6 shadow-xs dark:border-violet-800/70 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-pink-500 text-white shadow-sm">
            <AudioWaveform className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-extrabold">Vocal Tone Analysis (RAVDESS Audio ML)</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Analyzes pitch, energy, and acoustic tone—processed strictly in memory (never saved).
            </p>
          </div>
        </div>
        {metrics && (
          <span className="rounded-full bg-violet-50 px-3 py-1 text-[11px] font-semibold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
            Held-out Actors: {(metrics.accuracy * 100).toFixed(1)}% Acc · {(metrics.top3_hit_rate * 100).toFixed(1)}% Top-3
          </span>
        )}
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-500" />
        <span>
          Separate ML model trained on <strong>RAVDESS studio speech</strong> (8 tones, actor-independent split).
          Real-world accents and background noise can lower accuracy—treat results as an educational hint, not a diagnosis.
        </span>
      </div>

      {modelInfo && !modelInfo.ready && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
          Audio model not trained yet—once training finishes, restart the backend to enable vocal-tone predictions.
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {recording ? (
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white shadow hover:bg-rose-700 animate-pulse"
          >
            <Square className="h-4 w-4" />
            Stop &amp; Analyze ({seconds}s / 10s)
          </button>
        ) : (
          <button
            type="button"
            disabled={busy || (modelInfo && !modelInfo.ready)}
            onClick={startRecording}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-4 py-2.5 text-sm font-bold text-white shadow hover:from-violet-700 hover:to-fuchsia-700 disabled:opacity-60"
          >
            <Mic className="h-4 w-4" />
            {busy ? "Analyzing Tone…" : "Record Voice Tone (3–10s)"}
          </button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,.wav"
          onChange={handleFileUpload}
          className="hidden"
          id="audio-upload-input"
        />
        <label
          htmlFor="audio-upload-input"
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <Upload className="h-4 w-4" />
          Upload Audio (.wav / .mp3)
        </label>
      </div>

      {error && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200" role="alert">
          {error}
        </div>
      )}

      {audioUrl && (
        <div className="mt-4">
          <audio controls src={audioUrl} className="h-10 w-full max-w-md" />
        </div>
      )}

      {result && (
        <div className="mt-5 space-y-4 rounded-2xl border border-violet-200/80 bg-gradient-to-br from-violet-50/70 via-white to-sky-50/50 p-5 dark:border-violet-800/70 dark:from-violet-950/30 dark:via-slate-900 dark:to-sky-950/20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <EmotionBadge emotion={result.predicted_emotion} size="lg" />
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {Math.round(result.confidence_score * 100)}% tone confidence
              </span>
              <span className="text-xs text-slate-500">
                (RAVDESS class: <code>{result.predicted_audio_emotion}</code>)
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-500">
              {result.tone_summary_text}
            </span>
          </div>

          {result.reply?.message && (
            <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">
              {result.reply.message}
            </p>
          )}

          <div className="space-y-2">
            {result.alternatives.map((cand) => (
              <div key={cand.audio_emotion} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">
                    {cand.audio_emotion}{" "}
                    <span className="font-normal text-slate-500">→ {cand.emotion}</span>
                  </span>
                  <span className="font-medium tabular-nums">{(cand.confidence * 100).toFixed(1)}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
                    style={{ width: `${Math.max(3, Math.min(100, cand.confidence * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
