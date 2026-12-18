"use client";
import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Swords, Trophy } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import Arena, { useStartCountdown } from "@/components/Arena";
import { pill } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { STROOP, stroopRound } from "@/lib/arcade";
import { beep, buzz, unlockAudio } from "@/lib/sound";

// shade tetap; kata ditampilkan di kartu gelap supaya semua warna terbaca di dua mode
const INK = ["text-red-500", "text-blue-500", "text-emerald-500", "text-yellow-400"];
const BTN = ["bg-red-500", "bg-blue-500", "bg-emerald-500", "bg-yellow-400"];
const SOLO_SECS = 30;
const DUEL_TARGET = 10;

function Word({ r }: { r: { word: number; ink: number } }) {
  return (
    <div className="flex h-28 items-center justify-center rounded-xl bg-neutral-900">
      <span className={`text-5xl font-black tracking-wide ${INK[r.ink]}`}>{STROOP[r.word]}</span>
    </div>
  );
}
function Buttons({ onPick, disabled }: { onPick: (i: number) => void; disabled?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {STROOP.map((name, i) => (
        <button key={name} onPointerDown={() => !disabled && onPick(i)} className={`rounded-xl py-5 text-lg font-bold text-neutral-950 ${BTN[i]} active:scale-95`}>
          {name[0] + name.slice(1).toLowerCase()}
        </button>
      ))}
    </div>
  );
}

export default function WarnaMenipuPage() {
  const [best, setBest] = useLocalStorage("stroop-best", 0);
  const [mode, setMode] = useState<"solo" | "duel">("solo");
  // solo
  const [solo, setSolo] = useState<"idle" | "go" | "over">("idle");
  const [r, setR] = useState(() => ({ word: 0, ink: 1 }));
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(SOLO_SECS * 1000);
  const [flash, setFlash] = useState<"ok" | "bad" | null>(null);
  const endAt = useRef(0);
  // duel
  const [open, setOpen] = useState(false);
  const [duel, setDuel] = useState<"count" | "go" | "over">("count");
  const [pts, setPts] = useState([0, 0]);
  const [lock, setLock] = useState(false);
  const cd = useStartCountdown(() => {
    setR(stroopRound());
    setDuel("go");
  });

  useEffect(() => {
    if (solo !== "go") return;
    const id = setInterval(() => {
      const ms = endAt.current - Date.now();
      if (ms <= 0) {
        clearInterval(id);
        setLeft(0);
        setSolo("over");
        beep(440, 400, "square", 0.2);
      } else setLeft(ms);
    }, 100);
    return () => clearInterval(id);
  }, [solo]);
  useEffect(() => {
    if (solo === "over" && score > best) setBest(score);
  }, [solo, score, best, setBest]);

  const startSolo = () => {
    unlockAudio();
    setScore(0);
    setR(stroopRound());
    endAt.current = Date.now() + SOLO_SECS * 1000;
    setLeft(SOLO_SECS * 1000);
    setSolo("go");
  };
  const pickSolo = (i: number) => {
    if (solo !== "go") return;
    const ok = i === r.ink;
    setScore((s) => Math.max(0, s + (ok ? 1 : -1)));
    setFlash(ok ? "ok" : "bad");
    setTimeout(() => setFlash(null), 150);
    if (ok) beep(660, 60);
    else buzz(80);
    setR(stroopRound());
  };

  const startDuel = () => {
    unlockAudio();
    setPts([0, 0]);
    setLock(false);
    setDuel("count");
    cd.start();
  };
  const pickDuel = (p: number, i: number) => {
    if (duel !== "go" || lock) return;
    const ok = i === r.ink;
    const next = pts.map((v, j) => (j === p ? Math.max(0, v + (ok ? 1 : -1)) : v));
    setPts(next);
    if (!ok) return buzz(80);
    beep(660, 80);
    if (next[p] >= DUEL_TARGET) {
      setDuel("over");
      return;
    }
    setLock(true);
    setTimeout(() => {
      setR(stroopRound());
      setLock(false);
    }, 350);
  };

  const half = (p: number) => (
    <div className={`flex flex-1 flex-col justify-center gap-4 p-5 ${p === 0 ? "rotate-180" : ""}`}>
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-muted">Pemain {p + 1}</span>
        <span className="text-3xl font-bold tabular-nums">{pts[p]}</span>
      </div>
      {duel === "count" && <p className="text-center text-6xl font-bold">{cd.count}</p>}
      {duel === "go" && (
        <>
          <Word r={r} />
          <Buttons onPick={(i) => pickDuel(p, i)} disabled={lock} />
        </>
      )}
      {duel === "over" && <p className="text-center text-3xl font-bold">{pts[p] >= DUEL_TARGET ? "MENANG" : "KALAH"}</p>}
    </div>
  );

  return (
    <ToolLayout title="Warna Menipu">
      <div className="mx-auto max-w-md space-y-5">
        <div className="flex gap-2">
          <button onClick={() => setMode("solo")} className={pill(mode === "solo")}>
            Sendiri
          </button>
          <button onClick={() => setMode("duel")} className={pill(mode === "duel")}>
            Adu berdua
          </button>
        </div>
        <p className="text-sm text-muted">Pilih warna tintanya, bukan tulisannya. Kalau tulisannya MERAH tapi warnanya biru, jawabannya Biru.</p>

        {mode === "solo" ? (
          <div className={`space-y-4 rounded-xl border-2 bg-surface p-5 ${flash === "ok" ? "border-term" : flash === "bad" ? "border-maroon" : "border-ink"}`}>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">
                Skor <b className="text-xl tabular-nums text-ink">{score}</b>
              </span>
              <span className="tabular-nums text-muted">{Math.ceil(left / 1000)} dtk</span>
              <span className="inline-flex items-center gap-1 text-muted">
                <Trophy size={14} /> {best}
              </span>
            </div>
            {solo === "go" ? (
              <>
                <Word r={r} />
                <Buttons onPick={pickSolo} />
              </>
            ) : (
              <div className="space-y-3 py-6 text-center">
                {solo === "over" && (
                  <p className="text-2xl font-semibold">
                    {score} benar{score >= best && score > 0 ? ", rekor baru" : ""}
                  </p>
                )}
                <button onClick={startSolo} className="btn-tool-solid px-6 py-3">
                  {solo === "over" ? <RotateCcw size={16} /> : <Play size={16} />} {solo === "over" ? "Main lagi" : `Mulai ${SOLO_SECS} detik`}
                </button>
                <p className="text-xs text-muted">Benar +1, salah -1.</p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-line bg-surface p-5">
            <p className="text-sm text-muted">Taruh HP di antara dua orang. Kalimat yang sama muncul di dua sisi, yang lebih dulu menekan warna tinta yang benar dapat poin. Salah tekan -1. Siapa duluan {DUEL_TARGET} poin, menang.</p>
            <button
              onClick={() => {
                setOpen(true);
                startDuel();
              }}
              className="btn-tool-solid w-full py-3.5"
            >
              <Swords size={16} /> Mulai adu
            </button>
          </div>
        )}
      </div>

      {open && (
        <Arena onExit={() => setOpen(false)}>
          <div className="flex h-full flex-col">
            {half(0)}
            <div className="h-1 bg-line" />
            {half(1)}
          </div>
          {duel === "over" && (
            <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
              <button onClick={startDuel} className="btn-tool-solid px-5 py-3">
                <RotateCcw size={16} /> Lagi
              </button>
            </div>
          )}
        </Arena>
      )}
    </ToolLayout>
  );
}
