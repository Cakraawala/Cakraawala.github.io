"use client";

import { useEffect, useState } from "react";
import { Bot, RotateCcw, Undo2, Users } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ToolTabs from "@/components/ToolTabs";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { COLS, ROWS, bestMove, drop, emptyBoard, isFull, winner, type BerderetLevel, type Board } from "@/lib/berderet";
import { beep } from "@/lib/sound";

type Mode = "komputer" | "teman";
const DISC = ["", "bg-red-500", "bg-yellow-500"];
const LEVELS: { key: BerderetLevel; label: string }[] = [
  { key: "mudah", label: "Mudah" },
  { key: "sedang", label: "Sedang" },
  { key: "sulit", label: "Sulit" },
];

export default function EmpatBerderetPage() {
  const [mode, setMode] = useLocalStorage<Mode>("eb-mode", "komputer");
  const [level, setLevel] = useLocalStorage<BerderetLevel>("eb-level", "sedang");
  const [names, setNames] = useLocalStorage<[string, string]>("eb-names", ["Merah", "Kuning"]);
  const [score, setScore] = useLocalStorage<{ p1: number; p2: number; seri: number }>("eb-score", { p1: 0, p2: 0, seri: 0 });
  const [board, setBoard] = useState<Board>(emptyBoard);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [starter, setStarter] = useState<1 | 2>(1);
  const [last, setLast] = useState<number | null>(null);
  const [moves, setMoves] = useState<number[]>([]);
  const [hover, setHover] = useState<number | null>(null);
  const [thinking, setThinking] = useState(false);

  const win = winner(board);
  const draw = !win && isFull(board);
  const over = !!win || draw;
  const cpu = mode === "komputer";
  const label = (p: 1 | 2) => (cpu ? (p === 1 ? "Kamu" : "Komputer") : names[p - 1] || (p === 1 ? "Merah" : "Kuning"));

  const play = (col: number, b: Board = board, p: 1 | 2 = turn) => {
    const d = drop(b, col, p);
    if (!d) return;
    beep(p === 1 ? 520 : 400, 70, "triangle", 0.1);
    setBoard(d.board);
    setLast(d.index);
    setMoves((m) => [...m, d.index]);
    const w = winner(d.board);
    if (w || isFull(d.board)) {
      setScore((s) => (w ? (w.player === 1 ? { ...s, p1: s.p1 + 1 } : { ...s, p2: s.p2 + 1 }) : { ...s, seri: s.seri + 1 }));
      if (w) setTimeout(() => beep(780, 220, "sine", 0.12), 150);
      return;
    }
    setTurn(p === 1 ? 2 : 1);
  };

  // computer's turn
  useEffect(() => {
    if (!cpu || turn !== 2 || over) return;
    setThinking(true);
    const id = setTimeout(() => {
      play(bestMove(board, 2, level), board, 2);
      setThinking(false);
    }, 350);
    return () => clearTimeout(id);
  }, [turn, cpu, over, board, level]); // eslint-disable-line react-hooks/exhaustive-deps

  const newGame = (first: 1 | 2 = starter === 1 ? 2 : 1) => {
    setBoard(emptyBoard());
    setLast(null);
    setMoves([]);
    setStarter(first);
    setTurn(first);
    setThinking(false);
  };

  const undo = () => {
    if (over || thinking || !moves.length) return;
    // against the computer, take back the computer's reply and your own move
    const n = cpu ? (turn === 1 ? 2 : 1) : 1;
    const take = moves.slice(-n);
    if (cpu && take.length < 2 && turn === 1) return;
    const b = [...board] as Board;
    take.forEach((i) => (b[i] = 0));
    setBoard(b);
    const rest = moves.slice(0, -n);
    setMoves(rest);
    setLast(rest[rest.length - 1] ?? null);
    setTurn(cpu ? 1 : turn === 1 ? 2 : 1);
  };

  const canClick = !over && !(cpu && turn === 2);
  const status = win ? `${label(win.player)} menang.` : draw ? "Seri, papan penuh." : thinking ? "Komputer berpikir..." : `Giliran ${label(turn)}`;

  return (
    <ToolLayout title="Empat Berderet">
      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="min-w-0 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-2 font-medium" role="status">
              {!over && <span className={`inline-block h-4 w-4 rounded-full ${DISC[turn]}`} />}
              {status}
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={undo} disabled={over || thinking || !moves.length} className="btn-tool" aria-label="Batalkan langkah">
                <Undo2 size={15} />
              </button>
              <button type="button" onClick={() => newGame()} className="btn-tool">
                <RotateCcw size={15} /> Baru
              </button>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[30rem] rounded-2xl border-2 border-ink bg-ink/10 p-2 sm:p-3" onMouseLeave={() => setHover(null)}>
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {Array.from({ length: COLS }, (_, c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Kolom ${c + 1}`}
                  disabled={!canClick || !!board[c]}
                  onClick={() => play(c)}
                  onMouseEnter={() => setHover(c)}
                  className={`flex flex-col gap-1.5 rounded-lg sm:gap-2 ${canClick && hover === c ? "bg-ink/10" : ""}`}
                >
                  {Array.from({ length: ROWS }, (_, r) => {
                    const i = r * COLS + c;
                    const v = board[i];
                    const winCell = win?.cells.includes(i);
                    return (
                      <span key={r} className="relative block aspect-square w-full rounded-full bg-bg">
                        {v ? (
                          <span
                            className={`absolute inset-0 rounded-full ${DISC[v]} ${i === last ? "disc-drop" : ""} ${winCell ? "ring-4 ring-inset ring-ink" : ""}`}
                            style={i === last ? ({ "--from": `-${(r + 1) * 115}%` } as React.CSSProperties) : undefined}
                          />
                        ) : null}
                      </span>
                    );
                  })}
                </button>
              ))}
            </div>
          </div>
          <p className="text-center text-sm text-muted">Ketuk kolom untuk menjatuhkan koin. Susun 4 sejajar: mendatar, tegak, atau miring.</p>
        </div>

        <div className="space-y-3">
          <ToolTabs
            label="Mode"
            value={mode}
            onChange={(m) => {
              setMode(m);
              setScore({ p1: 0, p2: 0, seri: 0 });
              newGame(1);
            }}
            tabs={[
              { key: "komputer", label: "Lawan komputer", icon: Bot },
              { key: "teman", label: "2 pemain", icon: Users },
            ]}
          />
          {cpu ? (
            <div className="grid grid-cols-3 gap-2">
              {LEVELS.map((l) => (
                <button key={l.key} type="button" onClick={() => setLevel(l.key)} className={level === l.key ? "btn-tool-solid" : "btn-tool"}>
                  {l.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {[0, 1].map((k) => (
                <label key={k} className="flex items-center gap-2">
                  <span className={`h-5 w-5 shrink-0 rounded-full ${DISC[k + 1]}`} />
                  <input
                    value={names[k]}
                    onChange={(e) => {
                      const n = [...names] as [string, string];
                      n[k] = e.target.value.slice(0, 20);
                      setNames(n);
                    }}
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2"
                    aria-label={`Nama pemain ${k + 1}`}
                  />
                </label>
              ))}
            </div>
          )}
          <div className="rounded-xl border border-line bg-surface p-4 text-sm">
            <p className="mb-2 font-medium">Skor sesi ini</p>
            <div className="grid grid-cols-3 text-center">
              <span>
                <span className="block text-2xl font-semibold tabular-nums">{score.p1}</span>
                {label(1)}
              </span>
              <span>
                <span className="block text-2xl font-semibold tabular-nums">{score.seri}</span>
                Seri
              </span>
              <span>
                <span className="block text-2xl font-semibold tabular-nums">{score.p2}</span>
                {label(2)}
              </span>
            </div>
            <button type="button" onClick={() => setScore({ p1: 0, p2: 0, seri: 0 })} className="mt-3 text-xs text-muted hover:text-ink">
              Nol-kan skor
            </button>
          </div>
          <p className="text-xs text-muted">Yang jalan duluan bergantian tiap permainan baru.</p>
        </div>
      </div>
    </ToolLayout>
  );
}
