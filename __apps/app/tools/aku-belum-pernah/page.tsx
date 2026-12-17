"use client";

import { useCallback, useMemo, useState } from "react";
import { Hand, RotateCcw, Shuffle } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { pill } from "@/components/CalcParts";
import { CARDS } from "@/data/games/belum-pernah";
import { useDeck } from "@/lib/useDeck";
import { useLocalStorage } from "@/lib/useLocalStorage";

type Card = (typeof CARDS)[number];
const LEVELS = ["Santai", "Seru", "Pedas"] as const;
const LIVES = [3, 5, 10];

export default function AkuBelumPernahPage() {
  const [levels, setLevels] = useLocalStorage<string[]>("abp-levels", ["Santai", "Seru"]);
  const [playersText, setPlayersText] = useLocalStorage("abp-players", "");
  const [maxLives, setMaxLives] = useLocalStorage("abp-lives", 5);
  const [lost, setLost] = useState<Record<string, number>>({});
  const [marked, setMarked] = useState<string[]>([]);

  const filter = useCallback((c: Card) => levels.includes(c.level), [levels]);
  const deck = useDeck(CARDS, filter);
  const players = useMemo(() => Array.from(new Set(playersText.split(/[,\n]/).map((p) => p.trim()).filter(Boolean))), [playersText]);

  const livesOf = (p: string) => maxLives - (lost[p] ?? 0) - (marked.includes(p) ? 1 : 0);
  const alive = players.filter((p) => livesOf(p) > 0);
  const winner = players.length >= 2 && alive.length === 1 ? alive[0] : null;
  const c = deck.current;

  const next = () => {
    if (marked.length) setLost((l) => Object.fromEntries(players.map((p) => [p, (l[p] ?? 0) + (marked.includes(p) ? 1 : 0)])));
    setMarked([]);
    deck.draw();
  };
  const resetLives = () => {
    setLost({});
    setMarked([]);
  };
  const toggleLevel = (lv: string) => setLevels((p) => (p.includes(lv) ? (p.length > 1 ? p.filter((x) => x !== lv) : p) : [...p, lv]));

  return (
    <ToolLayout title="Aku Belum Pernah">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          {LEVELS.map((lv) => (
            <button key={lv} onClick={() => toggleLevel(lv)} aria-pressed={levels.includes(lv)} className={pill(levels.includes(lv))}>
              {lv}
            </button>
          ))}
          <span className="text-sm text-muted">sisa {deck.remaining} dari {deck.poolSize}</span>
        </div>

        <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border-2 border-ink bg-surface p-8 text-center">
          {c ? (
            <>
              <span className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">{c.level}</span>
              <p className="text-lg text-muted">Aku belum pernah...</p>
              <p className="text-2xl font-semibold leading-snug">{c.text}</p>
            </>
          ) : (
            <div className="space-y-2 text-muted">
              <p>Bacakan kartunya. Yang <b className="text-ink">pernah</b> melakukannya kehilangan satu nyawa.</p>
              <p className="text-sm">Isi nama pemain di bawah kalau mau dihitung otomatis. Boleh juga main pakai jari, tanpa nama.</p>
            </div>
          )}
        </div>

        <button onClick={next} className="btn-tool-solid w-full py-3.5">
          <Shuffle size={16} /> {c ? "Kartu berikutnya" : "Ambil kartu"}
        </button>

        {winner && (
          <p className="rounded-xl border-2 border-ink bg-surface p-4 text-center font-semibold">
            Tinggal {winner} yang masih punya nyawa. Dia paling polos di antara kalian.
          </p>
        )}

        {players.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm text-muted">{c ? "Tap nama yang pernah melakukannya. Tap lagi kalau salah." : "Nyawa tiap pemain"}</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {players.map((p) => {
                const lives = livesOf(p);
                const on = marked.includes(p);
                const out = lives <= 0 && !on;
                return (
                  <button
                    key={p}
                    disabled={!c || out}
                    onClick={() => setMarked((m) => (on ? m.filter((x) => x !== p) : [...m, p]))}
                    aria-pressed={on}
                    className={`rounded-lg border p-3 text-left transition-colors disabled:cursor-default ${
                      on ? "border-maroon bg-maroon/10" : out ? "border-line opacity-50" : "border-line bg-surface hover:border-ink"
                    }`}
                  >
                    <span className="block truncate font-medium">{p}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-0.5 text-muted" aria-label={`${Math.max(lives, 0)} nyawa`}>
                      {out ? (
                        <span className="text-xs">keluar</span>
                      ) : (
                        Array.from({ length: maxLives }, (_, i) => <Hand key={i} size={13} className={i < lives ? "text-ink" : "opacity-25"} />)
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <details className="rounded-xl border border-line bg-surface p-4">
          <summary className="cursor-pointer text-sm font-medium">Pemain dan nyawa</summary>
          <div className="mt-3 space-y-3">
            <label className="block text-sm">
              <span className="text-muted">Nama pemain, pisahkan dengan koma atau baris baru</span>
              <textarea
                value={playersText}
                onChange={(e) => setPlayersText(e.target.value)}
                rows={3}
                placeholder="Andi, Budi, Citra"
                className="mt-1 w-full rounded-md border border-line bg-bg p-2.5 focus:border-ink focus:outline-none"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted">Nyawa:</span>
              {LIVES.map((n) => (
                <button key={n} onClick={() => setMaxLives(n)} className={pill(maxLives === n)}>
                  {n}
                </button>
              ))}
              <button onClick={resetLives} className="btn-tool ml-auto">
                <RotateCcw size={15} /> Isi ulang nyawa
              </button>
            </div>
          </div>
        </details>
      </div>
    </ToolLayout>
  );
}
