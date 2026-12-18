"use client";
import { useCallback, useState } from "react";
import { Check, Hourglass, RotateCcw, Users, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { pill } from "@/components/CalcParts";
import { CountdownBar, PlayersField, PromptCard, Scoreboard, useCountdown, usePlayers } from "@/components/Party";
import { LIMA_DETIK } from "@/data/games/party-teks";
import { useDeck } from "@/lib/useDeck";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { addPoints, ranked } from "@/lib/party";

const PROMPTS = LIMA_DETIK.map((text, id) => ({ id, text }));
type Phase = "setup" | "giliran" | "jalan" | "nilai" | "selesai";

export default function LimaDetikPage() {
  const { text, setText, players } = usePlayers(15);
  const [perPlayer, setPerPlayer] = useLocalStorage("ld-rounds", 3);
  const [secs, setSecs] = useLocalStorage("ld-secs", 5);
  const [phase, setPhase] = useState<Phase>("setup");
  const [turn, setTurn] = useState(0);
  const [scores, setScores] = useState<Record<string, number>>({});
  const deck = useDeck(PROMPTS, useCallback(() => true, []));
  const timer = useCountdown(() => setPhase("nilai"));
  const total = players.length * perPlayer;
  const who = players[turn % Math.max(1, players.length)];

  const start = () => {
    setScores(Object.fromEntries(players.map((p) => [p, 0])));
    setTurn(0);
    setPhase("giliran");
  };
  const go = () => {
    deck.draw();
    setPhase("jalan");
    timer.start(secs);
  };
  const judge = (ok: boolean) => {
    timer.stop();
    if (ok) setScores((s) => addPoints(s, { [who]: 1 }));
    if (turn + 1 >= total) setPhase("selesai");
    else {
      setTurn(turn + 1);
      setPhase("giliran");
    }
  };

  return (
    <ToolLayout title="Tiga dalam Lima Detik">
      <div className="mx-auto max-w-2xl space-y-5">
        {phase === "setup" && (
          <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
            <PlayersField text={text} setText={setText} count={players.length} min={2} max={15} />
            <div className="space-y-2">
              <p className="text-sm font-medium">Giliran per orang</p>
              <div className="flex flex-wrap gap-2">
                {[2, 3, 5].map((n) => (
                  <button key={n} onClick={() => setPerPlayer(n)} className={pill(perPlayer === n)}>
                    {n}x
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Waktu</p>
              <div className="flex flex-wrap gap-2">
                {[5, 7, 10].map((n) => (
                  <button key={n} onClick={() => setSecs(n)} className={pill(secs === n)}>
                    {n} detik
                  </button>
                ))}
              </div>
            </div>
            <p className="rounded-lg border border-line bg-bg p-3 text-sm text-muted">
              Pemain yang dapat giliran memegang HP dan menekan Mulai. Soal muncul, sebutkan tiga jawaban sebelum waktu habis. Yang lain jadi juri: tiga jawaban masuk akal dapat 1 poin.
            </p>
            <button onClick={start} disabled={players.length < 2} className="btn-tool-solid w-full py-3.5">
              <Users size={16} /> {players.length < 2 ? "Isi minimal 2 nama" : "Mulai"}
            </button>
          </div>
        )}

        {phase === "giliran" && (
          <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-xl border-2 border-ink bg-surface p-8 text-center">
            <Hourglass size={28} className="text-muted" />
            <p className="text-lg">
              Giliran <b>{who}</b>
            </p>
            <p className="text-sm text-muted">
              Soal ke-{turn + 1} dari {total}
            </p>
            <button onClick={go} className="btn-tool-solid px-6 py-3">
              Mulai
            </button>
          </div>
        )}

        {(phase === "jalan" || phase === "nilai") && deck.current && (
          <>
            <PromptCard kicker={who}>
              <span className="block text-base font-normal text-muted">Sebutkan 3</span>
              {deck.current.text}
            </PromptCard>
            {phase === "jalan" && timer.left !== null && <CountdownBar left={timer.left} total={secs} />}
            {phase === "nilai" && <p className="text-center text-lg font-semibold text-maroon">Waktu habis</p>}
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => judge(false)} className="btn-tool py-3.5">
                <X size={16} /> Gagal
              </button>
              <button onClick={() => judge(true)} className="btn-tool-solid py-3.5">
                <Check size={16} /> Berhasil
              </button>
            </div>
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
                  return r.filter(([, n]) => n === top).map(([p]) => p).join(" dan ");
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
          <button onClick={() => (timer.stop(), setPhase("setup"))} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
            <RotateCcw size={14} /> Ubah pemain atau aturan
          </button>
        )}
      </div>
    </ToolLayout>
  );
}
