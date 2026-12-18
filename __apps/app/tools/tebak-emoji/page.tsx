"use client";
import { useCallback, useMemo, useState } from "react";
import { Eye, Lightbulb, RotateCcw, Users, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { pill } from "@/components/CalcParts";
import { CountdownBar, NameGrid, PlayersField, Scoreboard, useCountdown, usePlayers } from "@/components/Party";
import { EMOJI_CATEGORIES, EMOJI_PUZZLES, type EmojiCategory } from "@/data/games/tebak-emoji";
import { useDeck } from "@/lib/useDeck";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { addPoints, answerHint, ranked } from "@/lib/party";

const CARDS = EMOJI_PUZZLES.map((p, id) => ({ ...p, id }));
const ALL_CATS = EMOJI_CATEGORIES.map((c) => c.id);
type Phase = "setup" | "jalan" | "jawab" | "selesai";

export default function TebakEmojiPage() {
  const { text, setText, players } = usePlayers(15);
  const [cats, setCats] = useLocalStorage<EmojiCategory[]>("te-cats", ALL_CATS);
  const [rounds, setRounds] = useLocalStorage("te-rounds", 10);
  const [secs, setSecs] = useLocalStorage("te-secs", 30);
  const [phase, setPhase] = useState<Phase>("setup");
  const [round, setRound] = useState(0);
  const [hint, setHint] = useState(false);
  const [scores, setScores] = useState<Record<string, number>>({});
  const filter = useCallback((c: { c: EmojiCategory }) => cats.includes(c.c), [cats]);
  const deck = useDeck(CARDS, filter);
  const timer = useCountdown(() => setPhase("jawab"));
  const catLabel = useMemo(() => Object.fromEntries(EMOJI_CATEGORIES.map((c) => [c.id, c.label])), []);

  const toggleCat = (id: EmojiCategory) => {
    const next = cats.includes(id) ? cats.filter((c) => c !== id) : [...cats, id];
    if (next.length) setCats(next);
  };

  const next = (r: number) => {
    setRound(r);
    setHint(false);
    deck.draw();
    setPhase("jalan");
    timer.start(secs);
  };
  const start = () => {
    setScores(Object.fromEntries(players.map((p) => [p, 0])));
    next(0);
  };
  const reveal = () => {
    timer.stop();
    setPhase("jawab");
  };
  const award = (who: string | null) => {
    if (who) setScores((s) => addPoints(s, { [who]: 1 }));
    if (round + 1 >= rounds) setPhase("selesai");
    else next(round + 1);
  };

  const card = deck.current;

  return (
    <ToolLayout title="Tebak Emoji">
      <div className="mx-auto max-w-2xl space-y-5">
        {phase === "setup" && (
          <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
            <PlayersField text={text} setText={setText} count={players.length} min={2} max={15} />
            <div className="space-y-2">
              <p className="text-sm font-medium">Kategori</p>
              <div className="flex flex-wrap gap-2">
                {EMOJI_CATEGORIES.map((c) => (
                  <button key={c.id} onClick={() => toggleCat(c.id)} aria-pressed={cats.includes(c.id)} className={pill(cats.includes(c.id))}>
                    {c.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted">{deck.poolSize} soal</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="text-sm font-medium">Jumlah soal</p>
                <div className="flex flex-wrap gap-2">
                  {[10, 15, 20].map((n) => (
                    <button key={n} onClick={() => setRounds(n)} className={pill(rounds === n)}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium">Waktu per soal</p>
                <div className="flex flex-wrap gap-2">
                  {[20, 30, 45].map((n) => (
                    <button key={n} onClick={() => setSecs(n)} className={pill(secs === n)}>
                      {n} detik
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <p className="rounded-lg border border-line bg-bg p-3 text-sm text-muted">
              Taruh HP di tengah. Deretan emoji muncul, semua rebutan menebak judul, peribahasa, makanan, atau benda yang dimaksud. Yang pertama menjawab benar dapat 1 poin. Buka petunjuk kalau semua buntu.
            </p>
            <button onClick={start} disabled={players.length < 2} className="btn-tool-solid w-full py-3.5">
              <Users size={16} /> {players.length < 2 ? "Isi minimal 2 nama" : "Mulai"}
            </button>
          </div>
        )}

        {(phase === "jalan" || phase === "jawab") && card && (
          <>
            <div className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-xl border-2 border-ink bg-surface p-6 text-center">
              <span className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">
                Soal {round + 1} dari {rounds} · {catLabel[card.c]}
              </span>
              <p className="text-6xl leading-tight tracking-widest sm:text-7xl" aria-label="Soal emoji">
                {card.e}
              </p>
              {phase === "jalan" && hint && <p className="font-mono text-lg text-muted">{answerHint(card.a)}</p>}
              {phase === "jawab" && <p className="text-2xl font-semibold">{card.a}</p>}
            </div>

            {phase === "jalan" && (
              <>
                {timer.left !== null && <CountdownBar left={timer.left} total={secs} />}
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setHint(true)} disabled={hint} className="btn-tool py-3.5">
                    <Lightbulb size={16} /> Petunjuk
                  </button>
                  <button onClick={reveal} className="btn-tool-solid py-3.5">
                    <Eye size={16} /> Buka jawaban
                  </button>
                </div>
              </>
            )}

            {phase === "jawab" && (
              <div className="space-y-3">
                <p className="text-center text-sm text-muted">Siapa yang pertama menjawab benar?</p>
                <NameGrid names={players} onPick={award} />
                <button onClick={() => award(null)} className="btn-tool w-full">
                  <X size={16} /> Tidak ada yang benar
                </button>
              </div>
            )}
          </>
        )}

        {phase === "selesai" && (
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-ink bg-surface p-6 text-center">
              <p className="text-sm text-muted">Juara</p>
              <p className="text-2xl font-semibold">
                {(() => {
                  const r = ranked(scores);
                  const top = r[0]?.[1] ?? 0;
                  return top === 0 ? "Belum ada yang dapat poin" : r.filter(([, n]) => n === top).map(([p]) => p).join(" dan ");
                })()}
              </p>
            </div>
            <button onClick={start} className="btn-tool-solid w-full py-3.5">
              Main lagi
            </button>
          </div>
        )}

        {phase !== "setup" && <Scoreboard scores={scores} />}
        {phase !== "setup" && (
          <button
            onClick={() => {
              timer.stop();
              setPhase("setup");
            }}
            className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
          >
            <RotateCcw size={14} /> Ubah pemain atau aturan
          </button>
        )}
      </div>
    </ToolLayout>
  );
}
