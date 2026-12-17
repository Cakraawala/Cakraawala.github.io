"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Eraser, Lightbulb, Pencil, Play, RotateCcw, Trophy, Undo2 } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ShareResultButton from "@/components/ShareResultButton";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { boxOf, clearPeerNotes, colOf, conflicts, generate, isSolved, rowOf, type SudokuLevel } from "@/lib/sudoku";
import { fmtStopwatch } from "@/lib/timer";

const LEVELS: { key: SudokuLevel; label: string }[] = [
  { key: "mudah", label: "Mudah" },
  { key: "sedang", label: "Sedang" },
  { key: "sulit", label: "Sulit" },
  { key: "ahli", label: "Ahli" },
];

interface Game {
  level: SudokuLevel;
  puzzle: number[];
  solution: number[];
  grid: number[];
  notes: number[];
  elapsed: number;
  hints: number;
  done: boolean;
}

type Snapshot = Pick<Game, "grid" | "notes">;

const fmt = (ms: number) => fmtStopwatch(ms).replace(/\.\d+$/, "");

export default function SudokuPage() {
  const [level, setLevel] = useLocalStorage<SudokuLevel>("sdk-level", "mudah");
  const [game, setGame] = useLocalStorage<Game | null>("sdk-game", null);
  const [best, setBest] = useLocalStorage<Partial<Record<SudokuLevel, number>>>("sdk-best", {});
  const [sel, setSel] = useState<number | null>(null);
  const [noteMode, setNoteMode] = useState(false);
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const startedAt = useRef<number | null>(null);

  // timer: elapsed is stored, the running part is added on top while the page is visible
  useEffect(() => {
    if (!game || game.done) return;
    startedAt.current = Date.now();
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [game?.done, game?.puzzle]); // eslint-disable-line react-hooks/exhaustive-deps

  const elapsedNow = useCallback(() => (game ? game.elapsed + (startedAt.current && !game.done ? Date.now() - startedAt.current : 0) : 0), [game]);
  void tick;

  const update = (patch: Partial<Game>, record = true) => {
    if (!game) return;
    if (record) setHistory((h) => [...h.slice(-100), { grid: game.grid, notes: game.notes }]);
    const el = elapsedNow();
    startedAt.current = Date.now();
    const next = { ...game, ...patch, elapsed: el };
    if (!next.done && isSolved(next.grid, next.solution)) {
      next.done = true;
      const b = best[next.level];
      if (!b || next.elapsed < b) setBest({ ...best, [next.level]: next.elapsed });
    }
    setGame(next);
  };

  const newGame = (lv: SudokuLevel) => {
    setBusy(true);
    // let the button state paint before the (short) generation work
    setTimeout(() => {
      const { puzzle, solution } = generate(lv);
      setGame({ level: lv, puzzle, solution, grid: [...puzzle], notes: new Array(81).fill(0), elapsed: 0, hints: 0, done: false });
      setHistory([]);
      setSel(null);
      setBusy(false);
    }, 30);
  };

  const input = (d: number) => {
    if (!game || sel === null || game.done || game.puzzle[sel]) return;
    if (noteMode && d) {
      if (game.grid[sel]) return;
      const notes = [...game.notes];
      notes[sel] ^= 1 << d;
      return update({ notes });
    }
    const grid = [...game.grid];
    grid[sel] = grid[sel] === d ? 0 : d;
    update({ grid, notes: grid[sel] ? clearPeerNotes(game.notes, sel, d) : game.notes });
  };

  const hint = () => {
    if (!game || game.done) return;
    let i = sel !== null && !game.puzzle[sel] && game.grid[sel] !== game.solution[sel] ? sel : -1;
    if (i === -1) {
      const open = game.grid.map((v, k) => (v !== game.solution[k] ? k : -1)).filter((k) => k >= 0);
      if (!open.length) return;
      i = open[Math.floor(Math.random() * open.length)];
    }
    const grid = [...game.grid];
    grid[i] = game.solution[i];
    setSel(i);
    update({ grid, notes: clearPeerNotes(game.notes, i, grid[i]), hints: game.hints + 1 });
  };

  const undo = () => {
    const last = history[history.length - 1];
    if (!last || !game || game.done) return;
    setHistory((h) => h.slice(0, -1));
    update(last, false);
  };

  // keyboard: digits, arrows, backspace, N for notes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!game || (e.target as HTMLElement)?.tagName === "INPUT") return;
      if (/^[1-9]$/.test(e.key)) input(Number(e.key));
      else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") input(0);
      else if (e.key.toLowerCase() === "n") setNoteMode((m) => !m);
      else if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        const s = sel ?? 40;
        const r = rowOf(s);
        const c = colOf(s);
        const to = { ArrowUp: [r - 1, c], ArrowDown: [r + 1, c], ArrowLeft: [r, c - 1], ArrowRight: [r, c + 1] }[e.key];
        if (to) setSel(((to[0] + 9) % 9) * 9 + ((to[1] + 9) % 9));
      } else if (e.key.toLowerCase() === "z" && (e.ctrlKey || e.metaKey)) undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const bad = useMemo(() => (game ? conflicts(game.grid) : new Set<number>()), [game]);
  const left = useMemo(() => {
    const c = new Array(10).fill(9);
    game?.grid.forEach((v) => v && c[v]--);
    return c;
  }, [game]);

  if (!game) {
    return (
      <ToolLayout title="Sudoku">
        <div className="mx-auto max-w-md space-y-4 rounded-xl border border-line bg-surface p-5">
          <LevelPicker level={level} setLevel={setLevel} best={best} />
          <button onClick={() => newGame(level)} disabled={busy} className="btn-tool-solid w-full py-3.5">
            <Play size={16} /> {busy ? "Menyiapkan soal..." : "Mulai"}
          </button>
          <p className="text-sm text-muted">Isi angka 1-9 sehingga tiap baris, kolom, dan kotak 3x3 berisi 1-9 tanpa dobel. Setiap soal punya satu jawaban.</p>
        </div>
      </ToolLayout>
    );
  }

  const selVal = sel !== null ? game.grid[sel] : 0;
  const lvLabel = LEVELS.find((l) => l.key === game.level)!.label;

  return (
    <ToolLayout title="Sudoku">
      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="min-w-0 space-y-3">
          <div className="flex items-center justify-between text-sm text-muted">
            <span>
              {lvLabel} - petunjuk {game.hints}
            </span>
            <span className="font-mono tabular-nums text-ink">{fmt(elapsedNow())}</span>
          </div>
          <div className="mx-auto grid aspect-square w-full max-w-[min(100%,32rem)] grid-cols-9 overflow-hidden rounded-lg border-2 border-ink bg-surface" role="grid" aria-label="Papan sudoku">
            {game.grid.map((v, i) => {
              const given = !!game.puzzle[i];
              const isSel = sel === i;
              const related = sel !== null && (rowOf(i) === rowOf(sel) || colOf(i) === colOf(sel) || boxOf(i) === boxOf(sel));
              const same = !!selVal && v === selVal;
              const r = rowOf(i);
              const c = colOf(i);
              return (
                <button
                  key={i}
                  type="button"
                  role="gridcell"
                  aria-label={`Baris ${r + 1} kolom ${c + 1}${v ? `, ${v}` : ", kosong"}`}
                  onClick={() => setSel(i)}
                  className={`relative grid place-items-center border-line font-mono text-lg sm:text-2xl ${c % 3 === 2 && c < 8 ? "border-r-2 border-r-ink" : c < 8 ? "border-r" : ""} ${
                    r % 3 === 2 && r < 8 ? "border-b-2 border-b-ink" : r < 8 ? "border-b" : ""
                  } ${isSel ? "bg-ink/15" : same ? "bg-ink/10" : related ? "bg-ink/[0.04]" : ""} ${given ? "font-semibold" : "text-term"} ${bad.has(i) && !given ? "!text-maroon" : ""} ${
                    bad.has(i) && given ? "underline decoration-maroon decoration-2" : ""
                  }`}
                >
                  {v ? (
                    v
                  ) : game.notes[i] ? (
                    <span className="grid h-full w-full grid-cols-3 p-0.5 text-[0.55rem] leading-none text-muted sm:text-[0.7rem]">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                        <span key={d} className={`grid place-items-center ${selVal === d ? "font-bold text-ink" : ""}`}>
                          {game.notes[i] & (1 << d) ? d : ""}
                        </span>
                      ))}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          {game.done ? (
            <div className="space-y-3 rounded-xl border-2 border-ink bg-surface p-5 text-center">
              <Trophy className="mx-auto text-term" />
              <p className="text-lg font-semibold">Selesai dalam {fmt(game.elapsed)}</p>
              <p className="text-sm text-muted">
                {lvLabel}, {game.hints} petunjuk. Rekor {lvLabel.toLowerCase()}: {best[game.level] ? fmt(best[game.level]!) : "-"}
              </p>
              <ShareResultButton
                className="btn-tool w-full"
                label="Bagikan"
                filename="sudoku"
                text={`Aku selesai Sudoku ${lvLabel} dalam ${fmt(game.elapsed)}.`}
                card={{ kicker: "Sudoku", headline: fmt(game.elapsed), sub: `Level ${lvLabel}`, rows: [["Petunjuk", String(game.hints)]], path: "/tools/sudoku", tone: "term" }}
              />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-5 gap-2 lg:grid-cols-3">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => input(d)}
                    disabled={left[d] <= 0 && !noteMode}
                    className="flex h-14 flex-col items-center justify-center rounded-lg border border-line bg-surface font-mono text-2xl hover:border-ink disabled:opacity-30"
                  >
                    {d}
                    <span className="text-[0.65rem] text-muted">{left[d] > 0 ? left[d] : ""}</span>
                  </button>
                ))}
                <button type="button" onClick={() => input(0)} className="flex h-14 items-center justify-center rounded-lg border border-line bg-surface hover:border-ink" aria-label="Hapus angka">
                  <Eraser size={20} />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button type="button" onClick={() => setNoteMode((m) => !m)} className={`${noteMode ? "btn-tool-solid" : "btn-tool"} flex-col gap-1 px-2 text-xs`} aria-pressed={noteMode}>
                  <Pencil size={15} /> Catatan
                </button>
                <button type="button" onClick={undo} disabled={!history.length} className="btn-tool flex-col gap-1 px-2 text-xs">
                  <Undo2 size={15} /> Mundur
                </button>
                <button type="button" onClick={hint} className="btn-tool flex-col gap-1 px-2 text-xs">
                  <Lightbulb size={15} /> Petunjuk
                </button>
              </div>
              <p className="text-xs text-muted">Keyboard: angka 1-9, panah, Backspace, N untuk catatan, Ctrl+Z untuk mundur. Angka merah = bentrok di baris, kolom, atau kotak.</p>
            </>
          )}
          <div className="space-y-3 rounded-xl border border-line bg-surface p-4">
            <LevelPicker level={level} setLevel={setLevel} best={best} />
            <button
              type="button"
              onClick={() => {
                if (game.done || confirm("Mulai soal baru? Progres soal ini hilang.")) newGame(level);
              }}
              disabled={busy}
              className="btn-tool w-full"
            >
              <RotateCcw size={15} /> {busy ? "Menyiapkan..." : "Soal baru"}
            </button>
          </div>
        </div>
      </div>
    </ToolLayout>
  );
}

function LevelPicker({ level, setLevel, best }: { level: SudokuLevel; setLevel: (l: SudokuLevel) => void; best: Partial<Record<SudokuLevel, number>> }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {LEVELS.map((l) => (
        <button
          key={l.key}
          type="button"
          onClick={() => setLevel(l.key)}
          className={`rounded-lg border p-2 text-left text-sm ${level === l.key ? "border-ink bg-bg" : "border-line hover:border-ink"}`}
        >
          <span className="block font-medium">{l.label}</span>
          <span className="text-xs text-muted">rekor {best[l.key] ? fmt(best[l.key]!) : "-"}</span>
        </button>
      ))}
    </div>
  );
}

