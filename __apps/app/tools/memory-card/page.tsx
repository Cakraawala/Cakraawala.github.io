"use client";
import { useEffect, useRef, useState } from "react";
import {
  Anchor,
  Apple,
  Bike,
  Bird,
  Brain,
  Carrot,
  Cat,
  Cherry,
  Coffee,
  Crown,
  Dog,
  Fish,
  Gamepad2,
  Gem,
  IceCreamCone,
  Leaf,
  Music,
  Pizza,
  Plane,
  Rabbit,
  Rocket,
  RotateCcw,
  Star,
  Timer,
  Trophy,
  Turtle,
  Umbrella,
  type LucideIcon,
} from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ShareResultButton from "@/components/ShareResultButton";
import { pill } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { closeOpen, flip, fmtTime, isWon, makeDeck, stars, type MemoryState } from "@/lib/memory";

// Palette shades are CSS variables (readable in light and dark mode).
const FACES: [LucideIcon, string][] = [
  [Cat, "text-amber-700"],
  [Dog, "text-orange-700"],
  [Fish, "text-sky-700"],
  [Bird, "text-cyan-700"],
  [Rabbit, "text-rose-700"],
  [Turtle, "text-emerald-700"],
  [Coffee, "text-amber-700"],
  [Pizza, "text-orange-700"],
  [IceCreamCone, "text-pink-700"],
  [Apple, "text-red-700"],
  [Cherry, "text-rose-700"],
  [Carrot, "text-orange-700"],
  [Rocket, "text-indigo-700"],
  [Plane, "text-sky-700"],
  [Bike, "text-lime-700"],
  [Anchor, "text-blue-700"],
  [Umbrella, "text-violet-700"],
  [Music, "text-pink-700"],
  [Gamepad2, "text-purple-700"],
  [Leaf, "text-green-700"],
  [Crown, "text-yellow-700"],
  [Gem, "text-cyan-700"],
];

const LEVELS = [
  { key: "mudah", label: "Mudah 4x3", cols: 4, pairs: 6 },
  { key: "sedang", label: "Sedang 4x4", cols: 4, pairs: 8 },
  { key: "sulit", label: "Sulit 5x4", cols: 5, pairs: 10 },
  { key: "ahli", label: "Ahli 6x6", cols: 6, pairs: 18 },
] as const;
type Level = (typeof LEVELS)[number]["key"];
type Best = Record<string, { moves: number; time: number }>;

const EMPTY: MemoryState = { cards: [], open: [], matched: [], moves: 0 };

