"use client";

import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, SkipForward, Swords, Trophy, Zap } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ShareResultButton from "@/components/ShareResultButton";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { mathPoints, mathProblem, type MathLevel, type MathProblem } from "@/lib/minigames";
import Duel from "./_parts/Duel";

const DURATION = 60;
const LEVELS: [MathLevel, string][] = [
  ["mudah", "Tambah dan kurang sampai 20"],
  ["sedang", "Empat operasi, angka sampai 50"],
  ["sulit", "Angka sampai 200, perkalian sampai 25"],
];
type Phase = "idle" | "running" | "done";

export default function HitungCepatPage() {
  const [level, setLevel] = useLocalStorage<MathLevel>("hc-level", "mudah");
  const [best, setBest] = useLocalStorage<Record<MathLevel, number>>("hc-best", { mudah: 0, sedang: 0, sulit: 0 });
  const [phase, setPhase] = useState<Phase>("idle");
  const [problem, setProblem] = useState<MathProblem | null>(null);
  const [input, setInput] = useState("");
  const [left, setLeft] = useState(DURATION);
  const [stats, setStats] = useState({ score: 0, right: 0, wrong: 0, streak: 0, top: 0 });
  const [flash, setFlash] = useState<"ok" | "no" | null>(null);
  const [newBest, setNewBest] = useState(false);
  const [duel, setDuel] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const endAt = useRef(0);

  useEffect(() => {
    if (phase !== "running") return;
    inputRef.current?.focus();
    const id = setInterval(() => {
      const s = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) setPhase("done");
    }, 200);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== "done") return;
    if (stats.score > best[level]) {
      setBest({ ...best, [level]: stats.score });
      setNewBest(true);
    }
    // only when a round ends
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const start = () => {
    setStats({ score: 0, right: 0, wrong: 0, streak: 0, top: 0 });
    setProblem(mathProblem(level));
    setInput("");
    setLeft(DURATION);
    setNewBest(false);
    endAt.current = Date.now() + DURATION * 1000;
    setPhase("running");
  };

  const blink = (f: "ok" | "no") => {
    setFlash(f);
    setTimeout(() => setFlash(null), 250);
  };
  const advance = () => {
    setProblem(mathProblem(level));
    setInput("");
    inputRef.current?.focus();
  };
  const onType = (v: string) => {
    const clean = v.replace(/\D/g, "").slice(0, 5);
    setInput(clean);
    if (problem && clean !== "" && Number(clean) === problem.answer) {
      setStats((s) => ({ ...s, score: s.score + mathPoints(level, s.streak), right: s.right + 1, streak: s.streak + 1, top: Math.max(s.top, s.streak + 1) }));
      blink("ok");
      advance();
    }
  };
  const miss = () => {
    setStats((s) => ({ ...s, wrong: s.wrong + 1, streak: 0 }));
    blink("no");
    advance();
  };

  return (
    <ToolLayout title="Hitung Cepat">
      <div className="mx-auto max-w-xl space-y-5">
        {phase === "idle" && (
          <div className="space-y-4 rounded-xl border border-line bg-surface p-5">
            <div className="grid gap-2">
              {LEVELS.map(([k, sub]) => (
                <button key={k} onClick={() => setLevel(k)} className={`flex items-center justify-between rounded-lg border p-3 text-left ${level === k ? "border-ink bg-bg" : "border-line hover:border-ink"}`}>
                  <span>
                    <span className="block font-medium capitalize">{k}</span>
                    <span className="text-sm text-muted">{sub}</span>
                  </span>
                  <span className="text-sm text-muted">rekor {best[k]}</span>
                </button>
              ))}
            </div>
            <p className="text-sm text-muted">Jawaban benar langsung lanjut ke soal berikutnya, tidak perlu tekan Enter. Benar 5 kali berturut-turut dapat poin tambahan.</p>
            <button onClick={start} className="btn-tool-solid w-full py-3.5">
              <Play size={16} /> Mulai 60 detik
            </button>
            <button onClick={() => setDuel(true)} className="btn-tool w-full">
              <Swords size={15} /> Adu berdua di satu HP
            </button>
            <p className="text-xs text-muted">Mode adu: HP di tengah, soal sama muncul di dua sisi dengan pilihan jawaban. Yang duluan benar dapat poin, salah -1. Duluan 10 poin menang.</p>
          </div>
        )}

        {phase === "running" && problem && (
          <>
            <div className="flex items-center justify-between text-sm">
              <span className={`font-semibold tabular-nums ${left <= 10 ? "text-maroon" : ""}`}>{left} dtk</span>
              <span className="tabular-nums text-muted">
                {stats.score} poin{stats.streak >= 3 ? ` · beruntun ${stats.streak}` : ""}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-line/60">
              <div className="h-full bg-ink transition-[width] duration-200" style={{ width: `${(left / DURATION) * 100}%` }} />
            </div>
            <div
              className={`rounded-xl border-2 p-8 text-center transition-colors ${
                flash === "ok" ? "border-term bg-term/10" : flash === "no" ? "border-maroon bg-maroon/10" : "border-ink bg-surface"
              }`}
            >
              <p className="text-5xl font-bold tabular-nums">{problem.text}</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (input) miss();
                }}
              >
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => onType(e.target.value)}
                  inputMode="numeric"
                  autoComplete="off"
                  aria-label="Jawaban"
                  placeholder="?"
                  className="mt-5 w-40 rounded-lg border-2 border-ink bg-bg py-3 text-center text-3xl font-semibold tabular-nums focus:outline-none"
                />
              </form>
            </div>
            <button onClick={miss} className="btn-tool w-full">
              <SkipForward size={15} /> Lewati soal
            </button>
          </>
        )}

        {phase === "done" && (
          <div className="space-y-4 rounded-xl border-2 border-ink bg-surface p-6 text-center">
            {newBest && (
              <p className="inline-flex items-center gap-1.5 rounded-full bg-maroon px-3 py-1 text-sm font-semibold text-bg">
                <Trophy size={14} /> Rekor baru
              </p>
            )}
            <p className="text-sm capitalize text-muted">Level {level}</p>
            <p className="text-5xl font-bold tabular-nums">{stats.score}</p>
            <p className="text-muted">poin</p>
            <div className="grid grid-cols-3 gap-2 text-sm">
              <div className="rounded-lg border border-line p-2">
                <b className="block text-lg tabular-nums">{stats.right}</b>benar
              </div>
              <div className="rounded-lg border border-line p-2">
                <b className="block text-lg tabular-nums">{stats.wrong}</b>salah/lewat
              </div>
              <div className="rounded-lg border border-line p-2">
                <b className="block text-lg tabular-nums">{stats.top}</b>beruntun
              </div>
            </div>
            <p className="text-sm text-muted">Rekor level ini: {Math.max(best[level], stats.score)} poin</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button onClick={start} className="btn-tool-solid">
                <RotateCcw size={15} /> Main lagi
              </button>
              <button onClick={() => setPhase("idle")} className="btn-tool">
                <Zap size={15} /> Ganti level
              </button>
              <ShareResultButton
                label="Bagikan"
                filename="hitung-cepat"
                text={`Aku dapat ${stats.score} poin di Hitung Cepat level ${level} (${stats.right} benar dalam 60 detik). Coba kalahkan.`}
                card={{
                  kicker: "Hitung Cepat",
                  headline: `${stats.score} poin`,
                  sub: `Level ${level}, 60 detik`,
                  rows: [
                    ["Benar", String(stats.right)],
                    ["Beruntun terpanjang", String(stats.top)],
                  ],
                  path: "/tools/hitung-cepat",
                }}
              />
            </div>
          </div>
        )}
      </div>
      {duel && <Duel level={level} onExit={() => setDuel(false)} />}
    </ToolLayout>
  );
}
