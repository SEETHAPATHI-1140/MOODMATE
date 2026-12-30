import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Droplets,
  Footprints,
  Gamepad2,
  Music,
  Play,
  RotateCcw,
  Smile,
  Sparkles,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from "lucide-react";

const WORRY_WORDS = [
  { word: "Worry", emoji: "😟" },
  { word: "Rush", emoji: "🏃" },
  { word: "Stress", emoji: "😵‍💫" },
  { word: "Doubt", emoji: "🤔" },
  { word: "Tension", emoji: "😣" },
  { word: "Overthink", emoji: "🌀" },
  { word: "Pressure", emoji: "🏋️" },
  { word: "Noise", emoji: "📢" },
  { word: "Fear", emoji: "😨" },
  { word: "Fatigue", emoji: "🥱" },
  { word: "Hurry", emoji: "⏰" },
  { word: "What if?", emoji: "💭" },
];

const AFFIRMATIONS = [
  "Let it go — you're safe right here 🌈",
  "Breathe easy — one calm moment at a time 🍃",
  "You've got this, one small step! 💪✨",
  "Fresh start energy loading… 🌟",
  "Be gentle with yourself today 💛",
  "Pause, exhale, and smile 😊🫧",
  "You are stronger than this stress 🦋",
  "Lighter mind, brighter mood! ☀️",
];

const BUBBLE_COLORS = [
  "from-sky-300 via-cyan-200 to-indigo-300 text-slate-900 shadow-sky-200/80 dark:shadow-sky-900/50",
  "from-emerald-300 via-teal-200 to-cyan-300 text-slate-900 shadow-emerald-200/80 dark:shadow-emerald-900/50",
  "from-violet-300 via-fuchsia-200 to-pink-300 text-slate-900 shadow-violet-200/80 dark:shadow-violet-900/50",
  "from-amber-200 via-yellow-200 to-orange-300 text-slate-900 shadow-amber-200/80 dark:shadow-amber-900/50",
  "from-rose-200 via-pink-200 to-purple-300 text-slate-900 shadow-rose-200/80 dark:shadow-rose-900/50",
];

