"use client";
import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import Arena, { useStartCountdown } from "@/components/Arena";
import { mathProblem, type MathLevel, type MathProblem } from "@/lib/minigames";
import { mathChoices } from "@/lib/arcade";
import { beep, buzz, unlockAudio } from "@/lib/sound";

const TARGET = 10;
const LOCK_MS = 800;

/** Dua pemain berhadapan, soal sama, pilihan ganda. Yang duluan benar dapat poin. */
export default function Duel({ level, onExit }: { level: MathLevel; onExit: () => void }) {
  const [q, setQ] = useState<{ p: MathProblem; choices: number[] } | null>(null);
  const [pts, setPts] = useState([0, 0]);
  const [lockUntil, setLockUntil] = useState([0, 0]);
  const [phase, setPhase] = useState<"count" | "go" | "over">("count");
  const [busy, setBusy] = useState(false);
  const next = () => {
    const p = mathProblem(level);
    setQ({ p, choices: mathChoices(p.answer) });
  };
  const cd = useStartCountdown(() => {
    next();
    setPhase("go");
  });
  const start = () => {
    unlockAudio();
    setPts([0, 0]);
    setLockUntil([0, 0]);
    setPhase("count");
    cd.start();
  };
  useEffect(() => {
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pick = (player: number, v: number) => {
    if (phase !== "go" || !q || busy || Date.now() < lockUntil[player]) return;
    if (v !== q.p.answer) {
      buzz(100);
      setPts((x) => x.map((s, i) => (i === player ? Math.max(0, s - 1) : s)));
      setLockUntil((x) => x.map((s, i) => (i === player ? Date.now() + LOCK_MS : s)));
      return;
    }
    beep(660, 80);
    const np = pts.map((s, i) => (i === player ? s + 1 : s));
    setPts(np);
    if (np[player] >= TARGET) return setPhase("over");
    setBusy(true);
    setTimeout(() => {
      next();
      setBusy(false);
    }, 300);
  };

  const half = (player: number) => (
    <div className={`flex flex-1 flex-col justify-center gap-4 p-5 ${player === 0 ? "rotate-180" : ""}`}>
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-muted">Pemain {player + 1}</span>
        <span className="text-3xl font-bold tabular-nums">{pts[player]}</span>
      </div>
      {phase === "count" && <p className="text-center text-6xl font-bold">{cd.count}</p>}
      {phase === "go" && q && (
        <>
          <p className="text-center text-5xl font-bold tabular-nums">{q.p.text}</p>
          <div className="grid grid-cols-2 gap-2">
            {q.choices.map((c) => (
              <button key={c} onPointerDown={() => pick(player, c)} className={`rounded-xl border-2 border-ink bg-surface py-4 text-2xl font-semibold tabular-nums active:bg-ink active:text-bg ${Date.now() < lockUntil[player] ? "opacity-40" : ""}`}>
                {c}
              </button>
            ))}
          </div>
        </>
      )}
      {phase === "over" && <p className="text-center text-4xl font-bold">{pts[player] >= TARGET ? "MENANG" : "KALAH"}</p>}
    </div>
  );

  return (
    <Arena onExit={onExit}>
      <div className="flex h-full flex-col">
        {half(0)}
        <div className="h-1 bg-line" />
        {half(1)}
      </div>
      {phase === "over" && (
        <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
          <button onClick={start} className="btn-tool-solid px-5 py-3">
            <RotateCcw size={16} /> Lagi
          </button>
        </div>
      )}
    </Arena>
  );
}
