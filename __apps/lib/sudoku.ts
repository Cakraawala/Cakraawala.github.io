/** Sudoku: generator with a unique solution, solver and conflict check. Grids are 81 numbers, 0 = empty. */
import { shuffle } from "./random";

type Rand = () => number;
export type SudokuLevel = "mudah" | "sedang" | "sulit" | "ahli";

/** Clues to keep per level. "ahli" stops early if no more cells can go without losing uniqueness. */
export const LEVEL_CLUES: Record<SudokuLevel, number> = { mudah: 40, sedang: 33, sulit: 28, ahli: 24 };

export const rowOf = (i: number) => Math.floor(i / 9);
export const colOf = (i: number) => i % 9;
export const boxOf = (i: number) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);

/** The 20 cells that share a row, column or box with cell i. */
export const PEERS: number[][] = Array.from({ length: 81 }, (_, i) => {
  const out: number[] = [];
  for (let j = 0; j < 81; j++) if (j !== i && (rowOf(j) === rowOf(i) || colOf(j) === colOf(i) || boxOf(j) === boxOf(i))) out.push(j);
  return out;
});

/** Count solutions up to `limit` (backtracking on the most constrained cell). Fills `out` with the first solution found. */
export function countSolutions(grid: readonly number[], limit = 2, rand?: Rand, out?: number[]): number {
  const g = [...grid];
  const rows = new Array(9).fill(0);
  const cols = new Array(9).fill(0);
  const boxes = new Array(9).fill(0);
  for (let i = 0; i < 81; i++) {
    const v = g[i];
    if (!v) continue;
    const bit = 1 << v;
    if (rows[rowOf(i)] & bit || cols[colOf(i)] & bit || boxes[boxOf(i)] & bit) return 0;
    rows[rowOf(i)] |= bit;
    cols[colOf(i)] |= bit;
    boxes[boxOf(i)] |= bit;
  }
  let found = 0;
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const go = (): boolean => {
    let best = -1;
    let bestMask = 0;
    let bestCount = 10;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const used = rows[rowOf(i)] | cols[colOf(i)] | boxes[boxOf(i)];
      let c = 0;
      for (let d = 1; d <= 9; d++) if (!(used & (1 << d))) c++;
      if (c < bestCount) {
        bestCount = c;
        best = i;
        bestMask = used;
        if (c <= 1) break;
      }
    }
    if (best === -1) {
      found++;
      if (out && found === 1) out.splice(0, 81, ...g);
      return found >= limit;
    }
    if (bestCount === 0) return false;
    const order = rand ? shuffle(digits, rand) : digits;
    const r = rowOf(best);
    const c = colOf(best);
    const b = boxOf(best);
    for (const d of order) {
      const bit = 1 << d;
      if (bestMask & bit) continue;
      g[best] = d;
      rows[r] |= bit;
      cols[c] |= bit;
      boxes[b] |= bit;
      if (go()) return true;
      g[best] = 0;
      rows[r] &= ~bit;
      cols[c] &= ~bit;
      boxes[b] &= ~bit;
    }
    return false;
  };
  go();
  return found;
}

export function solve(grid: readonly number[]): number[] | null {
  const out: number[] = [];
  return countSolutions(grid, 1, undefined, out) ? out : null;
}

/** A full random valid grid. */
export function fullGrid(rand: Rand = Math.random): number[] {
  const out: number[] = [];
  countSolutions(new Array(81).fill(0), 1, rand, out);
  return out;
}

/** New puzzle with exactly one solution. Removes cells in symmetric pairs while the solution stays unique. */
export function generate(level: SudokuLevel, rand: Rand = Math.random): { puzzle: number[]; solution: number[] } {
  const solution = fullGrid(rand);
  const puzzle = [...solution];
  const target = LEVEL_CLUES[level];
  let clues = 81;
  for (const i of shuffle(Array.from({ length: 41 }, (_, k) => k), rand)) {
    if (clues <= target) break;
    // remove the mirrored pair, or a single cell when a pair would go below the target
    const j = clues - 2 < target ? i : 80 - i;
    const keep = [puzzle[i], puzzle[j]];
    puzzle[i] = 0;
    puzzle[j] = 0;
    if (countSolutions(puzzle, 2) === 1) clues -= i === j ? 1 : 2;
    else [puzzle[i], puzzle[j]] = keep;
  }
  return { puzzle, solution };
}

/** Cells whose value repeats in their row, column or box. */
export function conflicts(grid: readonly number[]): Set<number> {
  const bad = new Set<number>();
  for (let i = 0; i < 81; i++) {
    if (!grid[i]) continue;
    for (const j of PEERS[i]) if (grid[j] === grid[i]) bad.add(i);
  }
  return bad;
}

export const isSolved = (grid: readonly number[], solution: readonly number[]) => grid.every((v, i) => v === solution[i]);

/** Remove a digit from the notes of every peer (after placing it). */
export function clearPeerNotes(notes: readonly number[], i: number, digit: number): number[] {
  const next = [...notes];
  for (const j of PEERS[i]) next[j] &= ~(1 << digit);
  next[i] = 0;
  return next;
}