export default function MemoryCardPage() {
  const [level, setLevel] = useState<Level>("sedang");
  const cfg = LEVELS.find((l) => l.key === level)!;
  const [s, setS] = useState<MemoryState>(EMPTY);
  const [startAt, setStartAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [best, setBest] = useLocalStorage<Best>("memory-card-best", {});
  const [record, setRecord] = useState<"" | "moves" | "time" | "both">("");
  const hide = useRef<ReturnType<typeof setTimeout> | null>(null);

  const won = isWon(s);
  const elapsed = startAt ? Math.max(0, (now - startAt) / 1000) : 0;

  const restart = (lv: Level = level) => {
    if (hide.current) clearTimeout(hide.current);
    const c = LEVELS.find((l) => l.key === lv)!;
    setS(makeDeck(c.pairs, FACES.length));
    setStartAt(null);
    setNow(0);
    setRecord("");
  };

  // deal on the client only (random order must not be baked into the static HTML)
  useEffect(() => {
    restart(level);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deal again only when the level changes
  }, [level]);

  // clock
  useEffect(() => {
    if (!startAt || won) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [startAt, won]);

  // save best when the board is cleared
  useEffect(() => {
    if (!won || !startAt) return;
    const time = Math.floor((Date.now() - startAt) / 1000);
    setNow(Date.now());
    const prev = best[level];
    const betterMoves = !prev || s.moves < prev.moves;
    const betterTime = !prev || time < prev.time;
    if (betterMoves || betterTime) {
      setBest((b) => ({ ...b, [level]: { moves: Math.min(s.moves, prev?.moves ?? Infinity), time: Math.min(time, prev?.time ?? Infinity) } }));
      setRecord(betterMoves && betterTime ? "both" : betterMoves ? "moves" : "time");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per win
  }, [won]);

  const onFlip = (i: number) => {
    if (won) return;
    if (!startAt) {
      setStartAt(Date.now());
      setNow(Date.now());
    }
    if (hide.current) clearTimeout(hide.current);
    const next = flip(s, i);
    setS(next);
    if (next.open.length === 2) hide.current = setTimeout(() => setS(closeOpen), 900);
  };

  const st = stars(s.moves, cfg.pairs);
  const b = best[level];

  return (
    <ToolLayout title="Memory Card Game" category="tools">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {LEVELS.map((l) => (
              <button key={l.key} className={pill(level === l.key)} onClick={() => setLevel(l.key)}>
                {l.label}
              </button>
            ))}
          </div>
          <button className="btn-tool" onClick={() => restart()}>
            <RotateCcw size={15} /> Ulang
          </button>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm tabular-nums">
          <span>
            Langkah <b>{s.moves}</b>
          </span>
          <span className="inline-flex items-center gap-1">
            <Timer size={14} /> <b>{fmtTime(elapsed)}</b>
          </span>
          <span>
            Pasangan <b>{s.matched.length / 2}</b>/{cfg.pairs}
          </span>
          {b && (
            <span className="text-muted">
              Rekor: {b.moves} langkah, {fmtTime(b.time)}
            </span>
          )}
        </div>

        <div className="mx-auto grid max-w-2xl gap-2 sm:gap-3" style={{ gridTemplateColumns: `repeat(${cfg.cols}, minmax(0, 1fr))` }}>
          {s.cards.map((c, i) => {
            const up = s.open.includes(i) || s.matched.includes(i);
            const done = s.matched.includes(i);
            const [Icon, color] = FACES[c.face];
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onFlip(i)}
                aria-label={up ? `Kartu ${i + 1} terbuka` : `Kartu ${i + 1}, tertutup`}
                disabled={done}
                className={`flex aspect-square items-center justify-center rounded-lg border-2 transition-all duration-200 ${
                  up ? (done ? "border-line bg-surface opacity-60" : "border-ink bg-surface") : "border-ink bg-ink hover:bg-accent hover:border-accent"
                }`}
              >
                {up ? <Icon className={`h-1/2 w-1/2 ${color}`} strokeWidth={1.75} /> : <Brain className="h-1/3 w-1/3 text-bg/40" strokeWidth={1.5} />}
              </button>
            );
          })}
        </div>

        {won && (
          <div className="mx-auto max-w-2xl space-y-3 rounded-xl border-2 border-ink bg-surface p-5 text-center">
            <p className="flex items-center justify-center gap-1">
              {[1, 2, 3].map((k) => (
                <Star key={k} size={26} className={k <= st ? "fill-amber-400 text-amber-400" : "text-line"} />
              ))}
            </p>
            <p className="text-2xl font-bold">
              Selesai dalam {s.moves} langkah, {fmtTime(elapsed)}
            </p>
            {record && (
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-term">
                <Trophy size={16} /> Rekor baru{record === "moves" ? " (langkah)" : record === "time" ? " (waktu)" : ""}
              </p>
            )}
            <p className="text-sm text-muted">Paling sempurna {cfg.pairs} langkah, artinya tiap pasangan langsung ketemu.</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button className="btn-tool-solid" onClick={() => restart()}>
                <RotateCcw size={15} /> Main lagi
              </button>
              <ShareResultButton
                filename="memory-card"
                text={`Memory Card ${cfg.label}: ${s.moves} langkah dalam ${fmtTime(elapsed)}. Bisa lebih cepat?`}
                card={{
                  kicker: "Memory Card Game",
                  headline: `${s.moves} langkah`,
                  sub: `Level ${cfg.label}, ${st} dari 3 bintang`,
                  rows: [
                    ["Waktu", fmtTime(elapsed)],
                    ["Pasangan", String(cfg.pairs)],
                    ["Rekor langkah", String(best[level]?.moves ?? s.moves)],
                  ],
                  path: "/tools/memory-card",
                }}
              />
            </div>
          </div>
        )}
      </div>
    </ToolLayout>
  );
}
