"use client";

import { useCallback, useMemo, useState } from "react";
import { ArrowRight, Crown, EyeOff, RotateCcw, Shuffle, Users } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { pill } from "@/components/CalcParts";
import { PROMPTS } from "@/data/games/siapa-paling";
import { useDeck } from "@/lib/useDeck";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { tally } from "@/lib/minigames";

type Prompt = (typeof PROMPTS)[number];
const CATEGORIES = Array.from(new Set(PROMPTS.map((p) => p.category)));
type Phase = "setup" | "card" | "vote" | "pass" | "result";
type Mode = "rahasia" | "tunjuk";

export default function SiapaPalingPage() {
  const [playersText, setPlayersText] = useLocalStorage("sp-players", "");
  const [cats, setCats] = useLocalStorage<string[]>("sp-cats", ["Santai", "Lucu", "Masa depan"]);
  const [mode, setMode] = useLocalStorage<Mode>("sp-mode", "rahasia");
  const [phase, setPhase] = useState<Phase>("setup");
  const [votes, setVotes] = useState<string[]>([]);
  const [titles, setTitles] = useState<Record<string, number>>({});

  const players = useMemo(() => Array.from(new Set(playersText.split(/[,\n]/).map((p) => p.trim()).filter(Boolean))).slice(0, 12), [playersText]);
  const filter = useCallback((p: Prompt) => cats.includes(p.category), [cats]);
  const deck = useDeck(PROMPTS, filter);
  const c = deck.current;
  const voter = players[votes.length];
  const result = useMemo(() => tally(players, votes), [players, votes]);

  const newCard = () => {
    deck.draw();
    setVotes([]);
    setPhase("card");
  };
  const award = (names: string[]) => setTitles((t) => ({ ...t, ...Object.fromEntries(names.map((n) => [n, (t[n] ?? 0) + 1])) }));
  const vote = (name: string) => {
    const v = [...votes, name];
    setVotes(v);
    if (v.length === players.length) {
      award(tally(players, v).winners);
      setPhase("result");
    } else setPhase("pass");
  };
  const toggleCat = (cat: string) => setCats((p) => (p.includes(cat) ? (p.length > 1 ? p.filter((x) => x !== cat) : p) : [...p, cat]));
  const board = Object.entries(titles).sort((a, b) => b[1] - a[1]);

  const question =
    c && (
      <div className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-xl border-2 border-ink bg-surface p-6 text-center">
        <span className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">{c.category}</span>
        <p className="text-muted">Siapa di antara kita yang...</p>
        <p className="text-2xl font-semibold leading-snug">{c.text}?</p>
      </div>
    );

  return (
    <ToolLayout title="Siapa Paling">
      <div className="mx-auto max-w-2xl space-y-5">
        {phase === "setup" && (
          <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
            <label className="block text-sm">
              <span className="font-medium">Nama pemain (3-12 orang)</span>
              <textarea
                value={playersText}
                onChange={(e) => setPlayersText(e.target.value)}
                rows={3}
                placeholder="Andi, Budi, Citra, Dewi"
                className="mt-1 w-full rounded-md border border-line bg-bg p-2.5 focus:border-ink focus:outline-none"
              />
              <span className="text-muted">{players.length} pemain</span>
            </label>
            <div className="space-y-2">
              <p className="text-sm font-medium">Kategori</p>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <button key={cat} onClick={() => toggleCat(cat)} aria-pressed={cats.includes(cat)} className={pill(cats.includes(cat))}>
                    {cat}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Cara vote</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    ["rahasia", "Rahasia di HP", "HP dioper, tiap orang pilih tanpa dilihat yang lain."],
                    ["tunjuk", "Tunjuk bareng", "Hitung sampai tiga, semua menunjuk orangnya."],
                  ] as const
                ).map(([k, label, sub]) => (
                  <button key={k} onClick={() => setMode(k)} className={`rounded-lg border p-3 text-left ${mode === k ? "border-ink bg-bg" : "border-line hover:border-ink"}`}>
                    <span className="block font-medium">{label}</span>
                    <span className="text-sm text-muted">{sub}</span>
                  </button>
                ))}
              </div>
            </div>
            <button onClick={newCard} disabled={players.length < 3} className="btn-tool-solid w-full py-3.5 disabled:opacity-50">
              <Users size={16} /> {players.length < 3 ? "Isi minimal 3 nama" : "Mulai"}
            </button>
          </div>
        )}

        {phase === "card" && (
          <>
            {question}
            {mode === "rahasia" ? (
              <button onClick={() => setPhase("vote")} className="btn-tool-solid w-full py-3.5">
                Mulai vote, {players[0]} duluan <ArrowRight size={16} />
              </button>
            ) : (
              <div className="space-y-2">
                <p className="text-center text-sm text-muted">Hitung satu, dua, tiga, lalu tunjuk bareng. Tap orang yang paling banyak ditunjuk.</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {players.map((p) => (
                    <button
                      key={p}
                      onClick={() => {
                        award([p]);
                        newCard();
                      }}
                      className="rounded-lg border border-line bg-surface p-3 font-medium hover:border-ink"
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <button onClick={newCard} className="btn-tool w-full">
                  <Shuffle size={15} /> Lewati, kartu lain
                </button>
              </div>
            )}
          </>
        )}

        {phase === "vote" && voter && (
          <>
            {question}
            <p className="text-center font-medium">
              Giliran <span className="text-maroon">{voter}</span>. Pilih satu orang.
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {players.map((p) => (
                <button key={p} onClick={() => vote(p)} className="rounded-lg border border-line bg-surface p-3 font-medium hover:border-ink">
                  {p}
                  {p === voter && <span className="block text-xs font-normal text-muted">diri sendiri</span>}
                </button>
              ))}
            </div>
          </>
        )}

        {phase === "pass" && voter && (
          <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-xl border-2 border-ink bg-surface p-8 text-center">
            <EyeOff size={28} className="text-muted" />
            <p className="text-lg">
              Pilihan tersimpan. Oper HP ke <b>{voter}</b>.
            </p>
            <p className="text-sm text-muted">
              {votes.length} dari {players.length} sudah vote
            </p>
            <button onClick={() => setPhase("vote")} className="btn-tool-solid px-6 py-3">
              Aku {voter}, lanjut <ArrowRight size={16} />
            </button>
          </div>
        )}

        {phase === "result" && (
          <>
            {question}
            <div className="space-y-3 rounded-xl border border-line bg-surface p-5">
              <p className="text-center text-lg font-semibold">
                {result.winners.length > 1 ? `Seri: ${result.winners.join(" dan ")}` : result.winners[0]}
              </p>
              <ul className="space-y-2">
                {result.counts.map((r) => (
                  <li key={r.name} className="flex items-center gap-3">
                    <span className="w-24 truncate text-sm sm:w-32">{r.name}</span>
                    <span className="h-3 flex-1 overflow-hidden rounded-full bg-line/60">
                      <span className="block h-full rounded-full bg-maroon" style={{ width: `${(r.votes / players.length) * 100}%` }} />
                    </span>
                    <span className="w-14 text-right text-sm tabular-nums text-muted">{r.votes} suara</span>
                  </li>
                ))}
              </ul>
            </div>
            <button onClick={newCard} className="btn-tool-solid w-full py-3.5">
              <Shuffle size={16} /> Pertanyaan berikutnya
            </button>
          </>
        )}

        {phase !== "setup" && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <span>
              Sisa {deck.remaining} dari {deck.poolSize} pertanyaan
            </span>
            <button onClick={() => setPhase("setup")} className="inline-flex items-center gap-1.5 hover:text-ink">
              <RotateCcw size={14} /> Ubah pemain atau kategori
            </button>
          </div>
        )}

        {board.length > 0 && (
          <div className="rounded-xl border border-line bg-surface p-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="inline-flex items-center gap-1.5 font-medium">
                <Crown size={16} /> Paling sering terpilih
              </p>
              <button onClick={() => setTitles({})} className="text-sm text-muted hover:text-ink">
                Reset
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
      </div>
    </ToolLayout>
  );
}
