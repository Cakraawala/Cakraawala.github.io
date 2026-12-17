"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bomb, RotateCcw, Shuffle, Volume2, VolumeX } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { pill } from "@/components/CalcParts";
import { TOPICS } from "@/data/games/bom-waktu";
import { useDeck } from "@/lib/useDeck";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { FUSES, START_LETTERS, fuseMs, tickGap, type FuseLength } from "@/lib/minigames";
import { beep, boom, buzz, unlockAudio } from "@/lib/sound";

type Topic = (typeof TOPICS)[number];
const CATEGORIES = Array.from(new Set(TOPICS.map((t) => t.category)));
type Phase = "idle" | "running" | "boom";

export default function BomWaktuPage() {
  const [cats, setCats] = useLocalStorage<string[]>("bw-cats", CATEGORIES);
  const [fuse, setFuse] = useLocalStorage<FuseLength>("bw-fuse", "sedang");
  const [letterOn, setLetterOn] = useLocalStorage("bw-letter", false);
  const [sound, setSound] = useLocalStorage("bw-sound", true);
  const [playersText, setPlayersText] = useLocalStorage("bw-players", "");
  const [phase, setPhase] = useState<Phase>("idle");
  const [letter, setLetter] = useState("");
  const [losses, setLosses] = useState<Record<string, number>>({});
  const [blamed, setBlamed] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const filter = useCallback((t: Topic) => cats.includes(t.category), [cats]);
  const deck = useDeck(TOPICS, filter);
  const players = useMemo(() => Array.from(new Set(playersText.split(/[,\n]/).map((p) => p.trim()).filter(Boolean))), [playersText]);
  const t = deck.current;
  // topics that already name a letter should not get a second one
  const showLetter = letterOn && t && !/huruf/.test(t.text);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  const newTopic = () => {
    deck.draw();
    setLetter(START_LETTERS[Math.floor(Math.random() * START_LETTERS.length)]);
  };

  const light = () => {
    unlockAudio();
    if (!t || phase === "boom") newTopic();
    setBlamed(null);
    setPhase("running");
    const total = fuseMs(fuse);
    const end = Date.now() + total;
    const tick = () => {
      const left = end - Date.now();
      if (left <= 0) {
        setPhase("boom");
        if (sound) boom();
        buzz([300, 100, 500]);
        return;
      }
      if (sound) beep(left < total * 0.25 ? 1100 : 880, 50, "square", 0.08);
      timer.current = setTimeout(tick, Math.min(tickGap(left, total), left));
    };
    tick();
  };

  const toggleCat = (cat: string) => setCats((p) => (p.includes(cat) ? (p.length > 1 ? p.filter((x) => x !== cat) : p) : [...p, cat]));
  const blame = (p: string) => {
    if (blamed) return;
    setBlamed(p);
    setLosses((l) => ({ ...l, [p]: (l[p] ?? 0) + 1 }));
  };
  const board = Object.entries(losses).sort((a, b) => b[1] - a[1]);

  return (
    <ToolLayout title="Bom Waktu">
      <div className="mx-auto max-w-2xl space-y-5">
        <div
          className={`flex min-h-72 flex-col items-center justify-center gap-4 rounded-xl border-2 p-8 text-center transition-colors ${
            phase === "boom" ? "border-maroon bg-maroon text-bg" : "border-ink bg-surface"
          }`}
          aria-live="polite"
        >
          {phase === "boom" ? (
            <>
              <Bomb size={56} />
              <p className="text-4xl font-bold">DUAR!</p>
              <p>Yang pegang HP sekarang kalah ronde ini.</p>
            </>
          ) : t ? (
            <>
              <Bomb size={44} className={phase === "running" ? "animate-pulse text-maroon" : "text-muted"} />
              <p className="text-muted">Sebut...</p>
              <p className="text-3xl font-bold leading-tight">{t.text}</p>
              {showLetter && (
                <p className="rounded-full border border-ink px-3 py-1 text-sm font-semibold">berawalan huruf {letter}</p>
              )}
              {phase === "running" && <p className="text-sm text-muted">Jawab satu, lalu oper HP ke kanan.</p>}
            </>
          ) : (
            <>
              <Bomb size={44} className="text-muted" />
              <p className="max-w-sm text-muted">
                Duduk melingkar. Tekan nyalakan, sebut satu jawaban sesuai topik, lalu oper HP. Jawaban tidak boleh diulang. Bom meledak di detik yang tidak ada yang tahu.
              </p>
            </>
          )}
        </div>

        {phase === "running" ? (
          <button
            onClick={() => {
              stop();
              setPhase("idle");
            }}
            className="btn-tool w-full py-3.5"
          >
            Jeda dan matikan bom
          </button>
        ) : (
          <div className="flex gap-2">
            <button onClick={light} className="btn-tool-solid flex-1 py-3.5">
              <Bomb size={16} /> {phase === "boom" ? "Ronde berikutnya" : "Nyalakan bom"}
            </button>
            <button onClick={newTopic} className="btn-tool" aria-label="Ganti topik">
              <Shuffle size={16} /> <span className="hidden sm:inline">Ganti topik</span>
            </button>
          </div>
        )}

        {phase === "boom" && players.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm text-muted">{blamed ? `${blamed} kena bom.` : "Siapa yang pegang HP?"}</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {players.map((p) => (
                <button
                  key={p}
                  disabled={!!blamed}
                  onClick={() => blame(p)}
                  className={`rounded-lg border p-3 font-medium ${blamed === p ? "border-maroon bg-maroon/10" : "border-line bg-surface hover:border-ink disabled:opacity-50"}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {board.length > 0 && (
          <div className="rounded-xl border border-line bg-surface p-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="font-medium">Paling sering kena bom</p>
              <button onClick={() => setLosses({})} className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
                <RotateCcw size={13} /> Reset
              </button>
            </div>
            <ol className="space-y-1 text-sm">
              {board.map(([name, n], i) => (
                <li key={name} className="flex justify-between">
                  <span>
                    {i + 1}. {name}
                  </span>
                  <span className="tabular-nums text-muted">{n}x</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        <details className="rounded-xl border border-line bg-surface p-4">
          <summary className="cursor-pointer text-sm font-medium">Pengaturan</summary>
          <div className="mt-3 space-y-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-muted">Sumbu:</span>
              {(Object.keys(FUSES) as FuseLength[]).map((k) => (
                <button key={k} onClick={() => setFuse(k)} className={pill(fuse === k)}>
                  {k} ({FUSES[k][0]}-{FUSES[k][1]} dtk)
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button key={cat} onClick={() => toggleCat(cat)} aria-pressed={cats.includes(cat)} className={pill(cats.includes(cat))}>
                  {cat}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setLetterOn(!letterOn)} aria-pressed={letterOn} className={pill(letterOn)}>
                Tambah huruf awal acak
              </button>
              <button onClick={() => setSound(!sound)} aria-pressed={sound} className={pill(sound)}>
                {sound ? <Volume2 size={14} className="inline" /> : <VolumeX size={14} className="inline" />} Bunyi
              </button>
            </div>
            <label className="block">
              <span className="text-muted">Nama pemain (opsional, untuk catat siapa yang kena bom)</span>
              <textarea
                value={playersText}
                onChange={(e) => setPlayersText(e.target.value)}
                rows={2}
                placeholder="Andi, Budi, Citra"
                className="mt-1 w-full rounded-md border border-line bg-bg p-2.5 focus:border-ink focus:outline-none"
              />
            </label>
          </div>
        </details>
      </div>
    </ToolLayout>
  );
}
