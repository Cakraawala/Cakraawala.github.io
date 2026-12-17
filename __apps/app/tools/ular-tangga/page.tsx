"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Dice1, Dice2, Dice3, Dice4, Dice5, Dice6, Play, Plus, RotateCcw, Shuffle, Trophy, User, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { DEFAULT_LAYOUT, centre, moveToken, randomLayout, type Layout } from "@/lib/ulartangga";
import { beep } from "@/lib/sound";

const DICE = [Dice1, Dice2, Dice3, Dice4, Dice5, Dice6];
const TOKEN = ["bg-red-500", "bg-blue-500", "bg-green-500", "bg-yellow-500"];
const TOKEN_RING = ["ring-red-500", "ring-blue-500", "ring-green-500", "ring-yellow-500"];

interface Setup {
  players: { name: string; cpu: boolean }[];
  exact: boolean;
  sixAgain: boolean;
}

const DEFAULT_SETUP: Setup = {
  players: [
    { name: "Pemain 1", cpu: false },
    { name: "Pemain 2", cpu: false },
  ],
  exact: true,
  sixAgain: false,
};

export default function UlarTanggaPage() {
  const [setup, setSetup] = useLocalStorage<Setup>("ut-setup", DEFAULT_SETUP);
  const [layout, setLayout] = useLocalStorage<Layout>("ut-layout", DEFAULT_LAYOUT);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState<number[]>([]);
  const [turn, setTurn] = useState(0);
  const [die, setDie] = useState(1);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState("");
  const [winner, setWinner] = useState<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));

  const players = setup.players;

  const start = () => {
    timers.current.forEach(clearTimeout);
    setPos(players.map(() => 0));
    setTurn(0);
    setWinner(null);
    setLog("");
    setBusy(false);
    setPlaying(true);
  };

  const roll = () => {
    if (busy || winner !== null) return;
    setBusy(true);
    const value = 1 + Math.floor(Math.random() * 6);
    // tumble the die a few times before it settles
    for (let k = 0; k < 6; k++) later(() => setDie(1 + Math.floor(Math.random() * 6)), k * 70);
    later(() => {
      setDie(value);
      walk(turn, value);
    }, 450);
  };

  const walk = (p: number, value: number) => {
    const from = pos[p] || 0;
    const out = moveToken(from, value, layout, setup.exact);
    out.path.forEach((sq, k) =>
      later(() => {
        setPos((cur) => cur.map((v, i) => (i === p ? sq : v)));
        beep(500 + (k % 6) * 40, 40, "triangle", 0.06);
      }, k * 160),
    );
    const afterWalk = out.path.length * 160 + 120;
    const name = players[p].name || `Pemain ${p + 1}`;
    if (out.jump) {
      later(() => {
        setPos((cur) => cur.map((v, i) => (i === p ? out.final : v)));
        beep(out.jump!.kind === "tangga" ? 880 : 220, 220, out.jump!.kind === "tangga" ? "sine" : "sawtooth", 0.08);
      }, afterWalk + 250);
    }
    const done = afterWalk + (out.jump ? 600 : 0);
    later(() => {
      const bits = [`${name} dapat ${value}`];
      if (!out.path.length) bits.push("dan belum bisa jalan");
      if (out.jump?.kind === "tangga") bits.push(`naik tangga ke ${out.final}`);
      if (out.jump?.kind === "ular") bits.push(`digigit ular, turun ke ${out.final}`);
      if (out.final === 100) {
        setWinner(p);
        setLog(`${name} sampai di 100.`);
        setBusy(false);
        beep(988, 300, "sine", 0.12);
        return;
      }
      const again = setup.sixAgain && value === 6;
      setLog(bits.join(", ") + (again ? ". Dapat 6, kocok lagi." : "."));
      if (!again) setTurn((p + 1) % players.length);
      setBusy(false);
    }, done);
  };

  // computer players roll by themselves
  useEffect(() => {
    if (!playing || busy || winner !== null || !players[turn]?.cpu) return;
    const id = setTimeout(roll, 700);
    return () => clearTimeout(id);
  }, [playing, busy, winner, turn]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!playing) {
    const upd = (i: number, patch: Partial<Setup["players"][number]>) => setSetup({ ...setup, players: players.map((p, k) => (k === i ? { ...p, ...patch } : p)) });
    return (
      <ToolLayout title="Ular Tangga">
        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-4 rounded-xl border border-line bg-surface p-5">
            <p className="font-medium">Pemain</p>
            {players.map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className={`h-5 w-5 shrink-0 rounded-full ${TOKEN[i]}`} />
                <input
                  value={p.name}
                  onChange={(e) => upd(i, { name: e.target.value.slice(0, 20) })}
                  aria-label={`Nama pemain ${i + 1}`}
                  className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-2"
                />
                <button type="button" onClick={() => upd(i, { cpu: !p.cpu })} className={p.cpu ? "btn-tool-solid px-3" : "btn-tool px-3"} aria-pressed={p.cpu} title="Dimainkan komputer">
                  {p.cpu ? <Bot size={15} /> : <User size={15} />}
                </button>
                {players.length > 1 && (
                  <button type="button" onClick={() => setSetup({ ...setup, players: players.filter((_, k) => k !== i) })} className="btn-tool px-3" aria-label="Hapus pemain">
                    <X size={15} />
                  </button>
                )}
              </div>
            ))}
            {players.length < 4 && (
              <button
                type="button"
                onClick={() => setSetup({ ...setup, players: [...players, { name: `Pemain ${players.length + 1}`, cpu: false }] })}
                className="btn-tool w-full"
              >
                <Plus size={15} /> Tambah pemain
              </button>
            )}
            <p className="text-xs text-muted">Tombol orang/robot: pemain itu dimainkan komputer, jadi bisa main sendiri melawan komputer.</p>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={setup.exact} onChange={(e) => setSetup({ ...setup, exact: e.target.checked })} />
              Harus pas di 100 (kelebihan mundur)
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={setup.sixAgain} onChange={(e) => setSetup({ ...setup, sixAgain: e.target.checked })} />
              Dapat 6 boleh kocok lagi
            </label>
            <button type="button" onClick={start} disabled={players.length < 1} className="btn-tool-solid w-full py-3.5">
              <Play size={16} /> Mulai
            </button>
          </div>
          <div className="min-w-0 space-y-3">
            <BoardView layout={layout} pos={[]} />
            <div className="flex gap-2">
              <button type="button" onClick={() => setLayout(randomLayout())} className="btn-tool flex-1">
                <Shuffle size={15} /> Acak papan
              </button>
              <button type="button" onClick={() => setLayout(DEFAULT_LAYOUT)} className="btn-tool flex-1">
                Papan bawaan
              </button>
            </div>
          </div>
        </div>
      </ToolLayout>
    );
  }

  const Die = DICE[die - 1];
  const cur = players[turn];
  return (
    <ToolLayout title="Ular Tangga">
      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="min-w-0">
          <BoardView layout={layout} pos={pos} />
        </div>
        <div className="space-y-3">
          {winner === null ? (
            <div className="space-y-3 rounded-xl border-2 border-ink bg-surface p-4 text-center">
              <p className="inline-flex items-center gap-2 font-medium">
                <span className={`h-4 w-4 rounded-full ${TOKEN[turn]}`} /> Giliran {cur.name || `Pemain ${turn + 1}`}
              </p>
              <button type="button" onClick={roll} disabled={busy || cur.cpu} className="mx-auto flex flex-col items-center gap-1 disabled:opacity-60" aria-label="Kocok dadu">
                <Die size={72} strokeWidth={1.5} className={busy ? "animate-pulse" : ""} />
                <span className="btn-tool-solid">{cur.cpu ? "Komputer mengocok..." : busy ? "..." : "Kocok dadu"}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border-2 border-ink bg-surface p-5 text-center">
              <Trophy className="mx-auto text-term" />
              <p className="text-lg font-semibold">{players[winner].name || `Pemain ${winner + 1}`} menang.</p>
              <button type="button" onClick={start} className="btn-tool-solid w-full">
                <RotateCcw size={15} /> Main lagi
              </button>
            </div>
          )}
          <p className="min-h-10 text-sm text-muted" role="status">
            {log}
          </p>
          <ul className="space-y-1.5 rounded-xl border border-line bg-surface p-3 text-sm">
            {players.map((p, i) => (
              <li key={i} className={`flex items-center gap-2 ${i === turn && winner === null ? "font-semibold" : ""}`}>
                <span className={`h-3.5 w-3.5 rounded-full ${TOKEN[i]}`} />
                <span className="flex-1 truncate">{p.name || `Pemain ${i + 1}`}</span>
                {p.cpu && <Bot size={14} className="text-muted" />}
                <span className="tabular-nums">{pos[i] || "start"}</span>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setPlaying(false)} className="btn-tool w-full">
            Atur ulang pemain
          </button>
        </div>
      </div>
    </ToolLayout>
  );
}

function BoardView({ layout, pos }: { layout: Layout; pos: number[] }) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[34rem] overflow-hidden rounded-lg border-2 border-ink">
      <div className="grid h-full w-full grid-cols-10 grid-rows-10">
        {Array.from({ length: 100 }, (_, k) => {
          // k is the visual index, top-left first
          const vr = Math.floor(k / 10);
          const vc = k % 10;
          const r = 9 - vr;
          const n = r * 10 + (r % 2 === 0 ? vc : 9 - vc) + 1;
          return (
            <div key={k} className={`relative border-b border-r border-line/60 ${(vr + vc) % 2 ? "bg-ink/[0.06]" : "bg-surface"}`}>
              <span className={`absolute left-0.5 top-0 text-[0.5rem] tabular-nums sm:text-[0.65rem] ${n === 100 ? "font-bold text-term" : "text-muted"}`}>{n}</span>
            </div>
          );
        })}
      </div>
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        {layout.ladders.map((j) => (
          <Ladder key={`l${j.from}`} from={j.from} to={j.to} />
        ))}
        {layout.snakes.map((j) => (
          <Snake key={`s${j.from}`} from={j.from} to={j.to} />
        ))}
      </svg>
      {pos.map((n, i) => {
        if (!n) return null;
        const c = centre(n);
        const off = [
          [-2, -2],
          [2, -2],
          [-2, 2],
          [2, 2],
        ][i];
        return (
          <span
            key={i}
            className={`absolute h-[5%] w-[5%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg shadow transition-all duration-150 ${TOKEN[i]} ring-1 ${TOKEN_RING[i]}`}
            style={{ left: `${c.x + off[0]}%`, top: `${c.y + off[1]}%` }}
            aria-label={`Pemain ${i + 1} di kotak ${n}`}
          />
        );
      })}
    </div>
  );
}

