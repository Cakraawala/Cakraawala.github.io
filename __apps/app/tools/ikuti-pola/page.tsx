"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Trophy, Volume2, VolumeX } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ShareResultButton from "@/components/ShareResultButton";
import { pill } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { extendPattern, flashMs } from "@/lib/minigames";
import { beep, buzz, unlockAudio } from "@/lib/sound";

// fixed 500 shades look the same in light and dark mode
const PADS = [
  { cls: "bg-emerald-500", tone: 330, name: "hijau" },
  { cls: "bg-rose-500", tone: 392, name: "merah" },
  { cls: "bg-sky-500", tone: 440, name: "biru" },
  { cls: "bg-amber-500", tone: 523, name: "kuning" },
  { cls: "bg-violet-500", tone: 587, name: "ungu" },
  { cls: "bg-orange-500", tone: 659, name: "oranye" },
];
type Phase = "idle" | "show" | "input" | "over";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function IkutiPolaPage() {
  const [pads, setPads] = useLocalStorage<4 | 6>("ip-pads", 4);
  const [sound, setSound] = useLocalStorage("ip-sound", true);
  const [best, setBest] = useLocalStorage<Record<string, number>>("ip-best", {});
  const [seq, setSeq] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [lit, setLit] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [newBest, setNewBest] = useState(false);
  const run = useRef(0);

  // rounds fully repeated so far
  const score = Math.max(0, seq.length - 1);
  const bestHere = best[pads] ?? 0;

  const flash = useCallback(
    async (i: number, ms: number) => {
      setLit(i);
      if (sound) beep(PADS[i].tone, ms, "triangle", 0.18);
      await sleep(ms);
      setLit(null);
    },
    [sound]
  );

  const play = useCallback(
    async (s: number[]) => {
      const token = ++run.current;
      setPhase("show");
      setStep(0);
      await sleep(600);
      const ms = flashMs(s.length);
      for (const i of s) {
        if (run.current !== token) return;
        await flash(i, ms);
        await sleep(ms * 0.35);
      }
      if (run.current === token) setPhase("input");
    },
    [flash]
  );

  useEffect(() => () => void run.current++, []);

  const start = () => {
    unlockAudio();
    const s = extendPattern([], pads);
    setSeq(s);
    setNewBest(false);
    void play(s);
  };

  const press = useCallback(
    (i: number) => {
      if (phase !== "input") return;
      if (seq[step] !== i) {
        run.current++;
        setLit(i);
        setTimeout(() => setLit(null), 300);
        if (sound) beep(110, 500, "sawtooth", 0.15);
        buzz(250);
        setPhase("over");
        const got = seq.length - 1;
        if (got > bestHere) {
          setBest({ ...best, [pads]: got });
          setNewBest(true);
        }
        return;
      }
      void flash(i, 180);
      if (step + 1 === seq.length) {
        const s = extendPattern(seq, pads);
        setSeq(s);
        setPhase("show");
        setTimeout(() => void play(s), 400);
      } else setStep(step + 1);
    },
    [phase, seq, step, sound, flash, play, pads, best, bestHere, setBest]
  );

  // keys 1-4 or 1-6
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (n >= 1 && n <= pads) press(n - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press, pads]);

  return (
    <ToolLayout title="Ikuti Pola">
      <div className="mx-auto max-w-md space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <div className="flex gap-2">
            {([4, 6] as const).map((n) => (
              <button key={n} onClick={() => phase !== "show" && phase !== "input" && setPads(n)} className={pill(pads === n)} disabled={phase === "show" || phase === "input"}>
                {n} warna
              </button>
            ))}
            <button onClick={() => setSound(!sound)} aria-pressed={sound} aria-label="Bunyi" className={pill(sound)}>
              {sound ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>
          </div>
          <span className="text-muted">
            rekor <b className="text-ink">{bestHere}</b>
          </span>
        </div>

        <p className="text-center text-sm font-medium" aria-live="polite">
          {phase === "idle" && "Lihat warna yang menyala, lalu tekan dengan urutan yang sama."}
          {phase === "show" && "Perhatikan..."}
          {phase === "input" && `Giliranmu: ${step + 1} dari ${seq.length}`}
          {phase === "over" && `Salah di langkah ${step + 1}. Skor ${score}.`}
        </p>

        <div className={`grid gap-3 ${pads === 4 ? "grid-cols-2" : "grid-cols-3"}`}>
          {PADS.slice(0, pads).map((p, i) => (
            <button
              key={p.name}
              onClick={() => press(i)}
              aria-label={`Warna ${p.name}`}
              className={`aspect-square rounded-2xl ${p.cls} transition-all duration-100 ${
                lit === i ? "scale-[1.03] opacity-100 shadow-[0_0_0_4px_rgb(var(--ink))]" : "opacity-35"
              } ${phase === "input" ? "cursor-pointer hover:opacity-60" : "cursor-default"}`}
            />
          ))}
        </div>

        <p className="text-center text-3xl font-bold tabular-nums">{score}</p>

        {(phase === "idle" || phase === "over") && (
          <div className="space-y-3 text-center">
            {phase === "over" && newBest && (
              <p className="inline-flex items-center gap-1.5 rounded-full bg-maroon px-3 py-1 text-sm font-semibold text-bg">
                <Trophy size={14} /> Rekor baru
              </p>
            )}
            <div className="flex flex-wrap justify-center gap-2">
              <button onClick={start} className="btn-tool-solid px-6 py-3">
                {phase === "over" ? <RotateCcw size={16} /> : <Play size={16} />} {phase === "over" ? "Main lagi" : "Mulai"}
              </button>
              {phase === "over" && score > 0 && (
                <ShareResultButton
                  label="Bagikan"
                  filename="ikuti-pola"
                  text={`Aku bisa mengingat pola ${score} langkah di Ikuti Pola (${pads} warna). Kamu sanggup?`}
                  card={{ kicker: "Ikuti Pola", headline: `${score} langkah`, sub: `${pads} warna`, path: "/tools/ikuti-pola" }}
                />
              )}
            </div>
            <p className="text-xs text-muted">Di keyboard, tekan angka 1-{pads}.</p>
          </div>
        )}
      </div>
    </ToolLayout>
  );
}
