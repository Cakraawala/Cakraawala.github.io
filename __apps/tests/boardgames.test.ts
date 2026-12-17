import { describe, expect, it } from "vitest";
import { seeded } from "@/lib/random";
import { LEVEL_CLUES, conflicts, countSolutions, fullGrid, generate, isSolved, solve } from "@/lib/sudoku";
import { RANJAU_LEVELS, chord, flagsLeft, isCleared, makeBoard, neighbours, reveal, type CellState } from "@/lib/ranjau";
import { COLS, bestMove, drop, emptyBoard, isFull, landingRow, winner, type Board } from "@/lib/berderet";

describe("sudoku", () => {
  it("builds a valid full grid", () => {
    const g = fullGrid(seeded(1));
    expect(g.every((v) => v >= 1 && v <= 9)).toBe(true);
    expect(conflicts(g).size).toBe(0);
  });
  it("generates puzzles with exactly one solution at every level", () => {
    for (const [lv, clues] of Object.entries(LEVEL_CLUES) as [keyof typeof LEVEL_CLUES, number][]) {
      const { puzzle, solution } = generate(lv, seeded(lv.length * 7));
      expect(countSolutions(puzzle, 2)).toBe(1);
      expect(solve(puzzle)).toEqual(solution);
      const given = puzzle.filter(Boolean).length;
      expect(given).toBeGreaterThanOrEqual(clues);
      if (lv !== "ahli") expect(given).toBeLessThanOrEqual(clues + 1);
      puzzle.forEach((v, i) => v && expect(v).toBe(solution[i]));
    }
  });
  it("finds conflicts and checks a finished grid", () => {
    const g = new Array(81).fill(0);
    g[0] = 5;
    g[8] = 5;
    g[40] = 3;
    expect([...conflicts(g)].sort((a, b) => a - b)).toEqual([0, 8]);
    const full = fullGrid(seeded(3));
    expect(isSolved(full, full)).toBe(true);
    expect(countSolutions(g.map((v, i) => (i === 1 ? 5 : v)), 2)).toBe(0);
  });
});

describe("sapu ranjau", () => {
  const { rows, cols, mines } = RANJAU_LEVELS.mudah;
  it("keeps the first click and its neighbours free of mines", () => {
    for (let s = 0; s < 20; s++) {
      const b = makeBoard(rows, cols, mines, 40, seeded(s));
      expect(b.mines.filter(Boolean).length).toBe(mines);
      for (const i of [40, ...neighbours(40, rows, cols)]) expect(b.mines[i]).toBe(false);
    }
  });
  it("opens an area from an empty cell and counts flags", () => {
    const b = makeBoard(rows, cols, mines, 0, seeded(5));
    const r = reveal(b, new Array(rows * cols).fill(0), 0);
    expect(r.boom).toBe(false);
    expect(r.state.filter((s) => s === 1).length).toBeGreaterThan(1);
    expect(flagsLeft(b, r.state)).toBe(mines);
  });
  it("chords around a satisfied number and detects a cleared board", () => {
    const b = makeBoard(rows, cols, mines, 0, seeded(9));
    let st: CellState[] = new Array(rows * cols).fill(0);
    // solve by revealing every safe cell
    b.mines.forEach((m, i) => {
      if (!m) st = reveal(b, st, i).state;
    });
    expect(isCleared(b, st)).toBe(true);
    // a number with its mines flagged chords without exploding
    const n = b.counts.findIndex((c, i) => c > 0 && !b.mines[i]);
    const flagged = st.map((s, i) => (b.mines[i] ? 2 : s)) as CellState[];
    expect(chord(b, flagged, n).boom).toBe(false);
    expect(reveal(b, new Array(rows * cols).fill(0), b.mines.indexOf(true)).boom).toBe(true);
  });
});

describe("empat berderet", () => {
  const playAll = (cols: number[]) => {
    let b: Board = emptyBoard();
    let p: 1 | 2 = 1;
    for (const c of cols) {
      b = drop(b, c, p)!.board;
      p = p === 1 ? 2 : 1;
    }
    return b;
  };
  it("stacks pieces and finds lines in all directions", () => {
    expect(landingRow(emptyBoard(), 3)).toBe(5);
    expect(winner(playAll([0, 0, 1, 1, 2, 2, 3]))?.player).toBe(1); // horizontal
    expect(winner(playAll([0, 1, 0, 1, 0, 1, 0]))?.player).toBe(1); // vertical
    expect(winner(playAll([0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]))?.player).toBe(1); // diagonal
    expect(winner(playAll([0, 1, 2]))).toBeNull();
  });
  it("detects a full column and a full board", () => {
    let b = playAll([0, 0, 0, 0, 0, 0]);
    expect(drop(b, 0, 1)).toBeNull();
    b = new Array(42).fill(1) as Board;
    expect(isFull(b)).toBe(true);
  });
  it("computer wins when it can and blocks a threat", () => {
    // player 2 to move can win in column 3
    const win = playAll([0, 3, 0, 3, 1, 3, 6]);
    expect(bestMove(win, 2, "mudah", seeded(1))).toBe(3);
    // player 1 threatens column 3; player 2 must block
    const block = playAll([0, 6, 1, 6, 2]);
    for (const lv of ["mudah", "sedang", "sulit"] as const) expect(bestMove(block, 2, lv, seeded(2))).toBe(3);
  });
  it("answers quickly on the hardest level", () => {
    const t = Date.now();
    const c = bestMove(emptyBoard(), 1, "sulit", seeded(3));
    expect(c).toBeGreaterThanOrEqual(0);
    expect(c).toBeLessThan(COLS);
    expect(Date.now() - t).toBeLessThan(3000);
  });
});
