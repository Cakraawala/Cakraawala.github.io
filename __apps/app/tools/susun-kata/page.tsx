"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Delete, Lightbulb, Play, RotateCcw, Shuffle, SkipForward } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ShareResultButton from "@/components/ShareResultButton";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { shuffle } from "@/lib/random";
import { scramble, wordAccepted } from "@/lib/minigames";
import { WORDS } from "@/data/games/susun-kata";

type Level = "mudah" | "sedang" | "sulit";
const LEVELS: [Level, string, (n: number) => boolean][] = [
  ["mudah", "4-5 huruf", (n) => n <= 5],
  ["sedang", "6 huruf", (n) => n === 6],
  ["sulit", "7-8 huruf", (n) => n >= 7],
];
const ROUND = 10;
const DICT: ReadonlySet<string> = new Set(WORDS.map((w) => w.word));
type Word = (typeof WORDS)[number];
type Result = { word: string; ok: boolean; points: number };

export default function SusunKataPage() {
  const [level, setLevel] = useLocalStorage<Level>("sk-level", "mudah");
  const [best, setBest] = useLocalStorage<Record<Level, number>>("sk-best", { mudah: 0, sedang: 0, sulit: 0 });
  const [round, setRound] = useState<Word[]>([]);
  const [idx, setIdx] = useState(0);
  const [tiles, setTiles] = useState<string[]>([]);
  const [placed, setPlaced] = useState<number[]>([]);
  const [hints, setHints] = useState(0);
  const [status, setStatus] = useState<"play" | "right" | "skip" | "wrong">("play");
  const [results, setResults] = useState<Result[]>([]);
  const [over, setOver] = useState(false);

  const w = round[idx];
  const finished = over;
  const total = results.reduce((s, r) => s + r.points, 0);
  const guess = placed.map((i) => tiles[i]).join("");

  const load = (word: Word) => {
    setTiles(scramble(word.word));
    setPlaced([]);
    setHints(0);
    setStatus("play");
  };
  const start = () => {
    const fits = LEVELS.find((l) => l[0] === level)![2];
    const picks = shuffle(WORDS.filter((x) => fits(x.word.length))).slice(0, ROUND);
    setRound(picks);
    setIdx(0);
    setResults([]);
    setOver(false);
    load(picks[0]);
  };
  const record = (r: Result) => {
    const next = [...results, r];
    setResults(next);
    if (next.length === round.length) {
      const sum = next.reduce((s, x) => s + x.points, 0);
      if (sum > best[level]) setBest({ ...best, [level]: sum });
    }
  };

  const place = useCallback(
    (i: number) => {
      if (status !== "play" || placed.includes(i)) return;
      setPlaced((p) => [...p, i]);
    },
    [status, placed]
  );
  const unplace = (pos: number) => {
    if (status !== "play" || pos < hints) return;
    setPlaced((p) => p.filter((_, k) => k !== pos));
  };
  const backspace = useCallback(() => {
    if (status !== "play") return;
    setPlaced((p) => (p.length > hints ? p.slice(0, -1) : p));
  }, [status, hints]);

  // check once every slot is filled
  useEffect(() => {
    if (!w || status !== "play" || placed.length !== tiles.length) return;
    if (wordAccepted(guess, w.word, DICT)) {
      setStatus("right");
      record({ word: w.word, ok: true, points: Math.max(1, 10 - hints * 3) });
    } else setStatus("wrong");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placed]);

  useEffect(() => {
    if (status !== "wrong") return;
    const id = setTimeout(() => {
      setPlaced((p) => p.slice(0, hints));
      setStatus("play");
    }, 700);
    return () => clearTimeout(id);
  }, [status, hints]);

  const hint = () => {
    if (!w || status !== "play" || hints >= w.word.length - 1) return;
    const n = hints + 1;
    const used = new Set<number>();
    const prefix = [...w.word.slice(0, n)].map((ch) => {
      const i = tiles.findIndex((t, k) => t === ch && !used.has(k));
      used.add(i);
      return i;
    });
    setPlaced(prefix);
    setHints(n);
  };
  const skip = () => {
    if (!w || status !== "play") return;
    setStatus("skip");
    record({ word: w.word, ok: false, points: 0 });
  };
  const next = () => {
    if (idx + 1 < round.length) {
      setIdx(idx + 1);
      load(round[idx + 1]);
    } else setOver(true);
  };

  // physical keyboard: type letters, Backspace, Enter for next
  const free = useMemo(() => tiles.map((t, i) => (placed.includes(i) ? null : t)), [tiles, placed]);
  useEffect(() => {
    if (!w) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Backspace") return backspace();
      if (e.key === "Enter" && status !== "play" && !finished) return next();
      const ch = e.key.toUpperCase();
      if (/^[A-Z]$/.test(ch)) {
        const i = free.findIndex((t) => t === ch);
        if (i >= 0) place(i);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, free, status, backspace, place, finished]);

  const tile = "flex h-12 w-10 items-center justify-center rounded-md border-2 text-xl font-bold sm:h-14 sm:w-12";

  return (
    <ToolLayout title="Susun Kata">
      <div className="mx-auto max-w-xl space-y-5">
        {round.length === 0 && (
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
            <p className="text-sm text-muted">Tiap kata bernilai 10 poin. Satu petunjuk membuka satu huruf dan memotong 3 poin.</p>
            <button onClick={start} className="btn-tool-solid w-full py-3.5">
              <Play size={16} /> Mulai {ROUND} kata
            </button>
          </div>
        )}

        {w && !finished && (
          <>
            <div className="flex items-center justify-between text-sm text-muted">
              <span>
                Kata {idx + 1} dari {round.length}
              </span>
              <span className="tabular-nums">{total} poin</span>
            </div>
            <div
              className={`space-y-6 rounded-xl border-2 p-6 text-center transition-colors ${
                status === "right" ? "border-term bg-term/10" : status === "wrong" ? "border-maroon bg-maroon/10" : "border-ink bg-surface"
              }`}
            >
              <p className="text-sm text-muted">
                Kategori: <b className="text-ink">{w.category}</b> · {w.word.length} huruf
              </p>
              <div className="flex flex-wrap justify-center gap-1.5" aria-label="Jawaban">
                {tiles.map((_, pos) => {
                  const ch = status === "skip" ? w.word[pos] : placed[pos] !== undefined ? tiles[placed[pos]] : "";
                  return (
                    <button
                      key={pos}
                      onClick={() => unplace(pos)}
                      className={`${tile} ${ch ? (pos < hints ? "border-ink bg-ink text-bg" : "border-ink bg-bg") : "border-dashed border-line"}`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
              {status === "play" || status === "wrong" ? (
                <div className="flex flex-wrap justify-center gap-1.5" aria-label="Huruf acak">
                  {tiles.map((t, i) => (
                    <button key={i} onClick={() => place(i)} disabled={placed.includes(i)} className={`${tile} border-line bg-surface hover:border-ink disabled:opacity-20`}>
                      {t}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="font-semibold">{status === "right" ? `Benar, +${results[results.length - 1]?.points ?? 0} poin` : `Jawabannya ${w.word}`}</p>
              )}
            </div>

            {status === "play" || status === "wrong" ? (
              <div className="grid grid-cols-4 gap-2">
                <button onClick={backspace} className="btn-tool" aria-label="Hapus huruf">
                  <Delete size={16} />
                </button>
                <button onClick={() => setTiles((t) => (placed.length === hints ? shuffle(t) : t))} disabled={placed.length !== hints} className="btn-tool disabled:opacity-40" aria-label="Acak ulang huruf">
                  <Shuffle size={16} />
                </button>
                <button onClick={hint} className="btn-tool">
                  <Lightbulb size={16} /> <span className="hidden sm:inline">Petunjuk</span>
                </button>
                <button onClick={skip} className="btn-tool">
                  <SkipForward size={16} /> <span className="hidden sm:inline">Lewati</span>
                </button>
              </div>
            ) : (
              <button onClick={next} className="btn-tool-solid w-full py-3.5">
                {idx + 1 < round.length ? "Kata berikutnya" : "Lihat hasil"} <ArrowRight size={16} />
              </button>
            )}
          </>
        )}

        {finished && (
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-ink bg-surface p-6 text-center">
              <p className="text-sm capitalize text-muted">Level {level}</p>
              <p className="text-5xl font-bold tabular-nums">{total}</p>
              <p className="text-muted">
                poin · {results.filter((r) => r.ok).length} dari {round.length} kata tersusun
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button onClick={start} className="btn-tool-solid">
                  <RotateCcw size={15} /> Main lagi
                </button>
                <button
                  onClick={() => {
                    setRound([]);
                    setOver(false);
                  }}
                  className="btn-tool"
                >
                  Ganti level
                </button>
                <ShareResultButton
                  label="Bagikan"
                  filename="susun-kata"
                  text={`Aku dapat ${total} poin di Susun Kata level ${level}. Kamu bisa lebih?`}
                  card={{ kicker: "Susun Kata", headline: `${total} poin`, sub: `${results.filter((r) => r.ok).length}/${round.length} kata, level ${level}`, path: "/tools/susun-kata" }}
                />
              </div>
            </div>
            <ul className="flex flex-wrap gap-2 text-sm">
              {results.map((r) => (
                <li key={r.word} className={`rounded-full border px-3 py-1 ${r.ok ? "border-term" : "border-maroon text-maroon"}`}>
                  {r.word}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </ToolLayout>
  );
}
