"use client";
import { useState } from "react";
import { Dice1, Dice2, Dice3, Dice4, Dice5, Dice6, Eye, EyeOff, Minus, Plus, RotateCcw, Trophy, Users } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { PassScreen, PlayersField, usePlayers } from "@/components/Party";
import { MAX_FACE, MIN_FACE, START_DICE, aliveCount, minRaise, nextAlive, resolveChallenge, rollDice, validRaise, type Bid } from "@/lib/dadu";

type Phase = "setup" | "pass" | "lihat" | "main" | "intipPass" | "intip" | "hasil" | "selesai";
const FACES = [Dice1, Dice2, Dice3, Dice4, Dice5, Dice6];

function Die({ v, size = 40, hit = false }: { v: number; size?: number; hit?: boolean }) {
  const Icon = FACES[v - 1];
  return <Icon size={size} strokeWidth={1.6} className={hit ? "text-term" : "text-ink"} aria-label={`dadu ${v}`} />;
}

export default function DaduBohongPage() {
  const { text, setText, players } = usePlayers(6);
  const [phase, setPhase] = useState<Phase>("setup");
  const [dice, setDice] = useState<number[]>([]);
  const [hands, setHands] = useState<number[][]>([]);
  const [viewer, setViewer] = useState(0);
  const [starter, setStarter] = useState(0);
  const [turn, setTurn] = useState(0);
  const [bid, setBid] = useState<Bid | null>(null);
  const [bidder, setBidder] = useState(0);
  const [draft, setDraft] = useState<Bid>({ qty: 1, face: MIN_FACE });
  const [result, setResult] = useState<{ count: number; loser: number; challenger: number } | null>(null);
  const [log, setLog] = useState<string[]>([]);

  const total = dice.reduce((a, b) => a + b, 0);
  const n = players.length;

  // urutan pemain yang masih punya dadu, mulai dari starter, untuk giliran melihat dadu
  const viewOrder = (d: number[], from: number) => {
    const out: number[] = [];
    let i = d[from] > 0 ? from : nextAlive(d, from);
    while (!out.includes(i)) {
      out.push(i);
      i = nextAlive(d, i);
    }
    return out;
  };

  const newRound = (d: number[], first: number) => {
    setHands(d.map((k) => rollDice(k)));
    const order = viewOrder(d, first);
    setStarter(order[0]);
    setTurn(order[0]);
    setViewer(0);
    setBid(null);
    setDraft({ qty: 1, face: MIN_FACE });
    setLog([]);
    setResult(null);
    setPhase("pass");
  };

  const start = () => {
    const d = players.map(() => START_DICE);
    setDice(d);
    newRound(d, Math.floor(Math.random() * players.length));
  };

  const order = dice.length ? viewOrder(dice, starter) : [];

  const doneViewing = () => {
    if (viewer + 1 < order.length) {
      setViewer(viewer + 1);
      setPhase("pass");
    } else setPhase("main");
  };

  const placeBid = () => {
    if (!validRaise(bid, draft, total)) return;
    setBid(draft);
    setBidder(turn);
    setLog((l) => [...l, `${players[turn]}: ${draft.qty} x angka ${draft.face}`]);
    const next = nextAlive(dice, turn);
    setTurn(next);
    setDraft(minRaise(draft, total) ?? draft);
  };

  const challenge = () => {
    if (!bid) return;
    const r = resolveChallenge(hands, bid, bidder, turn);
    setResult({ ...r, challenger: turn });
    setDice((d) => d.map((k, i) => (i === r.loser ? k - 1 : k)));
    setPhase("hasil");
  };

  const afterResult = () => {
    if (!result) return;
    if (aliveCount(dice) <= 1) return setPhase("selesai");
    // yang kalah mulai ronde berikutnya; kalau dadunya habis, orang sesudahnya
    newRound(dice, dice[result.loser] > 0 ? result.loser : nextAlive(dice, result.loser));
  };

  const setQty = (q: number) => setDraft((d) => ({ ...d, qty: Math.min(total, Math.max(1, q)) }));
  const canBid = validRaise(bid, draft, total);

  return (
    <ToolLayout title="Dadu Bohong">
      <div className="mx-auto max-w-xl space-y-5">
        {phase === "setup" && (
          <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
            <PlayersField text={text} setText={setText} count={n} min={2} max={6} />
            <div className="space-y-2 rounded-lg border border-line bg-bg p-3 text-sm text-muted">
              <p>Tiap pemain punya 5 dadu yang dilempar diam-diam. Gantian menawar, misalnya &quot;ada 4 dadu angka 5 di meja&quot;. Angka 1 jadi joker dan ikut dihitung untuk angka apa pun.</p>
              <p>Penawar berikutnya harus menaikkan jumlah, atau jumlah sama dengan angka lebih tinggi. Kalau tidak percaya, tekan Bohong. Semua dadu dibuka: yang salah kehilangan satu dadu. Yang terakhir masih punya dadu menang.</p>
            </div>
            <button onClick={start} disabled={n < 2} className="btn-tool-solid w-full py-3.5">
              <Users size={16} /> {n < 2 ? "Isi minimal 2 nama" : "Mulai"}
            </button>
          </div>
        )}

        {phase === "pass" && order[viewer] !== undefined && (
          <PassScreen to={players[order[viewer]]} note={`Lihat dadumu (${dice[order[viewer]]} buah), jangan sampai yang lain lihat.`} onReady={() => setPhase("lihat")} />
        )}

        {(phase === "lihat" || phase === "intip") && (
          <div className="space-y-5 rounded-xl border-2 border-ink bg-surface p-6 text-center">
            <p className="text-sm text-muted">Dadu {players[phase === "lihat" ? order[viewer] : turn]}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {hands[phase === "lihat" ? order[viewer] : turn].map((v, i) => (
                <Die key={i} v={v} size={52} />
              ))}
            </div>
            <p className="text-xs text-muted">Ingat-ingat. Angka 1 ikut dihitung sebagai angka apa pun.</p>
            <button onClick={phase === "lihat" ? doneViewing : () => setPhase("main")} className="btn-tool-solid w-full py-3.5">
              <EyeOff size={16} /> Tutup, lalu {phase === "lihat" && viewer + 1 < order.length ? "oper HP" : "lanjut main"}
            </button>
          </div>
        )}

        {phase === "intipPass" && <PassScreen to={players[turn]} note="Intip dadumu lagi sebelum menawar." onReady={() => setPhase("intip")} />}

        {phase === "main" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-line bg-surface p-4 text-center">
              <p className="text-sm text-muted">Tawaran sekarang ({total} dadu di meja)</p>
              {bid ? (
                <p className="mt-1 flex items-center justify-center gap-2 text-2xl font-semibold">
                  {bid.qty} x <Die v={bid.face} size={34} />
                  <span className="text-sm font-normal text-muted">oleh {players[bidder]}</span>
                </p>
              ) : (
                <p className="mt-1 text-lg">Belum ada</p>
              )}
            </div>

            <div className="space-y-4 rounded-xl border-2 border-ink bg-surface p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-lg">
                  Giliran <b>{players[turn]}</b>
                </p>
                <button onClick={() => setPhase("intipPass")} className="btn-tool text-sm">
                  <Eye size={14} /> Intip daduku
                </button>
              </div>
              <div className="flex items-center justify-center gap-3">
                <button onClick={() => setQty(draft.qty - 1)} className="btn-tool px-3" aria-label="Kurangi jumlah">
                  <Minus size={16} />
                </button>
                <span className="w-14 text-center text-4xl font-bold tabular-nums">{draft.qty}</span>
                <button onClick={() => setQty(draft.qty + 1)} className="btn-tool px-3" aria-label="Tambah jumlah">
                  <Plus size={16} />
                </button>
                <span className="text-muted">dadu angka</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {Array.from({ length: MAX_FACE - MIN_FACE + 1 }, (_, k) => k + MIN_FACE).map((f) => (
                  <button
                    key={f}
                    onClick={() => setDraft((d) => ({ ...d, face: f }))}
                    aria-pressed={draft.face === f}
                    className={`flex justify-center rounded-lg border-2 py-2 ${draft.face === f ? "border-ink bg-bg" : "border-line hover:border-ink"}`}
                  >
                    <Die v={f} size={34} />
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={challenge} disabled={!bid} className="rounded-lg border-2 border-maroon py-3.5 font-semibold text-maroon disabled:opacity-40">
                  Bohong
                </button>
                <button onClick={placeBid} disabled={!canBid} className="btn-tool-solid py-3.5">
                  Tawar
                </button>
              </div>
              {!canBid && <p className="text-center text-xs text-muted">Naikkan jumlahnya, atau pilih angka lebih tinggi dengan jumlah yang sama.</p>}
            </div>

            <DiceCount players={players} dice={dice} turn={turn} />
            {log.length > 0 && (
              <ol className="space-y-1 rounded-xl border border-line bg-surface p-4 text-sm text-muted">
                {log.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ol>
            )}
          </div>
        )}

        {phase === "hasil" && bid && result && (
          <div className="space-y-4">
            <div className="space-y-2 rounded-xl border-2 border-ink bg-surface p-5 text-center">
              <p className="text-muted">
                {players[result.challenger]} menantang tawaran {players[bidder]}: {bid.qty} x angka {bid.face}
              </p>
              <p className="text-3xl font-bold">Ada {result.count}</p>
              <p className="text-lg">
                {result.count >= bid.qty ? "Tawarannya benar." : "Tawarannya bohong."} <b className="text-maroon">{players[result.loser]}</b> kehilangan satu dadu
                {dice[result.loser] === 0 ? " dan keluar." : "."}
              </p>
            </div>
            <div className="space-y-2">
              {players.map((p, i) =>
                hands[i]?.length ? (
                  <div key={i} className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2">
                    <span className="w-24 truncate text-sm font-medium">{p}</span>
                    {hands[i].map((v, k) => (
                      <Die key={k} v={v} size={30} hit={v === bid.face || v === 1} />
                    ))}
                  </div>
                ) : null,
              )}
            </div>
            <button onClick={afterResult} className="btn-tool-solid w-full py-3.5">
              {aliveCount(dice) <= 1 ? "Lihat pemenang" : "Ronde berikutnya"}
            </button>
          </div>
        )}

        {phase === "selesai" && (
          <div className="space-y-4 rounded-xl border-2 border-ink bg-surface p-6 text-center">
            <Trophy className="mx-auto text-amber-400" size={32} />
            <p className="text-2xl font-bold">{players[dice.findIndex((d) => d > 0)]} menang</p>
            <button onClick={start} className="btn-tool-solid w-full py-3.5">
              <RotateCcw size={16} /> Main lagi
            </button>
            <button onClick={() => setPhase("setup")} className="btn-tool w-full">
              Ganti pemain
            </button>
          </div>
        )}
      </div>
    </ToolLayout>
  );
}

function DiceCount({ players, dice, turn }: { players: readonly string[]; dice: readonly number[]; turn: number }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {players.map((p, i) => (
        <div key={i} className={`rounded-lg border px-3 py-2 text-sm ${i === turn ? "border-ink" : "border-line"} ${dice[i] === 0 ? "text-muted line-through" : ""}`}>
          <span className="block truncate font-medium">{p}</span>
          <span className="text-muted">{dice[i]} dadu</span>
        </div>
      ))}
    </div>
  );
}
