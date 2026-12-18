"use client";
import { useCallback, useState } from "react";
import { Brush, Clock, RotateCcw, Shuffle, Users } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { pill } from "@/components/CalcParts";
import DrawCanvas, { DrawTools, type Stroke } from "@/components/DrawCanvas";
import { CountdownBar, NameGrid, PassScreen, PlayersField, Scoreboard, useCountdown, usePlayers } from "@/components/Party";
import { CHARADE_WORDS } from "@/data/games/tebak-gaya";
import { DRAW_CATEGORIES } from "@/data/games/party-gambar";
import { useDeck } from "@/lib/useDeck";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { addPoints } from "@/lib/party";

type Phase = "setup" | "pass" | "kata" | "gambar" | "tebak" | "hasil";

export default function TebakGambarPage() {
  const { text, setText, players } = usePlayers(15);
  const [cats, setCats] = useLocalStorage<string[]>("tgb-cats", ["Hewan", "Benda", "Makanan"]);
  const [secs, setSecs] = useLocalStorage("tgb-secs", 60);
  const [phase, setPhase] = useState<Phase>("setup");
  const [turn, setTurn] = useState(0);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [color, setColor] = useState(0);
  const [size, setSize] = useState(1);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [last, setLast] = useState<{ word: string; by: string | null } | null>(null);
  const deck = useDeck(
    CHARADE_WORDS,
    useCallback((w) => cats.includes(w.category), [cats]),
  );
  const drawer = players[turn % Math.max(1, players.length)];
  const timer = useCountdown(() => setPhase("tebak"));

  const toggle = (c: string) => setCats((p) => (p.includes(c) ? (p.length > 1 ? p.filter((x) => x !== c) : p) : [...p, c]));
  const nextTurn = (t: number) => {
    setTurn(t);
    setStrokes([]);
    deck.draw();
    setPhase("pass");
  };
  const start = () => {
    setScores(Object.fromEntries(players.map((p) => [p, 0])));
    nextTurn(0);
  };
  const result = (by: string | null) => {
    timer.stop();
    if (by) setScores((s) => addPoints(s, { [drawer]: 1, [by]: 1 }));
    setLast({ word: deck.current?.word ?? "", by });
    setPhase("hasil");
  };

  return (
    <ToolLayout title="Tebak Gambar">
      <div className="mx-auto max-w-2xl space-y-5">
        {phase === "setup" && (
          <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
            <PlayersField text={text} setText={setText} count={players.length} min={3} max={15} />
            <div className="space-y-2">
              <p className="text-sm font-medium">Kategori</p>
              <div className="flex flex-wrap gap-2">
                {DRAW_CATEGORIES.map((c) => (
                  <button key={c} onClick={() => toggle(c)} aria-pressed={cats.includes(c)} className={pill(cats.includes(c))}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Waktu menggambar</p>
              <div className="flex flex-wrap gap-2">
                {[45, 60, 90].map((n) => (
                  <button key={n} onClick={() => setSecs(n)} className={pill(secs === n)}>
                    {n} detik
                  </button>
                ))}
              </div>
            </div>
            <p className="rounded-lg border border-line bg-bg p-3 text-sm text-muted">
              Gantian jadi pelukis. Pelukis melihat kata, lalu menggambar tanpa huruf dan angka. Yang lain menebak dengan lantang. Begitu benar, tekan nama penebaknya: pelukis dan penebak sama-sama dapat 1 poin.
            </p>
            <button onClick={start} disabled={players.length < 3} className="btn-tool-solid w-full py-3.5">
              <Users size={16} /> {players.length < 3 ? "Isi minimal 3 nama" : "Mulai"}
            </button>
          </div>
        )}

        {phase === "pass" && drawer && <PassScreen to={drawer} note="Kamu pelukis ronde ini. Jangan tunjukkan layar dulu." onReady={() => setPhase("kata")} />}

        {phase === "kata" && deck.current && (
          <div className="space-y-4 rounded-xl border-2 border-ink bg-surface p-6 text-center">
            <p className="text-sm text-muted">{deck.current.category}</p>
            <p className="text-3xl font-semibold">{deck.current.word}</p>
            <div className="flex gap-2">
              <button onClick={() => deck.draw()} className="btn-tool flex-1">
                <Shuffle size={15} /> Ganti kata
              </button>
              <button
                onClick={() => {
                  setPhase("gambar");
                  timer.start(secs);
                }}
                className="btn-tool-solid flex-1"
              >
                <Brush size={15} /> Mulai gambar
              </button>
            </div>
          </div>
        )}

        {(phase === "gambar" || phase === "tebak") && (
          <div className="space-y-3">
            {phase === "gambar" && timer.left !== null ? <CountdownBar left={timer.left} total={secs} /> : <p className="text-center font-semibold text-maroon">Waktu habis. Masih ada yang menebak?</p>}
            <DrawCanvas strokes={strokes} onStroke={(s) => setStrokes((x) => [...x, s])} color={color} size={size} disabled={phase !== "gambar"} />
            {phase === "gambar" && <DrawTools color={color} setColor={setColor} size={size} setSize={setSize} onUndo={() => setStrokes((x) => x.slice(0, -1))} onClear={() => setStrokes([])} />}
            <p className="pt-2 text-center text-sm font-medium">Siapa yang menebak benar?</p>
            <NameGrid names={players.filter((p) => p !== drawer)} onPick={result} />
            <button onClick={() => result(null)} className="btn-tool w-full">
              <Clock size={15} /> Tidak ada yang benar
            </button>
          </div>
        )}

        {phase === "hasil" && last && (
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-ink bg-surface p-6 text-center">
              <p className="text-sm text-muted">Kata</p>
              <p className="text-2xl font-semibold">{last.word}</p>
              <p className="mt-2">{last.by ? `${last.by} benar. ${drawer} dan ${last.by} dapat 1 poin.` : "Tidak ada yang menebak."}</p>
            </div>
            <DrawCanvas strokes={strokes} disabled />
            <button onClick={() => nextTurn(turn + 1)} className="btn-tool-solid w-full py-3.5">
              Pelukis berikutnya: {players[(turn + 1) % players.length]}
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