const MEMORY_CARDS_BASE = [
  { key: "breathe", label: "Breathe", emoji: "🌬️", icon: Wind, color: "bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-200" },
  { key: "hydrate", label: "Water", emoji: "💧", icon: Droplets, color: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/60 dark:text-cyan-200" },
  { key: "walk", label: "Stretch", emoji: "🧘", icon: Footprints, color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200" },
  { key: "music", label: "Music", emoji: "🎵", icon: Music, color: "bg-violet-100 text-violet-800 dark:bg-violet-900/60 dark:text-violet-200" },
  { key: "sun", label: "Sunlight", emoji: "☀️", icon: Sun, color: "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200" },
  { key: "smile", label: "Smile", emoji: "😊", icon: Smile, color: "bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-200" },
];

const CONFETTI_EMOJIS = ["🎉", "✨", "🌟", "💫", "🌈", "🥳", "💖", "⭐"];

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

function playCelebrationChime(enabled) {
  if (!enabled || typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const start = ctx.currentTime + i * 0.09;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.38);
    });
    window.setTimeout(() => ctx.close().catch(() => {}), 900);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

function CelebrationCard({ emojiRow, title, subtitle, statText, nextLabel, onReplay, onNext }) {
  return (
    <div className="mm-pop-in relative overflow-hidden rounded-3xl border border-emerald-300/90 bg-gradient-to-br from-emerald-50 via-sky-50 to-amber-50 p-6 text-center shadow-md dark:border-emerald-700/70 dark:from-emerald-950/60 dark:via-slate-900 dark:to-amber-950/40">
      {/* Floating celebratory emojis */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-around opacity-70" aria-hidden="true">
        {CONFETTI_EMOJIS.map((sym, idx) => (
          <span
            key={idx}
            className="mm-confetti-piece text-lg"
            style={{ animationDelay: `${idx * 0.22}s` }}
          >
            {sym}
          </span>
        ))}
      </div>

      <div className="relative space-y-3">
        <div className="text-3xl tracking-widest sm:text-4xl" aria-hidden="true">
          {emojiRow}
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1 text-xs font-extrabold text-emerald-700 shadow-xs dark:bg-slate-800 dark:text-emerald-300">
          <Trophy className="h-3.5 w-3.5 text-amber-500" />
          +15 Points Unlocked!
        </div>
        <h4 className="text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
          {title}
        </h4>
        <p className="mx-auto max-w-md text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm">
          {subtitle}
        </p>
        {statText && (
          <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300">{statText}</p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Play Again 🔄
          </button>
          {onNext && (
            <button
              type="button"
              onClick={onNext}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 via-sky-600 to-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95"
            >
              {nextLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function makeBubbles() {
  return WORRY_WORDS.map((item, idx) => ({
    id: idx,
    word: item.word,
    emoji: item.emoji,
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

function BubblePopGame({ onComplete, soundOn, userName, onNext }) {
  const [bubbles, setBubbles] = useState(makeBubbles);
  const [lastAffirmation, setLastAffirmation] = useState("Tap any floating worry bubble to pop it away! 🫧");
  const poppedCount = bubbles.filter((b) => b.popped).length;
  const done = poppedCount === bubbles.length;
  const first = userName ? userName.split(" ")[0] : "Champion";

  const popBubble = (id) => {
    setBubbles((prev) => {
      const next = prev.map((b) => (b.id === id ? { ...b, popped: true } : b));
      const newCount = next.filter((b) => b.popped).length;
      if (newCount === next.length && poppedCount !== next.length) {
        playCelebrationChime(soundOn);
        onComplete("game-bubble-pop", "Bubble Pop Calm");
      }
      return next;
    });
    playSoftPop(soundOn);
    setLastAffirmation(AFFIRMATIONS[Math.floor(Math.random() * AFFIRMATIONS.length)]);
  };

  const reset = () => {
    setBubbles(makeBubbles());
    setLastAffirmation("Tap any floating worry bubble to pop it away! 🫧");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold">🫧 Bubble Pop Calm</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Pop each stress bubble gently while taking a slow, peaceful exhale.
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

      {/* Progress Bar */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-sky-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-500 via-violet-500 to-emerald-500 transition-all duration-300"
          style={{ width: `${(poppedCount / bubbles.length) * 100}%` }}
        />
      </div>

      {done ? (
        <CelebrationCard
          emojiRow="🎉🫧✨🌈😊"
          title={`Woohoo, ${first}! Every worry bubble is gone! 🥳`}
          subtitle="Take one slow, happy breath right now. You just gave your mind a gentle reset—you're stronger than your stress and doing amazing! 💪💚"
          statText="All 12 stress bubbles popped ✨"
          nextLabel="Try Active Reflex Tap ⚡"
          onReplay={reset}
          onNext={onNext}
        />
      ) : (
        <div className="rounded-3xl border border-sky-200/80 bg-gradient-to-br from-sky-50 via-indigo-50/40 to-emerald-50/70 p-5 text-center shadow-inner dark:border-slate-700 dark:from-slate-800/90 dark:via-slate-900 dark:to-emerald-950/30">
          <p className="mb-5 inline-flex items-center gap-1.5 rounded-full bg-white/85 px-4 py-1.5 text-xs font-bold text-emerald-700 shadow-xs dark:bg-slate-800 dark:text-emerald-300">
            {lastAffirmation}
          </p>

          <div className="grid grid-cols-3 gap-3.5 sm:grid-cols-4">
            {bubbles.map((bubble) => (
              <button
                key={bubble.id}
                type="button"
                disabled={bubble.popped}
                onClick={() => popBubble(bubble.id)}
                style={{ animationDelay: bubble.delay }}
                className={`relative flex h-20 flex-col items-center justify-center gap-0.5 rounded-full px-2 text-xs font-extrabold transition-all duration-200 sm:h-24 sm:text-sm ${
                  bubble.popped
                    ? "scale-75 border border-dashed border-emerald-300 bg-emerald-50/60 text-emerald-600 opacity-55 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400"
                    : `mm-float cursor-pointer bg-gradient-to-br ${bubble.color} shadow-lg ring-2 ring-white/80 hover:scale-110 active:scale-90 dark:ring-white/25`
                }`}
                aria-label={bubble.popped ? `${bubble.word} popped` : `Pop ${bubble.word}`}
              >
                {!bubble.popped && (
                  <span
                    className="pointer-events-none absolute top-2.5 left-4 h-2.5 w-4 rotate-[-25deg] rounded-full bg-white/60 blur-[1px]"
                    aria-hidden="true"
                  />
                )}
                {bubble.popped ? (
                  <span className="text-xl" aria-hidden="true">✅</span>
                ) : (
                  <>
                    <span className="text-base sm:text-lg" aria-hidden="true">{bubble.emoji}</span>
                    <span>{bubble.word}</span>
                  </>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const SPEED_MODES = [
  { id: "relaxed", label: "🐢 Relaxed", ms: 1950 },
  { id: "steady", label: "🚶 Steady", ms: 1500 },
  { id: "brisk", label: "🏃 Brisk", ms: 1100 },
];

function ColorFocusGame({ onComplete, soundOn, userName, onNext }) {
  const ROUND_SECONDS = 30;
  const [speedId, setSpeedId] = useState("relaxed");
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [activeTile, setActiveTile] = useState(4);
  const moveTimerRef = useRef(null);
  const rewardedRef = useRef(false);
  const first = userName ? userName.split(" ")[0] : "Superstar";
  const currentSpeed = SPEED_MODES.find((m) => m.id === speedId) || SPEED_MODES[0];

  const scheduleMove = (delayMs) => {
    if (moveTimerRef.current) window.clearTimeout(moveTimerRef.current);
    moveTimerRef.current = window.setTimeout(() => {
      setActiveTile((prev) => {
        let next = Math.floor(Math.random() * 9);
        if (next === prev) next = (next + 1) % 9;
        return next;
      });
      scheduleMove(delayMs);
    }, delayMs);
  };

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
    if (!running) {
      if (moveTimerRef.current) window.clearTimeout(moveTimerRef.current);
      return undefined;
    }
    scheduleMove(currentSpeed.ms);
    return () => {
      if (moveTimerRef.current) window.clearTimeout(moveTimerRef.current);
    };
  }, [running, currentSpeed.ms]);

  useEffect(() => {
    if (finished) {
      setBest((b) => Math.max(b, score));
      if (score >= 3 && !rewardedRef.current) {
        rewardedRef.current = true;
        playCelebrationChime(soundOn);
        onComplete("game-color-focus", "Active Reflex Tap");
      }
    }
  }, [finished, score, onComplete, soundOn]);

  const start = () => {
    rewardedRef.current = false;
    setScore(0);
    setStreak(0);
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
      setStreak((st) => st + 1);
      setActiveTile((prev) => {
        let next = Math.floor(Math.random() * 9);
        if (next === prev) next = (next + 2) % 9;
        return next;
      });
      // Reset wait window so the new tile always stays full duration!
      scheduleMove(currentSpeed.ms);
    } else {
      setStreak(0);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold">⚡ Active Reflex Tap</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Tap the glowing star at a comfortable pace—no rush! Pick your speed below.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
            ⏱️ {timeLeft}s
          </span>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            🎯 {score}
          </span>
          {streak >= 3 && (
            <span className="animate-pulse rounded-full bg-rose-100 px-3 py-1 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
              🔥 x{streak}
            </span>
          )}
          {best > 0 && (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              🏆 Best: {best}
            </span>
          )}
        </div>
      </div>

      {/* Pace selector */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Speed:</span>
        {SPEED_MODES.map((mode) => (
          <button
            key={mode.id}
            type="button"
            disabled={running}
            onClick={() => setSpeedId(mode.id)}
            className={`rounded-full border px-3 py-1 text-[11px] font-bold transition disabled:opacity-60 ${
              speedId === mode.id
                ? "border-amber-500 bg-amber-100 text-amber-900 dark:border-amber-500 dark:bg-amber-950/70 dark:text-amber-200"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            {mode.label}
          </button>
        ))}
      </div>

      {/* Live Timer Bar */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-amber-500 via-sky-500 to-emerald-500 transition-all duration-500"
          style={{ width: `${(timeLeft / ROUND_SECONDS) * 100}%` }}
        />
      </div>

      {finished && score >= 3 ? (
        <CelebrationCard
          emojiRow="⚡🏆🔥🌟😄"
          title={`Amazing energy, ${first}! Look at that sharp focus! 🚀`}
          subtitle="You just shook off heavy stress at your own comfortable pace! Keep that awesome smile and confident energy going today! 🙌✨"
          statText={`Final Score: ${score} hits · Best: ${Math.max(best, score)} 🎯`}
          nextLabel="Try Wellness Match 🧠"
          onReplay={start}
          onNext={onNext}
        />
      ) : (
        <div className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/80 via-white to-sky-50/70 p-5 shadow-inner dark:border-slate-700 dark:from-slate-800/90 dark:via-slate-900 dark:to-sky-950/30">
          {!running && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/95 px-4 py-3 text-xs shadow-xs dark:bg-slate-800">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {finished
                  ? `Good warm-up (${score} hits)! Tap 3+ stars to celebrate and unlock +15 pts 💪`
                  : `30-second gentle focus sprint (${currentSpeed.label}). Ready? ⚡😄`}
              </span>
              <button
                type="button"
                onClick={start}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-sky-600 px-4 py-2 text-xs font-bold text-white shadow-md hover:opacity-95"
              >
                <Play className="h-3.5 w-3.5" /> {finished ? "Try Again 🔥" : "Start Sprint 🚀"}
              </button>
            </div>
          )}

          <div className="mx-auto grid max-w-sm grid-cols-3 gap-3.5">
            {Array.from({ length: 9 }).map((_, idx) => {
              const isActive = running && idx === activeTile;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => tapTile(idx)}
                  className={`flex h-20 items-center justify-center rounded-2xl border transition-all duration-150 sm:h-24 ${
                    isActive
                      ? "scale-105 cursor-pointer border-amber-300 bg-gradient-to-br from-amber-400 via-emerald-400 to-sky-500 text-white shadow-xl ring-4 ring-amber-200/70 dark:ring-amber-500/30"
                      : "border-slate-200 bg-white/90 text-slate-300 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-600"
                  }`}
                  aria-label={isActive ? "Active glowing target" : "Inactive tile"}
                >
                  {isActive ? (
                    <span className="animate-bounce text-3xl" aria-hidden="true">⭐</span>
                  ) : (
                    <Zap className="h-5 w-5 opacity-35" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function CalmMemoryGame({ onComplete, soundOn, userName, onNext }) {
  const [deck, setDeck] = useState(makeDeck);
  const [flipped, setFlipped] = useState([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const first = userName ? userName.split(" ")[0] : "Friend";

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
            playCelebrationChime(soundOn);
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
          <h3 className="text-base font-extrabold">🧠 Wellness Memory Match</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Match all 6 feel-good habits to calm racing thoughts and smile!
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

      {/* Progress Bar */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-violet-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-emerald-500 transition-all duration-300"
          style={{ width: `${(matchedCount / MEMORY_CARDS_BASE.length) * 100}%` }}
        />
      </div>

      {done ? (
        <CelebrationCard
          emojiRow="🧠✨🎉💚🌈"
          title={`Brilliant match, ${first}! You nailed all 6 wellness habits! 🏆`}
          subtitle="Every healthy little habit—breathing, water, sunlight, music, stretching, smiling—makes hard days lighter. So proud of you! 🥰🌻"
          statText={`Completed in ${moves} moves · All 6 habits matched 💚`}
          nextLabel="Play Calm Math Spark 🔢"
          onReplay={reset}
          onNext={onNext}
        />
      ) : (
        <div className="rounded-3xl border border-violet-200/80 bg-gradient-to-br from-violet-50/80 via-white to-pink-50/60 p-5 shadow-inner dark:border-slate-700 dark:from-slate-800/90 dark:via-slate-900 dark:to-violet-950/30">
          <div className="grid grid-cols-3 gap-3.5 sm:grid-cols-4">
            {deck.map((card, idx) => {
              const revealed = card.matched || flipped.includes(idx);
              return (
                <button
                  key={card.uid}
                  type="button"
                  onClick={() => flipCard(idx)}
                  className={`flex h-22 flex-col items-center justify-center gap-1 rounded-2xl border text-xs font-extrabold transition-all duration-200 sm:h-24 ${
                    revealed
                      ? `${card.color} mm-pop-in border-transparent shadow-md ${card.matched ? "ring-2 ring-emerald-400" : ""}`
                      : "cursor-pointer border-white/40 bg-gradient-to-br from-indigo-500 via-purple-500 to-sky-500 text-white shadow-md hover:-translate-y-0.5 hover:shadow-lg dark:border-slate-700"
                  }`}
                  aria-label={revealed ? card.label : "Hidden wellness card"}
                >
                  {revealed ? (
                    <>
                      <span className="text-2xl" aria-hidden="true">{card.emoji}</span>
                      <span>{card.label}</span>
                    </>
                  ) : (
                    <Sparkles className="h-6 w-6 opacity-90" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function makeMathQuestion(index) {
  const ops = ["+", "-", "+"];
  const op = ops[index % ops.length];
  let a = 6 + Math.floor(Math.random() * 18);
  let b = 4 + Math.floor(Math.random() * 14);
  if (op === "-" && b > a) [a, b] = [b, a];
  const answer = op === "+" ? a + b : a - b;
  const options = new Set([answer]);
  while (options.size < 4) {
    const offset = [-5, -3, -2, -1, 1, 2, 3, 5][Math.floor(Math.random() * 8)];
    const candidate = answer + offset;
    if (candidate >= 0) options.add(candidate);
  }
  const shuffled = Array.from(options).sort(() => Math.random() - 0.5);
  return { prompt: `${a} ${op} ${b} = ?`, answer, options: shuffled };
}

function CalmMathSparkGame({ onComplete, soundOn, userName, onNext }) {
  const TOTAL = 5;
  const [round, setRound] = useState(0);
  const [question, setQuestion] = useState(() => makeMathQuestion(0));
  const [feedback, setFeedback] = useState("");
  const [solved, setSolved] = useState(0);
  const [done, setDone] = useState(false);
  const first = userName ? userName.split(" ")[0] : "Genius";

  const pickOption = (value) => {
    if (done) return;
    if (value === question.answer) {
      playSoftPop(soundOn);
      const nextSolved = solved + 1;
      setSolved(nextSolved);
      if (round + 1 >= TOTAL) {
        setDone(true);
        playCelebrationChime(soundOn);
        onComplete("game-math-spark", "Calm Math Spark");
      } else {
        setFeedback("Nice! Sharp thinking! ✨");
        const nextRound = round + 1;
        setRound(nextRound);
        setQuestion(makeMathQuestion(nextRound));
      }
    } else {
      setFeedback("Almost there! Try another number 😊");
    }
  };

  const reset = () => {
    setRound(0);
    setSolved(0);
    setDone(false);
    setFeedback("");
    setQuestion(makeMathQuestion(0));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold">🔢 Calm Math Spark</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            5 gentle brain warm-up puzzles—no timer! Switches your mind from worry to clear focus.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="rounded-full bg-teal-100 px-3 py-1 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
            Solved: {solved} / {TOTAL}
          </span>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" /> New Set
          </button>
        </div>
      </div>

      <div className="h-2.5 w-full overflow-hidden rounded-full bg-teal-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-teal-500 via-sky-500 to-emerald-500 transition-all duration-300"
          style={{ width: `${(solved / TOTAL) * 100}%` }}
        />
      </div>

      {done ? (
        <CelebrationCard
          emojiRow="🔢🧠✨🎉😄"
          title={`Sharp mind, ${first}! All 5 brain sparks solved! 🌟`}
          subtitle="Simple logical puzzles gently quiet overthinking and wake up your focus. Your brain just got a fresh boost! 💪🚀"
          statText="5 / 5 puzzles solved with zero rush ✅"
          nextLabel="Try Color-Word Focus 🎨"
          onReplay={reset}
          onNext={onNext}
        />
      ) : (
        <div className="rounded-3xl border border-teal-200/80 bg-gradient-to-br from-teal-50/80 via-white to-sky-50/70 p-6 text-center shadow-inner dark:border-slate-700 dark:from-slate-800/90 dark:via-slate-900 dark:to-teal-950/30">
          <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
            Puzzle {round + 1} of {TOTAL}
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            {question.prompt}
          </p>
          <div className="mx-auto mt-5 grid max-w-sm grid-cols-2 gap-3">
            {question.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => pickOption(opt)}
                className="cursor-pointer rounded-2xl border border-teal-200 bg-white py-3.5 text-lg font-extrabold text-slate-800 shadow-xs transition hover:-translate-y-0.5 hover:border-teal-400 hover:bg-teal-50 active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:border-teal-500"
              >
                {opt}
              </button>
            ))}
          </div>
          {feedback && (
            <p className="mt-4 text-xs font-bold text-emerald-700 dark:text-emerald-300">{feedback}</p>
          )}
        </div>
      )}
    </div>
  );
}

const STROOP_COLORS = [
  { name: "Red", textClass: "text-rose-600 dark:text-rose-400", btnClass: "bg-rose-500 hover:bg-rose-600 text-white" },
  { name: "Blue", textClass: "text-sky-600 dark:text-sky-400", btnClass: "bg-sky-500 hover:bg-sky-600 text-white" },
  { name: "Green", textClass: "text-emerald-600 dark:text-emerald-400", btnClass: "bg-emerald-500 hover:bg-emerald-600 text-white" },
  { name: "Purple", textClass: "text-violet-600 dark:text-violet-400", btnClass: "bg-violet-500 hover:bg-violet-600 text-white" },
];

function makeStroopRound() {
  const wordIdx = Math.floor(Math.random() * STROOP_COLORS.length);
  let inkIdx = Math.floor(Math.random() * STROOP_COLORS.length);
  if (inkIdx === wordIdx) inkIdx = (inkIdx + 1) % STROOP_COLORS.length;
  return { word: STROOP_COLORS[wordIdx].name, ink: STROOP_COLORS[inkIdx] };
}

function StroopColorGame({ onComplete, soundOn, userName, onNext }) {
  const TOTAL = 6;
  const [current, setCurrent] = useState(makeStroopRound);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState("Tap the INK COLOR you see—not the word written!");
  const [done, setDone] = useState(false);
  const first = userName ? userName.split(" ")[0] : "Rockstar";

  const choose = (colorName) => {
    if (done) return;
    if (colorName === current.ink.name) {
      playSoftPop(soundOn);
      const nextScore = score + 1;
      setScore(nextScore);
      if (nextScore >= TOTAL) {
        setDone(true);
        playCelebrationChime(soundOn);
        onComplete("game-color-word", "Color-Word Focus");
      } else {
        setFeedback("Spot on! Great brain focus! 🌟");
        setCurrent(makeStroopRound());
      }
    } else {
      setFeedback(`Tricky one! Look at the ink color (${current.ink.name}) 😉`);
    }
  };

  const reset = () => {
    setScore(0);
    setDone(false);
    setFeedback("Tap the INK COLOR you see—not the word written!");
    setCurrent(makeStroopRound());
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold">🎨 Color-Word Focus</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Classic brain-awakener: ignore the word and tap the <strong>INK color</strong>!
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="rounded-full bg-pink-100 px-3 py-1 text-pink-800 dark:bg-pink-950/70 dark:text-pink-300">
            {score} / {TOTAL} matched
          </span>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="h-2.5 w-full overflow-hidden rounded-full bg-pink-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-rose-500 via-sky-500 to-emerald-500 transition-all duration-300"
          style={{ width: `${(score / TOTAL) * 100}%` }}
        />
      </div>

      {done ? (
        <CelebrationCard
          emojiRow="🎨🌈🧠🏆🥳"
          title={`Super focus, ${first}! Your brain is wide awake! ✨`}
          subtitle="You just beat a classic attention puzzle—that breaks rumination fast and boosts mental agility! Keep smiling! 😄💫"
          statText="6 / 6 ink colors spotted accurately 🎯"
          nextLabel="Try Cheeky Button 😈"
          onReplay={reset}
          onNext={onNext}
        />
      ) : (
        <div className="rounded-3xl border border-pink-200/80 bg-gradient-to-br from-rose-50/70 via-white to-violet-50/70 p-6 text-center shadow-inner dark:border-slate-700 dark:from-slate-800/90 dark:via-slate-900 dark:to-violet-950/30">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            What color is the ink?
          </p>
          <p className={`mt-2 text-4xl font-black uppercase tracking-widest sm:text-5xl ${current.ink.textClass}`}>
            {current.word}
          </p>
          <div className="mx-auto mt-6 grid max-w-md grid-cols-2 gap-3 sm:grid-cols-4">
            {STROOP_COLORS.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => choose(c.name)}
                className={`cursor-pointer rounded-2xl py-3 text-xs font-extrabold shadow-sm transition hover:-translate-y-0.5 active:scale-95 sm:text-sm ${c.btnClass}`}
              >
                {c.name}
              </button>
            ))}
          </div>
          <p className="mt-4 text-xs font-semibold text-slate-600 dark:text-slate-300">{feedback}</p>
        </div>
      )}
    </div>
  );
}

const CHEEKY_SPOTS = [
  { top: "14%", left: "12%" },
  { top: "16%", left: "66%" },
  { top: "64%", left: "14%" },
  { top: "62%", left: "64%" },
  { top: "40%", left: "38%" },
  { top: "24%", left: "40%" },
  { top: "66%", left: "40%" },
];

const CHEEKY_TAUNTS = [
  "Nope! Too slow! 😜",
  "Whoa! Missed me by a mile! 😂",
  "Almost! Even Monday mornings catch faster! ⏰",
  "Okay I'm tired now… SIKE! 🏃💨",
  "One more try, superstar… haha gotcha! 😆",
];

function CheekyButtonGame({ onComplete, soundOn, userName, onNext }) {
  const MAX_DODGES = 5;
  const [dodges, setDodges] = useState(0);
  const [spotIdx, setSpotIdx] = useState(4);
  const [taunt, setTaunt] = useState("Think you can tap the Free Happiness button? Go ahead! 😈");
  const [caught, setCaught] = useState(false);
  const first = userName ? userName.split(" ")[0] : "Legend";
  const dizzy = dodges >= MAX_DODGES;

  const dodge = () => {
    if (dizzy || caught) return;
    playSoftPop(soundOn);
    const nextDodges = dodges + 1;
    setDodges(nextDodges);
    setSpotIdx((prev) => {
      let next = Math.floor(Math.random() * CHEEKY_SPOTS.length);
      if (next === prev) next = (next + 2) % CHEEKY_SPOTS.length;
      return next;
    });
    if (nextDodges >= MAX_DODGES) {
      setTaunt("😵‍💫 Okay okay! I'm dizzy… you can tap me now! 🏳️");
    } else {
      setTaunt(CHEEKY_TAUNTS[(nextDodges - 1) % CHEEKY_TAUNTS.length]);
    }
  };

  const handleClick = () => {
    if (dizzy) {
      setCaught(true);
      playCelebrationChime(soundOn);
      onComplete("game-cheeky-button", "Catch the Cheeky Button");
    } else {
      dodge();
    }
  };

  const reset = () => {
    setDodges(0);
    setSpotIdx(4);
    setCaught(false);
    setTaunt("Think you can tap the Free Happiness button? Go ahead! 😈");
  };

  const pos = dizzy ? { top: "40%", left: "50%" } : CHEEKY_SPOTS[spotIdx];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold">😈 Catch the Cheeky Button</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Playful mini-troll! It loves dodging—but tire it out (5 hops) and claim victory! 😂
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="rounded-full bg-orange-100 px-3 py-1 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300">
            Dodges: {dodges} / {MAX_DODGES}
          </span>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      {caught ? (
        <CelebrationCard
          emojiRow="😂🏆🎉😈✨"
          title={`GOTCHA! You finally caught it, ${first}! 🤣`}
          subtitle="Hope that cheeky little button cracked a smile! Laughing at silly moments instantly drops stress hormones. You win! 🥳💛"
          statText="Cheeky button officially defeated after 5 dodges 🏳️😄"
          nextLabel="Try Sequence Glow 🌈"
          onReplay={reset}
          onNext={onNext}
        />
      ) : (
        <div className="space-y-3">
          <p className="rounded-2xl bg-orange-50 px-4 py-2.5 text-center text-xs font-bold text-orange-800 dark:bg-orange-950/40 dark:text-orange-200">
            {taunt}
          </p>
          <div className="relative h-64 w-full overflow-hidden rounded-3xl border border-orange-200/80 bg-gradient-to-br from-amber-50 via-rose-50/40 to-sky-50/70 shadow-inner dark:border-slate-700 dark:from-slate-800/90 dark:via-slate-900 dark:to-rose-950/25">
            <button
              type="button"
              onMouseEnter={() => {
                if (!dizzy && window.matchMedia("(pointer: fine)").matches) dodge();
              }}
              onClick={handleClick}
              style={{
                top: pos.top,
                left: pos.left,
                transform: dizzy ? "translate(-50%, 0)" : "translate(0, 0)",
              }}
              className={`absolute cursor-pointer rounded-2xl px-4 py-3 text-xs font-extrabold text-white shadow-lg transition-all duration-200 sm:text-sm ${
                dizzy
                  ? "animate-bounce bg-gradient-to-r from-emerald-500 to-sky-500 ring-4 ring-emerald-200"
                  : "bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500 hover:scale-105"
              }`}
            >
              {dizzy ? "Okay, Tap Me! 😵‍💫" : "Tap for Joy! 🎁"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const SEQ_PADS = [
  { id: 0, label: "Sun", emoji: "☀️", freq: 392.0, off: "bg-amber-200/80 dark:bg-amber-900/50", on: "bg-amber-400 scale-105 ring-4 ring-amber-200 shadow-xl" },
  { id: 1, label: "Sky", emoji: "💧", freq: 493.88, off: "bg-sky-200/80 dark:bg-sky-900/50", on: "bg-sky-400 scale-105 ring-4 ring-sky-200 shadow-xl" },
  { id: 2, label: "Mint", emoji: "🍃", freq: 587.33, off: "bg-emerald-200/80 dark:bg-emerald-900/50", on: "bg-emerald-400 scale-105 ring-4 ring-emerald-200 shadow-xl" },
  { id: 3, label: "Bloom", emoji: "🌸", freq: 659.25, off: "bg-pink-200/80 dark:bg-pink-900/50", on: "bg-pink-400 scale-105 ring-4 ring-pink-200 shadow-xl" },
];

function playTone(freq, enabled) {
  if (!enabled || typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.09, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.27);
    window.setTimeout(() => ctx.close().catch(() => {}), 350);
  } catch {
    // Ignore audio errors
  }
}

function SequenceGlowGame({ onComplete, soundOn, userName, onNext }) {
  const TARGET_LEVELS = 4; // lengths 2, 3, 4, 5
  const [sequence, setSequence] = useState([]);
  const [userStep, setUserStep] = useState(0);
  const [litPad, setLitPad] = useState(null);
  const [phase, setPhase] = useState("idle"); // idle | showing | input | won
  const [level, setLevel] = useState(0);
  const [message, setMessage] = useState("Watch the glowing pattern, then repeat it back! 🌈");
  const timersRef = useRef([]);
  const first = userName ? userName.split(" ")[0] : "Maestro";

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => clearTimers, []);

  const playSequence = (seq) => {
    clearTimers();
    setPhase("showing");
    setUserStep(0);
    setMessage("Watch closely… 👀");
    seq.forEach((padId, i) => {
      const tOn = window.setTimeout(() => {
        setLitPad(padId);
        playTone(SEQ_PADS[padId].freq, soundOn);
      }, 450 + i * 680);
      const tOff = window.setTimeout(() => {
        setLitPad(null);
      }, 450 + i * 680 + 420);
      timersRef.current.push(tOn, tOff);
    });
    const tDone = window.setTimeout(() => {
      setPhase("input");
      setMessage("Your turn! Tap the same pattern ✨");
    }, 450 + seq.length * 680 + 120);
    timersRef.current.push(tDone);
  };

  const startGame = () => {
    const seq = [
      Math.floor(Math.random() * 4),
      Math.floor(Math.random() * 4),
    ];
    setSequence(seq);
    setLevel(1);
    playSequence(seq);
  };

  const handlePad = (padId) => {
    if (phase !== "input") return;
    setLitPad(padId);
    playTone(SEQ_PADS[padId].freq, soundOn);
    window.setTimeout(() => setLitPad(null), 190);

    if (sequence[userStep] === padId) {
      if (userStep + 1 === sequence.length) {
        if (level >= TARGET_LEVELS) {
          setPhase("won");
          playCelebrationChime(soundOn);
          onComplete("game-sequence-glow", "Sequence Glow");
        } else {
          const nextSeq = [...sequence, Math.floor(Math.random() * 4)];
          setSequence(nextSeq);
          setLevel((lv) => lv + 1);
          setMessage("Awesome memory! Next level… 🎉");
          const t = window.setTimeout(() => playSequence(nextSeq), 700);
          timersRef.current.push(t);
        }
      } else {
        setUserStep((s) => s + 1);
      }
    } else {
      setMessage("Oops, close one! Let me replay the pattern for you 😊");
      const t = window.setTimeout(() => playSequence(sequence), 650);
      timersRef.current.push(t);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold">🌈 Sequence Glow</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Follow the glowing musical pads across 4 quick levels to boost working memory!
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="rounded-full bg-indigo-100 px-3 py-1 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300">
            Level: {level} / {TARGET_LEVELS}
          </span>
          {phase !== "idle" && (
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Restart
            </button>
          )}
        </div>
      </div>

      {phase === "won" ? (
        <CelebrationCard
          emojiRow="🌈🎵🧠🏆✨"
          title={`Incredible memory, ${first}! All 4 levels cleared! 🌟`}
          subtitle="You held a 5-note sequence cleanly—your working memory and focus are firing strong today! Bravo! 👏😄"
          statText="4 / 4 glowing musical levels mastered 🎶"
          nextLabel="Try Emoji Odd-One-Out 🧩"
          onReplay={startGame}
          onNext={onNext}
        />
      ) : (
        <div className="rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/70 via-white to-sky-50/70 p-5 text-center shadow-inner dark:border-slate-700 dark:from-slate-800/90 dark:via-slate-900 dark:to-indigo-950/30">
          <div className="mb-4 flex flex-wrap items-center justify-center gap-3">
            <span className="rounded-full bg-white/90 px-4 py-1.5 text-xs font-bold text-indigo-800 shadow-xs dark:bg-slate-800 dark:text-indigo-200">
              {message}
            </span>
            {phase === "idle" && (
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95"
              >
                <Play className="h-3.5 w-3.5" /> Start Pattern 🎵
              </button>
            )}
          </div>
          <div className="mx-auto grid max-w-xs grid-cols-2 gap-4">
            {SEQ_PADS.map((pad) => (
              <button
                key={pad.id}
                type="button"
                disabled={phase !== "input"}
                onClick={() => handlePad(pad.id)}
                className={`flex h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-3xl text-xs font-extrabold text-slate-900 transition-all duration-150 disabled:cursor-default ${
                  litPad === pad.id ? pad.on : pad.off
                }`}
              >
                <span className="text-3xl" aria-hidden="true">{pad.emoji}</span>
                <span>{pad.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const ODD_ROUNDS = [
  { normal: "😊", odd: "😉", hint: "One smiley is winking!" },
  { normal: "🐱", odd: "🐯", hint: "One cat got stripes!" },
  { normal: "🌻", odd: "🌼", hint: "One flower has white petals!" },
  { normal: "🍩", odd: "🍪", hint: "One snack has chocolate chips!" },
  { normal: "🐻", odd: "🐨", hint: "One bear is secretly a koala!" },
];

function OddEmojiGame({ onComplete, soundOn, userName, onNext }) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [oddPos, setOddPos] = useState(() => Math.floor(Math.random() * 16));
  const [feedback, setFeedback] = useState("Spot the sneaky imposter emoji! 🔍");
  const [done, setDone] = useState(false);
  const first = userName ? userName.split(" ")[0] : "Detective";
  const round = ODD_ROUNDS[roundIdx];

  const pickCell = (idx) => {
    if (done) return;
    if (idx === oddPos) {
      playSoftPop(soundOn);
      if (roundIdx + 1 >= ODD_ROUNDS.length) {
        setDone(true);
        playCelebrationChime(soundOn);
        onComplete("game-odd-emoji", "Emoji Odd-One-Out");
      } else {
        setRoundIdx((r) => r + 1);
        setOddPos(Math.floor(Math.random() * 16));
        setFeedback("Sharp eyes! Found it! On to the next one ✨");
      }
    } else {
      setFeedback(`Not quite! Hint: ${round.hint} 😄`);
    }
  };

  const reset = () => {
    setRoundIdx(0);
    setOddPos(Math.floor(Math.random() * 16));
    setFeedback("Spot the sneaky imposter emoji! 🔍");
    setDone(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold">🧩 Emoji Odd-One-Out</h3>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Find the sneaky emoji hiding in the crowd—instant smile + sharp visual focus!
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
            Round: {done ? ODD_ROUNDS.length : roundIdx + 1} / {ODD_ROUNDS.length}
          </span>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      {done ? (
        <CelebrationCard
          emojiRow="🔍🧩🎉😎🌟"
          title={`Eagle eyes, ${first}! You spotted every sneaky emoji! 🥳`}
          subtitle="Playful visual puzzles refresh tired study eyes and spark quick joy. Go take on the rest of your day smiling! 😄💛"
          statText="5 / 5 imposters caught red-handed! 🎯"
          nextLabel="Play Bubble Pop Calm 🫧"
          onReplay={reset}
          onNext={onNext}
        />
      ) : (
        <div className="rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/70 via-white to-amber-50/60 p-5 text-center shadow-inner dark:border-slate-700 dark:from-slate-800/90 dark:via-slate-900 dark:to-emerald-950/25">
          <p className="mb-4 text-xs font-bold text-slate-700 dark:text-slate-200">{feedback}</p>
          <div className="mx-auto grid max-w-sm grid-cols-4 gap-2.5">
            {Array.from({ length: 16 }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => pickCell(idx)}
                className="flex h-16 cursor-pointer items-center justify-center rounded-2xl border border-slate-200/80 bg-white text-3xl shadow-xs transition hover:scale-105 hover:border-emerald-400 active:scale-95 dark:border-slate-700 dark:bg-slate-800"
                aria-label={`Grid emoji ${idx + 1}`}
              >
                {idx === oddPos ? round.odd : round.normal}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const GAME_TABS = [
  { id: "bubble", emoji: "🫧", label: "Bubble Pop", desc: "Release stress", itemId: "game-bubble-pop" },
  { id: "reflex", emoji: "⚡", label: "Reflex Tap", desc: "Snappy speed", itemId: "game-color-focus" },
  { id: "memory", emoji: "🧠", label: "Wellness Match", desc: "Calm memory", itemId: "game-memory-match" },
  { id: "math", emoji: "🔢", label: "Math Spark", desc: "Wake up brain", itemId: "game-math-spark" },
  { id: "stroop", emoji: "🎨", label: "Color Focus", desc: "Sharp focus", itemId: "game-color-word" },
  { id: "cheeky", emoji: "😈", label: "Cheeky Button", desc: "Smile & laugh", itemId: "game-cheeky-button" },
  { id: "sequence", emoji: "🌈", label: "Sequence Glow", desc: "Pattern memory", itemId: "game-sequence-glow" },
  { id: "odd", emoji: "🧩", label: "Odd Emoji", desc: "Spot imposter", itemId: "game-odd-emoji" },
];

export function ReliefGames({ onComplete, userName }) {
  const [activeTab, setActiveTab] = useState("bubble");
  const [soundOn, setSoundOn] = useState(true);
  const [finishedIds, setFinishedIds] = useState([]);

  const handleComplete = (itemId, title) => {
    setFinishedIds((prev) => (prev.includes(itemId) ? prev : [...prev, itemId]));
    onComplete(itemId, title);
  };

  const goNext = () => {
    const order = ["bubble", "reflex", "memory", "math", "stroop", "cheeky", "sequence", "odd"];
    const nextIdx = (order.indexOf(activeTab) + 1) % order.length;
    setActiveTab(order[nextIdx]);
  };

  return (
    <section
      id="relief-games"
      className="overflow-hidden rounded-3xl border border-indigo-200/80 bg-white shadow-md dark:border-indigo-900/70 dark:bg-slate-900"
    >
      {/* Colorful Top Accent Bar */}
      <div className="h-1.5 w-full bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-400" />

      <div className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-sky-500 to-emerald-400 text-white shadow-md">
              <Gamepad2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold sm:text-xl">Active Relief Mini-Games 🎮</h2>
                {finishedIds.length > 0 && (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                    {finishedIds.length}/8 played 🎉
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                Quick, joyful 1-minute games to shake off stress, brighten your mood, and celebrate every small win! ✨
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            aria-label={soundOn ? "Mute game sounds" : "Enable game sounds"}
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5 text-emerald-600" /> : <VolumeX className="h-3.5 w-3.5" />}
            {soundOn ? "Sound On" : "Muted"}
          </button>
        </div>

        {/* Attractive Game Selector Tabs */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {GAME_TABS.map((tab) => {
            const active = activeTab === tab.id;
            const completed = finishedIds.includes(tab.itemId);
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-xs transition-all ${
                  active
                    ? "scale-[1.01] border-indigo-400 bg-gradient-to-br from-indigo-50 via-sky-50 to-emerald-50 text-indigo-900 shadow-sm dark:border-indigo-500 dark:from-indigo-950/70 dark:via-slate-800 dark:to-emerald-950/40 dark:text-indigo-100"
                    : "border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="text-xl" aria-hidden="true">{tab.emoji}</span>
                  <span>
                    <span className="block font-extrabold">{tab.label}</span>
                    <span className="text-[10px] opacity-75">{tab.desc}</span>
                  </span>
                </span>
                {completed && <span className="text-sm" aria-label="Completed">✅</span>}
              </button>
            );
          })}
        </div>

        <div className="mt-5">
          {activeTab === "bubble" && (
            <BubblePopGame onComplete={handleComplete} soundOn={soundOn} userName={userName} onNext={goNext} />
          )}
          {activeTab === "reflex" && (
            <ColorFocusGame onComplete={handleComplete} soundOn={soundOn} userName={userName} onNext={goNext} />
          )}
          {activeTab === "memory" && (
            <CalmMemoryGame onComplete={handleComplete} soundOn={soundOn} userName={userName} onNext={goNext} />
          )}
          {activeTab === "math" && (
            <CalmMathSparkGame onComplete={handleComplete} soundOn={soundOn} userName={userName} onNext={goNext} />
          )}
          {activeTab === "stroop" && (
            <StroopColorGame onComplete={handleComplete} soundOn={soundOn} userName={userName} onNext={goNext} />
          )}
          {activeTab === "cheeky" && (
            <CheekyButtonGame onComplete={handleComplete} soundOn={soundOn} userName={userName} onNext={goNext} />
          )}
          {activeTab === "sequence" && (
            <SequenceGlowGame onComplete={handleComplete} soundOn={soundOn} userName={userName} onNext={goNext} />
          )}
          {activeTab === "odd" && (
            <OddEmojiGame onComplete={handleComplete} soundOn={soundOn} userName={userName} onNext={goNext} />
          )}
        </div>
      </div>
    </section>
  );
}