function Ladder({ from, to }: { from: number; to: number }) {
  const a = centre(from);
  const b = centre(to);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const nx = (-dy / len) * 1.6;
  const ny = (dx / len) * 1.6;
  const rungs = Math.max(2, Math.floor(len / 4));
  return (
    <g className="text-term" stroke="currentColor" strokeWidth={0.7} strokeLinecap="round" opacity={0.9}>
      <line x1={a.x + nx} y1={a.y + ny} x2={b.x + nx} y2={b.y + ny} />
      <line x1={a.x - nx} y1={a.y - ny} x2={b.x - nx} y2={b.y - ny} />
      {Array.from({ length: rungs }, (_, k) => {
        const t = (k + 0.5) / rungs;
        const x = a.x + dx * t;
        const y = a.y + dy * t;
        return <line key={k} x1={x + nx} y1={y + ny} x2={x - nx} y2={y - ny} strokeWidth={0.5} />;
      })}
    </g>
  );
}

function Snake({ from, to }: { from: number; to: number }) {
  const h = centre(from);
  const t = centre(to);
  const dx = t.x - h.x;
  const dy = t.y - h.y;
  // two control points pushed sideways in opposite directions for an S-curve
  const len = Math.hypot(dx, dy);
  const nx = (-dy / len) * 6;
  const ny = (dx / len) * 6;
  const c1 = { x: h.x + dx / 3 + nx, y: h.y + dy / 3 + ny };
  const c2 = { x: h.x + (2 * dx) / 3 - nx, y: h.y + (2 * dy) / 3 - ny };
  const d = `M ${h.x} ${h.y} C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${t.x} ${t.y}`;
  return (
    <g className="text-maroon" opacity={0.85}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
      <path d={d} fill="none" className="text-bg" stroke="currentColor" strokeWidth={0.4} strokeDasharray="1 2" strokeLinecap="round" />
      <circle cx={h.x} cy={h.y} r={1.8} fill="currentColor" />
      <circle cx={h.x - 0.6} cy={h.y - 0.5} r={0.35} className="text-bg" fill="currentColor" />
      <circle cx={h.x + 0.6} cy={h.y - 0.5} r={0.35} className="text-bg" fill="currentColor" />
    </g>
  );
}
