/** Sapu Ranjau (mine sweeping) board logic. Cells are indexed row * cols + col. */
type Rand = () => number;

export type RanjauLevel = "mudah" | "sedang" | "sulit";
/** Never wider than 16 columns so the board still fits a phone in portrait. */
export const RANJAU_LEVELS: Record<RanjauLevel, { rows: number; cols: number; mines: number; label: string }> = {
  mudah: { rows: 9, cols: 9, mines: 10, label: "Mudah" },
  sedang: { rows: 16, cols: 16, mines: 40, label: "Sedang" },
  sulit: { rows: 30, cols: 16, mines: 99, label: "Sulit" },
};

export interface Board {
  rows: number;
  cols: number;
  mines: boolean[];
  /** number of neighbouring mines */
  counts: number[];
}

export type CellState = 0 | 1 | 2; // 0 tertutup, 1 terbuka, 2 bendera

export function neighbours(i: number, rows: number, cols: number): number[] {
  const r = Math.floor(i / cols);
  const c = i % cols;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) out.push(rr * cols + cc);
    }
  return out;
}

/** Place mines away from the first click: the clicked cell and its neighbours are always safe (so it opens an area). */
export function makeBoard(rows: number, cols: number, mines: number, safe: number, rand: Rand = Math.random): Board {
  const n = rows * cols;
  const banned = new Set([safe, ...neighbours(safe, rows, cols)]);
  // tiny boards with many mines: fall back to only the clicked cell being safe
  const pool = Array.from({ length: n }, (_, i) => i).filter((i) => (n - banned.size >= mines ? !banned.has(i) : i !== safe));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const isMine = new Array<boolean>(n).fill(false);
  for (const i of pool.slice(0, Math.min(mines, pool.length))) isMine[i] = true;
  const counts = isMine.map((_, i) => neighbours(i, rows, cols).filter((j) => isMine[j]).length);
  return { rows, cols, mines: isMine, counts };
}

/** Open a cell. Empty cells (count 0) open their neighbours too. Returns new states and whether a mine was hit. */
export function reveal(b: Board, state: readonly CellState[], i: number): { state: CellState[]; boom: boolean } {
  const next = [...state];
  if (next[i] !== 0) return { state: next, boom: false };
  if (b.mines[i]) {
    next[i] = 1;
    return { state: next, boom: true };
  }
  const stack = [i];
  while (stack.length) {
    const k = stack.pop()!;
    if (next[k] !== 0) continue;
    next[k] = 1;
    if (b.counts[k] === 0) for (const j of neighbours(k, b.rows, b.cols)) if (next[j] === 0 && !b.mines[j]) stack.push(j);
  }
  return { state: next, boom: false };
}

/** Click on an opened number whose flags match: open all other closed neighbours. */
export function chord(b: Board, state: readonly CellState[], i: number): { state: CellState[]; boom: boolean } {
  if (state[i] !== 1 || b.counts[i] === 0) return { state: [...state], boom: false };
  const around = neighbours(i, b.rows, b.cols);
  if (around.filter((j) => state[j] === 2).length !== b.counts[i]) return { state: [...state], boom: false };
  let cur: CellState[] = [...state];
  let boom = false;
  for (const j of around) {
    if (cur[j] !== 0) continue;
    const r = reveal(b, cur, j);
    cur = r.state;
    boom ||= r.boom;
  }
  return { state: cur, boom };
}

export const isCleared = (b: Board, state: readonly CellState[]) => state.every((s, i) => b.mines[i] || s === 1);

export const flagsLeft = (b: Board, state: readonly CellState[]) => b.mines.filter(Boolean).length - state.filter((s) => s === 2).length;
