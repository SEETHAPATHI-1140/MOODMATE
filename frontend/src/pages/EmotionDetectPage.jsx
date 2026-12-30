import React, { useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  HeartHandshake,
  Info,
  LifeBuoy,
  MessageCircleHeart,
  NotebookPen,
  Send,
  SmilePlus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { api } from "../api/client.js";
import { AudioToneRecorder } from "../components/AudioToneRecorder.jsx";
import { EmotionBadge } from "../components/EmotionBadge.jsx";
import { VoiceInputButton } from "../components/VoiceInputButton.jsx";

const SAMPLE_PROMPTS = [
  "I am worried about tomorrow's examination and can't focus.",
  "I am very happy because I won the competition!",
  "I studied hard for hours but still don't understand this chapter.",
  "I feel let down because I worked hard and got low marks.",
];

const FOLLOWUP_CHIPS = [
  { kind: "why", label: "Why might I feel this?" },
  { kind: "compare", label: "Compare similar emotion" },
  { kind: "steps", label: "What small step can I try?" },
  { kind: "reflect", label: "Give me a reflection prompt" },
];

export default function EmotionDetectPage() {
  const { openHelp } = useOutletContext() || {};
  const [text, setText] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [result, setResult] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [history, setHistory] = useState([]);
  const [categories, setCategories] = useState([]);
  const [modelInfo, setModelInfo] = useState(null);
  const [correction, setCorrection] = useState("");
  const [correctedMsg, setCorrectedMsg] = useState("");
  const [journalSavedMsg, setJournalSavedMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [followupBusy, setFollowupBusy] = useState(false);
  const [chatBusy, setChatBusy] = useState(false);
  const chatEndRef = useRef(null);

  const scrollChatToBottom = () => {
    window.setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 60);
  };

  const loadAll = async () => {
    try {
      const [h, c, m] = await Promise.all([
        api.get("/api/emotions/history"),
        api.get("/api/emotions/categories"),
        api.get("/api/emotions/model-info"),
      ]);
      setHistory(h);
      setCategories(c);
      setModelInfo(m);
      if (!result && h.length > 0) {
        setResult(h[0]);
        setChatMessages(h[0].chat_messages || []);
        setCorrection(h[0].corrected_emotion || h[0].predicted_emotion);
      }
    } catch (err) {
      setError(err.message || "Could not load emotion detection data.");
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const syncHistoryMessages = (predictionId, updatedMessages) => {
    setHistory((prev) =>
      prev.map((item) =>
        item.id === predictionId ? { ...item, chat_messages: updatedMessages } : item
      )
    );
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (text.trim().length < 3 || busy) return;
    setError("");
    setCorrectedMsg("");
    setJournalSavedMsg("");
    setChatMessages([]);
    setChatInput("");
    setBusy(true);
    try {
      const res = await api.post("/api/emotions/predict", { text: text.trim() });
      setResult(res);
      setChatMessages(res.chat_messages || []);
      setCorrection(res.predicted_emotion);
      setHistory((prev) => [res, ...prev]);
      setText("");
    } catch (err) {
      setError(err.message || "Prediction failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleFollowup = async (kind) => {
    if (!result || followupBusy || chatBusy) return;
    setError("");
    setFollowupBusy(true);
    try {
      const reply = await api.post(`/api/emotions/${result.id}/followup`, { kind });
      const newTurns =
        reply.user_message && reply.assistant_message
          ? [reply.user_message, reply.assistant_message]
          : [
              {
                id: `u-${kind}-${Date.now()}`,
                role: "user",
                content: reply.prompt_label || "Follow-up",
                bullets: [],
                crisis_flagged: false,
              },
              {
                id: `a-${kind}-${Date.now()}`,
                role: "assistant",
                content: reply.message,
                bullets: reply.bullets || [],
                crisis_flagged: false,
              },
            ];
      setChatMessages((prev) => {
        const next = [...prev, ...newTurns];
        syncHistoryMessages(result.id, next);
        return next;
      });
      scrollChatToBottom();
    } catch (err) {
      setError(err.message || "Could not generate follow-up reply.");
    } finally {
      setFollowupBusy(false);
    }
  };

  const handleChatSend = async (e) => {
    e.preventDefault();
    const message = chatInput.trim();
    if (!result || !message || chatBusy || followupBusy) return;
    setError("");
    setChatBusy(true);
    try {
      const res = await api.post(`/api/emotions/${result.id}/chat`, { message });
      setChatInput("");
      setChatMessages((prev) => {
        const next = [...prev, res.user_message, res.assistant_message];
        syncHistoryMessages(result.id, next);
        return next;
      });
      scrollChatToBottom();
    } catch (err) {
      setError(err.message || "Could not send reply.");
    } finally {
      setChatBusy(false);
    }
  };

  const handleCorrect = async () => {
    if (!result || !correction) return;
    setError("");
    try {
      const updated = await api.put(`/api/emotions/${result.id}/correct`, {
        corrected_emotion: correction,
      });
      setResult(updated);
      setChatMessages(updated.chat_messages || chatMessages);
      setHistory((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      setCorrectedMsg(`Updated! MoodMate's reply now reflects ${updated.corrected_emotion}.`);
    } catch (err) {
      setError(err.message || "Could not save correction.");
    }
  };

  const handleSaveToJournal = async () => {
    if (!result) return;
    setError("");
    try {
      await api.post("/api/journal", {
        emotion: result.corrected_emotion || result.predicted_emotion,
        intensity: 3,
        reason: result.input_text.slice(0, 150),
        reflection: result.reply?.reflection_prompt
          ? `MoodMate noted: ${result.reply.reflection_prompt}`
          : "",
      });
      setJournalSavedMsg("Saved to your private journal (+10 pts)!");
    } catch (err) {
      setError(err.message || "Could not save to journal.");
    }
  };

  const handleSelectHistory = (item) => {
    setResult(item);
    setChatMessages(item.chat_messages || []);
    setChatInput("");
    setCorrection(item.corrected_emotion || item.predicted_emotion);
    setCorrectedMsg("");
    setJournalSavedMsg("");
    window.scrollTo({ top: 180, behavior: "smooth" });
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    try {
      await api.del(`/api/emotions/${id}`);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      if (result?.id === id) {
        setResult(null);
        setChatMessages([]);
        setChatInput("");
      }
    } catch (err) {
      setError(err.message || "Could not delete prediction.");
    }
  };

  const activeEmotion = result ? result.corrected_emotion || result.predicted_emotion : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold sm:text-3xl">AI Emotion Detection &amp; Reply</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Share what happened or how you feel. MoodMate predicts possible emotions using GoEmotions ML and replies with supportive, practical guidance.
        </p>
      </div>

      {/* Honest Disclaimer */}
      <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-sky-50/80 p-4 text-xs text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/40 dark:text-sky-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          <strong>Educational suggestion, not a diagnosis:</strong> Predictions and replies are supportive learning guidance generated from text patterns—they are not medical advice or a substitute for a counsellor or trusted adult. You can correct any prediction below.
          {modelInfo?.metrics?.test_metrics && (
            <span className="ml-1 font-medium">
              (Test Top-3 Hit Rate: {(modelInfo.metrics.test_metrics.top3_hit_rate * 100).toFixed(1)}%, Micro F1: {modelInfo.metrics.test_metrics.micro_f1}.)
            </span>
          )}
        </p>
      </div>

      {modelInfo && !modelInfo.ready && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200">
          <strong>Model not trained yet:</strong> Run{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs dark:bg-amber-900/60">
            python ml/train_goemotions.py --data &lt;GoEmotions_dataset.xlsx&gt;
          </code>{" "}
          and restart the backend server to enable live predictions.
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200" role="alert">
          {error}
        </div>
      )}

      {/* Input Card */}
      <form
        onSubmit={handleAnalyze}
        className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="emotion-input" className="block text-sm font-bold">
            What happened or what&rsquo;s on your mind?
          </label>
          <VoiceInputButton
            label="Speak feeling"
            onTranscript={(spoken) => setText((prev) => (prev ? `${prev} ${spoken}` : spoken))}
          />
        </div>
        <textarea
          id="emotion-input"
          rows={3}
          required
          minLength={3}
          maxLength={1000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && text.trim().length >= 3) {
              e.preventDefault();
              handleAnalyze(e);
            }
          }}
          placeholder="Example: I am worried about tomorrow's examination and can't focus..."
          className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:focus:bg-slate-800"
        />

        <div className="mt-3 flex flex-wrap gap-2">
          {SAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setText(sample)}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-600 hover:border-sky-300 hover:text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              Try: &ldquo;{sample.slice(0, 38)}…&rdquo;
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            No one monitors your notes in real time · Enter to send · {text.length}/1000
          </span>
          <button
            type="submit"
            disabled={busy || text.trim().length < 3}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow hover:from-sky-700 hover:to-indigo-700 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {busy ? "Reading & Replying…" : "Predict & Reply"}
          </button>
        </div>
      </form>

      {/* Prediction + Conversational Reply Card */}
      {result && (
        <div className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {result.crisis_flagged && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-100">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-bold">You deserve real human support right now.</p>
                  <p className="mt-0.5 text-xs">
                    If you feel overwhelmed or unsafe, please reach out to a trusted adult, counsellor, or helpline.
                  </p>
                </div>
              </div>
              {openHelp && (
                <button
                  type="button"
                  onClick={openHelp}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700"
                >
                  <LifeBuoy className="h-4 w-4" /> View Help Numbers
                </button>
              )}
            </div>
          )}

          {/* Chat Thread: User -> MoodMate Reply */}
          <div className="space-y-4">
            {/* User Bubble */}
            <div className="flex justify-end">
              <div className="max-w-2xl rounded-2xl rounded-tr-sm bg-gradient-to-br from-sky-600 to-indigo-600 px-4 py-3 text-sm text-white shadow-sm">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-sky-100">You shared</p>
                <p className="leading-relaxed">{result.input_text}</p>
              </div>
            </div>

            {/* MoodMate Reply Bubble */}
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 via-sky-500 to-violet-500 text-white shadow-sm">
                <MessageCircleHeart className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="flex-1 space-y-3 rounded-2xl rounded-tl-sm border border-sky-200/80 bg-gradient-to-br from-sky-50/80 via-white to-violet-50/60 p-5 dark:border-sky-800/70 dark:from-slate-800/90 dark:via-slate-800/70 dark:to-violet-950/30">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                    {result.reply?.title || "MoodMate's Reply"}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <EmotionBadge emotion={activeEmotion} size="lg" />
                    <span className="rounded-full bg-white/80 px-2.5 py-1 text-xs font-bold text-slate-600 shadow-xs dark:bg-slate-900/70 dark:text-slate-300">
                      {Math.round(result.confidence_score * 100)}% conf.
                    </span>
                  </div>
                </div>

                {result.reply?.message && (
                  <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                    {result.reply.message}
                  </p>
                )}

                {result.reply?.emotion_note && (
                  <div className="rounded-xl bg-white/80 p-3 text-xs text-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
                    <strong className="text-slate-900 dark:text-white">What {activeEmotion} means: </strong>
                    {result.reply.emotion_note}
                  </div>
                )}

                {result.reply?.similar_contrast && (
                  <div className="rounded-xl border border-violet-200/80 bg-violet-50/70 p-3 text-xs text-violet-900 dark:border-violet-800/70 dark:bg-violet-950/40 dark:text-violet-200">
                    <strong>Quick distinction: </strong>
                    {result.reply.similar_contrast}
                  </div>
                )}

                {result.reply?.action_steps?.length > 0 && (
                  <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/80 p-3.5 dark:border-emerald-800/70 dark:bg-emerald-950/40">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-200">
                      Try one small step right now
                    </p>
                    <ul className="mt-1.5 list-inside list-disc space-y-1 text-xs leading-relaxed text-emerald-950 dark:text-emerald-100 sm:text-sm">
                      {result.reply.action_steps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.reply?.reflection_prompt && (
                  <p className="text-xs italic text-slate-600 dark:text-slate-300">
                    <strong className="not-italic text-slate-800 dark:text-slate-100">Gentle reflection: </strong>
                    {result.reply.reflection_prompt}
                  </p>
                )}

                {/* Action shortcuts */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {result.reply?.recommended_link ? (
                    <Link
                      to={result.reply.recommended_link}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      {result.reply.recommended_label}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    openHelp && (
                      <button
                        type="button"
                        onClick={openHelp}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700"
                      >
                        <LifeBuoy className="h-3.5 w-3.5" />
                        Open Help &amp; Helplines
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    onClick={handleSaveToJournal}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <NotebookPen className="h-3.5 w-3.5" />
                    Save to Journal
                  </button>
                  {journalSavedMsg && (
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {journalSavedMsg}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Follow-up Chatbot Conversation Thread */}
            {chatMessages.map((item) =>
              item.role === "user" ? (
                <div key={item.id} className="flex justify-end">
                  <div className="max-w-xl rounded-2xl rounded-tr-sm bg-gradient-to-br from-sky-600 to-indigo-600 px-4 py-2.5 text-xs leading-relaxed text-white shadow-xs sm:text-sm">
                    <p className="mb-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-100">You</p>
                    <p>{item.content}</p>
                  </div>
                </div>
              ) : (
                <div key={item.id} className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-sky-500 to-violet-500 text-white shadow-xs">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="flex-1 space-y-2 rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 sm:text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                        MoodMate
                      </span>
                      {item.detected_emotion &&
                        item.detected_emotion.toLowerCase() !== "neutral" &&
                        item.detected_emotion.toLowerCase() !== (activeEmotion || "").toLowerCase() &&
                        item.detected_confidence >= 0.48 && (
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 shadow-xs dark:bg-slate-900 dark:text-slate-300">
                            Noticed: {item.detected_emotion} ({Math.round(item.detected_confidence * 100)}%)
                          </span>
                        )}
                    </div>
                    <p>{item.content}</p>
                    {item.bullets?.length > 0 && (
                      <ul className="list-inside list-disc space-y-1 text-xs">
                        {item.bullets.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                    )}
                    {item.crisis_flagged && openHelp && (
                      <button
                        type="button"
                        onClick={openHelp}
                        className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700"
                      >
                        <LifeBuoy className="h-3.5 w-3.5" /> View Help Numbers
                      </button>
                    )}
                  </div>
                </div>
              )
            )}

            {(chatBusy || followupBusy) && (
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-sky-500 to-violet-500 text-white shadow-xs">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    MoodMate is typing
                    <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-sky-500" />
                    <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:120ms]" />
                    <span className="inline-block h-1.5 w-1.5 animate-bounce rounded-full bg-violet-500 [animation-delay:240ms]" />
                  </span>
                </div>
              </div>
            )}

            <div ref={chatEndRef} />

            {/* Quick Follow-Up Chips */}
            <div className="flex flex-wrap items-center gap-2 pl-0 sm:pl-13">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Ask MoodMate:</span>
              {FOLLOWUP_CHIPS.map((chip) => (
                <button
                  key={chip.kind}
                  type="button"
                  disabled={followupBusy || chatBusy}
                  onClick={() => handleFollowup(chip.kind)}
                  className="rounded-full border border-sky-200 bg-white px-3 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-50 disabled:opacity-60 dark:border-sky-800 dark:bg-slate-800 dark:text-sky-300"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Interactive Chatbot Reply Box */}
            <form
              onSubmit={handleChatSend}
              className="mt-2 rounded-2xl border border-sky-200/80 bg-slate-50/90 p-3 dark:border-sky-800/70 dark:bg-slate-800/60"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
                <label htmlFor="chatbot-reply-input" className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Reply to MoodMate
                </label>
                <VoiceInputButton
                  label="Speak reply"
                  onTranscript={(spoken) =>
                    setChatInput((prev) => (prev ? `${prev} ${spoken}` : spoken))
                  }
                />
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <textarea
                  id="chatbot-reply-input"
                  rows={2}
                  maxLength={1000}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && chatInput.trim()) {
                      e.preventDefault();
                      handleChatSend(e);
                    }
                  }}
                  placeholder="Type a reply or follow-up question... (e.g., I have 2 chapters left and feel stuck)"
                  className="flex-1 resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={chatBusy || followupBusy || !chatInput.trim()}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 px-4 text-xs font-bold text-white shadow-sm hover:from-sky-700 hover:to-indigo-700 disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  {chatBusy ? "Replying…" : "Send"}
                </button>
              </div>
              <p className="mt-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                Keep chatting about this feeling · Enter to send · Shift+Enter for new line
              </p>
            </form>
          </div>

          {/* Emotion Management Center Suggestion (for distressing / challenging emotions) */}
          {result.management_recommendation && (
            <div
              className={`rounded-2xl border p-5 ${
                result.management_recommendation.severity === "priority"
                  ? "border-rose-300 bg-gradient-to-br from-rose-50 via-white to-amber-50/70 dark:border-rose-800 dark:from-rose-950/40 dark:via-slate-900 dark:to-amber-950/20"
                  : "border-emerald-200/90 bg-gradient-to-br from-emerald-50/80 via-white to-sky-50/80 dark:border-emerald-800/70 dark:from-emerald-950/35 dark:via-slate-900 dark:to-sky-950/25"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white shadow-xs ${
                      result.management_recommendation.severity === "priority"
                        ? "bg-gradient-to-br from-rose-500 to-amber-500"
                        : "bg-gradient-to-br from-emerald-500 to-sky-500"
                    }`}
                  >
                    <HeartHandshake className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          result.management_recommendation.severity === "priority"
                            ? "bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-200"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-200"
                        }`}
                      >
                        {result.management_recommendation.severity === "priority"
                          ? "Support & Care First"
                          : "Emotion Management Suggestion"}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
                      {result.management_recommendation.headline}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {result.management_recommendation.message}
                    </p>
                  </div>
                </div>
              </div>

              {/* Preferred Option */}
              <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-emerald-200/80 bg-white/90 p-4 shadow-xs dark:border-slate-700 dark:bg-slate-800/80 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-700 dark:bg-sky-950/70 dark:text-sky-300">
                      Preferred Option
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {result.management_recommendation.primary_activity.category} ·{" "}
                      {result.management_recommendation.primary_activity.duration}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {result.management_recommendation.primary_activity.title}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {result.management_recommendation.primary_activity.reason}
                  </p>
                </div>
                <Link
                  to={result.management_recommendation.primary_activity.link}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-sky-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:from-emerald-700 hover:to-sky-700"
                >
                  Open Preferred Option
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Mood Booster */}
              <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-900 dark:bg-amber-950/35 dark:text-amber-200">
                <SmilePlus className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  <strong>To help you feel happier: </strong>
                  {result.management_recommendation.mood_booster}
                </span>
              </div>

              {/* Secondary options + Full center link */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {result.management_recommendation.alternatives?.map((alt) => (
                  <Link
                    key={alt.id}
                    to={alt.link}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-emerald-300 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Also try: {alt.title} ({alt.duration})
                  </Link>
                ))}
                <Link
                  to="/manage"
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-bold text-sky-700 hover:underline dark:text-sky-300"
                >
                  Visit Emotion Management Center →
                </Link>
              </div>
            </div>
          )}

          {/* Probability Bars */}
          <div className="space-y-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                ML Confidence Breakdown
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Raw GoEmotions label: <code>{result.raw_goemotion}</code>
              </span>
            </div>
            {result.alternatives.map((cand) => (
              <div key={cand.raw_goemotion} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">
                    {cand.emotion}{" "}
                    <span className="font-normal text-slate-500 dark:text-slate-400">
                      ({cand.raw_goemotion})
                    </span>
                  </span>
                  <span className="font-medium tabular-nums">{(cand.confidence * 100).toFixed(1)}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-violet-500 transition-all"
                    style={{ width: `${Math.max(4, Math.min(100, cand.confidence * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* User Correction */}
          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <label htmlFor="correction-select" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Does a different word fit better? (Updates reply)
            </label>
            <select
              id="correction-select"
              value={correction}
              onChange={(e) => setCorrection(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleCorrect}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Update &amp; Re-reply
            </button>
            {correctedMsg && (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {correctedMsg}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Separate RAVDESS Vocal Tone ML Panel */}
      <AudioToneRecorder />

      {/* History */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Your Recent Checks</h2>
          {history.length > 0 && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Click any item to reopen its reply
            </span>
          )}
        </div>
        {history.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Your saved checks will appear here (private to your account).
          </p>
        ) : (
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {history.slice(0, 12).map((item) => (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => handleSelectHistory(item)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") handleSelectHistory(item);
                }}
                className="flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl px-2 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.input_text}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {new Date(item.created_at).toLocaleString()} · {(item.confidence_score * 100).toFixed(0)}% conf.
                    {item.corrected_emotion ? ` · Corrected from ${item.predicted_emotion}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <EmotionBadge emotion={item.corrected_emotion || item.predicted_emotion} />
                  <button
                    type="button"
                    onClick={(e) => handleDelete(e, item.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60"
                    aria-label="Delete prediction"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
