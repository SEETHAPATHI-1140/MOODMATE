import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Droplets,
  Footprints,
  Gamepad2,
  Music,
  Play,
  RotateCcw,
  Smile,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from "lucide-react";

const WORRY_WORDS = [
  "Worry",
  "Rush",
  "Stress",
  "Doubt",
  "Tension",
  "Overthink",
  "Pressure",
  "Noise",
  "Fear",
  "Fatigue",
  "Hurry",
  "What if?",
];

const AFFIRMATIONS = [
  "Let it go",
  "Breathe easy",
  "One step at a time",
  "You are safe",
  "You've got this",
  "Pause & smile",
  "Fresh start",
  "Be kind to you",
];

const BUBBLE_COLORS = [
  "from-sky-300/90 to-indigo-400/90 text-slate-900",
  "from-emerald-300/90 to-teal-400/90 text-slate-900",
  "from-violet-300/90 to-fuchsia-400/90 text-slate-900",
  "from-amber-200/90 to-orange-300/90 text-slate-900",
  "from-rose-200/90 to-pink-300/90 text-slate-900",
];

const MEMORY_CARDS_BASE = [
  { key: "breathe", label: "Breathe", icon: Wind, color: "bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300" },
  { key: "hydrate", label: "Water", icon: Droplets, color: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/60 dark:text-cyan-300" },
  { key: "walk", label: "Stretch", icon: Footprints, color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300" },
  { key: "music", label: "Music", icon: Music, color: "bg-violet-100 text-violet-700 dark:bg-violet-900/60 dark:text-violet-300" },
  { key: "sun", label: "Sunlight", icon: Sun, color: "bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300" },
  { key: "smile", label: "Smile", icon: Smile, color: "bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300" },
];

function playSoftPop(enabled) {
  if (!enabled || typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(520 + Math.random() * 180, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
    window.setTimeout(() => ctx.close().catch(() => {}), 250);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

function makeBubbles() {
  return WORRY_WORDS.map((word, idx) => ({
    id: idx,
    word,
    popped: false,
    color: BUBBLE_COLORS[idx % BUBBLE_COLORS.length],
    delay: `${(idx % 5) * 0.35}s`,
  }));
}

function makeDeck() {
  const paired = [...MEMORY_CARDS_BASE, ...MEMORY_CARDS_BASE].map((item, idx) => ({
    ...item,
    uid: `${item.key}-${idx}`,
    matched: false,
  }));
  for (let i = paired.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [paired[i], paired[j]] = [paired[j], paired[i]];
  }
  return paired;
}

function BubblePopGame({ onComplete, soundOn }) {
  const [bubbles, setBubbles] = useState(makeBubbles);
  const [lastAffirmation, setLastAffirmation] = useState("Tap any worry bubble to pop it and let it go.");
  const poppedCount = bubbles.filter((b) => b.popped).length;
  const done = poppedCount === bubbles.length;

  const popBubble = (id) => {
    setBubbles((prev) => {
      const next = prev.map((b) => (b.id === id ? { ...b, popped: true } : b));
      const newCount = next.filter((b) => b.popped).length;
      if (newCount === next.length && poppedCount !== next.length) {
        onComplete("game-bubble-pop", "Bubble Pop Calm");
      }
      return next;
    });
    playSoftPop(soundOn);
    setLastAffirmation(AFFIRMATIONS[Math.floor(Math.random() * AFFIRMATIONS.length)]);
  };

  const reset = () => {
    setBubbles(makeBubbles());
    setLastAffirmation("Tap any worry bubble to pop it and let it go.");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold">Bubble Pop Calm</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Pop each stress word gently while taking a slow exhale.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-700 dark:bg-sky-950/70 dark:text-sky-300">
            {poppedCount} / {bubbles.length} popped
          </span>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-emerald-50/70 p-4 text-center dark:border-slate-700 dark:from-slate-800/80 dark:via-slate-900 dark:to-emerald-950/30">
        <p className="mb-4 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {done ? "All clear! Take one deep breath and enjoy that lighter feeling (+15 pts)." : lastAffirmation}
        </p>

        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {bubbles.map((bubble) => (
            <button
              key={bubble.id}
              type="button"
              disabled={bubble.popped}
              onClick={() => popBubble(bubble.id)}
              style={{ animationDelay: bubble.delay }}
              className={`flex h-16 items-center justify-center rounded-full px-2 text-xs font-extrabold shadow-sm transition-all duration-200 sm:h-20 sm:text-sm ${
                bubble.popped
                  ? "scale-75 border border-dashed border-emerald-300 bg-emerald-50/60 text-emerald-600 opacity-60 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400"
                  : `bg-gradient-to-br ${bubble.color} cursor-pointer hover:scale-105 active:scale-90`
              }`}
              aria-label={bubble.popped ? `${bubble.word} popped` : `Pop ${bubble.word}`}
            >
              {bubble.popped ? <CheckCircle2 className="h-5 w-5" /> : bubble.word}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ColorFocusGame({ onComplete, soundOn }) {
  const ROUND_SECONDS = 25;
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [activeTile, setActiveTile] = useState(4);
  const moveTimerRef = useRef(null);
  const rewardedRef = useRef(false);

  useEffect(() => {
    if (!running) return undefined;
    const countdown = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setRunning(false);
          setFinished(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(countdown);
  }, [running]);

  useEffect(() => {
    if (!running) return undefined;
    moveTimerRef.current = window.setInterval(() => {
      setActiveTile((prev) => {
        let next = Math.floor(Math.random() * 9);
        if (next === prev) next = (next + 1) % 9;
        return next;
      });
    }, 1350);
    return () => window.clearInterval(moveTimerRef.current);
  }, [running]);

  useEffect(() => {
    if (finished) {
      setBest((b) => Math.max(b, score));
      if (score >= 5 && !rewardedRef.current) {
        rewardedRef.current = true;
        onComplete("game-color-focus", "Active Reflex Tap");
      }
    }
  }, [finished, score, onComplete]);

  const start = () => {
    rewardedRef.current = false;
    setScore(0);
    setTimeLeft(ROUND_SECONDS);
    setFinished(false);
    setActiveTile(Math.floor(Math.random() * 9));
    setRunning(true);
  };

  const tapTile = (index) => {
    if (!running) return;
    if (index === activeTile) {
      playSoftPop(soundOn);
      setScore((s) => s + 1);
      setActiveTile((prev) => {
        let next = Math.floor(Math.random() * 9);
        if (next === prev) next = (next + 2) % 9;
        return next;
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold">Active Reflex Tap</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Tap the glowing tile quickly to wake up your focus and break overthinking.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
            Time: {timeLeft}s
          </span>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            Score: {score}
          </span>
          {best > 0 && (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              Best: {best}
            </span>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-white to-sky-50/60 p-4 dark:border-slate-700 dark:from-slate-800/80 dark:via-slate-900 dark:to-sky-950/30">
        {!running && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/90 px-4 py-3 text-xs shadow-xs dark:bg-slate-800">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {finished
                ? score >= 5
                  ? `Awesome energy! You scored ${score} hits—mind refreshed (+15 pts).`
                  : `Nice try (${score} hits)! Hit 5+ to unlock the activity reward.`
                : "25-second active focus sprint. Ready to shake off stress?"}
            </span>
            <button
              type="button"
              onClick={start}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-sky-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:from-amber-600 hover:to-sky-700"
            >
              <Play className="h-3.5 w-3.5" /> {finished ? "Play Again" : "Start 25s Sprint"}
            </button>
          </div>
        )}

        <div className="mx-auto grid max-w-sm grid-cols-3 gap-3">
          {Array.from({ length: 9 }).map((_, idx) => {
            const isActive = running && idx === activeTile;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => tapTile(idx)}
                className={`flex h-20 items-center justify-center rounded-2xl border text-white transition-all duration-150 sm:h-24 ${
                  isActive
                    ? "scale-105 cursor-pointer border-amber-400 bg-gradient-to-br from-emerald-400 via-sky-500 to-indigo-500 shadow-lg"
                    : "border-slate-200 bg-white text-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-600"
                }`}
                aria-label={isActive ? "Active glowing target" : "Inactive tile"}
              >
                {isActive ? <Sparkles className="h-7 w-7 animate-pulse" /> : <Zap className="h-5 w-5 opacity-40" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function CalmMemoryGame({ onComplete, soundOn }) {
  const [deck, setDeck] = useState(makeDeck);
  const [flipped, setFlipped] = useState([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  const matchedCount = deck.filter((c) => c.matched).length / 2;
  const done = matchedCount === MEMORY_CARDS_BASE.length;

  const flipCard = (index) => {
    if (locked || flipped.includes(index) || deck[index].matched) return;
    playSoftPop(soundOn);
    const nextFlipped = [...flipped, index];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = nextFlipped;
      if (deck[a].key === deck[b].key) {
        setDeck((prev) => {
          const updated = prev.map((card, i) =>
            i === a || i === b ? { ...card, matched: true } : card
          );
          if (updated.every((c) => c.matched)) {
            onComplete("game-memory-match", "Wellness Memory Match");
          }
          return updated;
        });
        setFlipped([]);
      } else {
        setLocked(true);
        window.setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 700);
      }
    }
  };

  const reset = () => {
    setDeck(makeDeck());
    setFlipped([]);
    setMoves(0);
    setLocked(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold">Wellness Memory Match</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Match all 6 healthy reset habits to calm racing thoughts.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="rounded-full bg-violet-100 px-3 py-1 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
            {matchedCount} / {MEMORY_CARDS_BASE.length} pairs
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            Moves: {moves}
          </span>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Shuffle
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-violet-200/80 bg-gradient-to-br from-violet-50/70 via-white to-sky-50/60 p-4 dark:border-slate-700 dark:from-slate-800/80 dark:via-slate-900 dark:to-violet-950/30">
        {done && (
          <p className="mb-3 rounded-xl bg-emerald-50 px-3 py-2 text-center text-xs font-bold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
            Well done! Matched all wellness habits in {moves} moves (+15 pts). Pick one to try today!
          </p>
        )}
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {deck.map((card, idx) => {
            const revealed = card.matched || flipped.includes(idx);
            const Icon = card.icon;
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => flipCard(idx)}
                className={`flex h-20 flex-col items-center justify-center gap-1 rounded-2xl border text-xs font-bold transition-all duration-200 ${
                  revealed
                    ? `${card.color} border-transparent shadow-sm ${card.matched ? "ring-2 ring-emerald-400/70" : ""}`
                    : "cursor-pointer border-slate-200 bg-gradient-to-br from-indigo-500 to-sky-500 text-white hover:scale-[1.03] dark:border-slate-700"
                }`}
                aria-label={revealed ? card.label : "Hidden wellness card"}
              >
                {revealed ? (
                  <>
                    <Icon className="h-5 w-5" />
                    <span>{card.label}</span>
                  </>
                ) : (
                  <Sparkles className="h-5 w-5 opacity-80" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const GAME_TABS = [
  { id: "bubble", label: "Bubble Pop Calm", desc: "Release stress" },
  { id: "reflex", label: "Active Reflex Tap", desc: "Energize focus" },
  { id: "memory", label: "Wellness Match", desc: "Calm memory" },
];

export function ReliefGames({ onComplete }) {
  const [activeTab, setActiveTab] = useState("bubble");
  const [soundOn, setSoundOn] = useState(true);

  return (
    <section
      id="relief-games"
      className="rounded-3xl border border-indigo-200/80 bg-white p-6 shadow-xs dark:border-indigo-900/70 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-sky-500 to-emerald-400 text-white shadow-sm">
            <Gamepad2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold sm:text-xl">Active Relief Mini-Games</h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
              Short 1–2 minute interactive games to shake off tension, refresh your mind, and earn +15 points.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSoundOn((s) => !s)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          aria-label={soundOn ? "Mute pop sound" : "Enable pop sound"}
        >
          {soundOn ? <Volume2 className="h-3.5 w-3.5 text-emerald-600" /> : <VolumeX className="h-3.5 w-3.5" />}
          {soundOn ? "Sound On" : "Muted"}
        </button>
      </div>

      {/* Game Selector Tabs */}
      <div className="mt-5 flex flex-wrap gap-2">
        {GAME_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-2xl border px-4 py-2 text-left text-xs transition ${
              activeTab === tab.id
                ? "border-indigo-500 bg-indigo-50 text-indigo-800 shadow-xs dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-200"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300"
            }`}
          >
            <span className="block font-bold">{tab.label}</span>
            <span className="text-[10px] opacity-75">{tab.desc}</span>
          </button>
        ))}
      </div>

      <div className="mt-5">
        {activeTab === "bubble" && <BubblePopGame onComplete={onComplete} soundOn={soundOn} />}
        {activeTab === "reflex" && <ColorFocusGame onComplete={onComplete} soundOn={soundOn} />}
        {activeTab === "memory" && <CalmMemoryGame onComplete={onComplete} soundOn={soundOn} />}
      </div>
    </section>
  );
}
