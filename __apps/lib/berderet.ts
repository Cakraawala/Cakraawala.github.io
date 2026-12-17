/** Empat Berderet: drop pieces into 7 columns, first to line up 4 wins. Board index = row * COLS + col, row 0 is the top. */
export const ROWS = 6;
export const COLS = 7;
export type Cell = 0 | 1 | 2;
export type Board = Cell[];
export type BerderetLevel = "mudah" | "sedang" | "sulit";

export const emptyBoard = (): Board => new Array(ROWS * COLS).fill(0);

/** Lowest empty row in a column, or -1 when full. */
export function landingRow(b: readonly Cell[], col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) if (!b[r * COLS + col]) return r;
  return -1;
}

export function drop(b: readonly Cell[], col: number, p: 1 | 2): { board: Board; index: number } | null {
  const r = landingRow(b, col);
  if (r < 0) return null;
  const board = [...b] as Board;
  board[r * COLS + col] = p;
  return { board, index: r * COLS + col };
}

export const validCols = (b: readonly Cell[]) => Array.from({ length: COLS }, (_, c) => c).filter((c) => !b[c]);

const DIRS: [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

/** All windows of 4 cells (69 on a 7x6 board). */
export const WINDOWS: number[][] = (() => {
  const out: number[][] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      for (const [dr, dc] of DIRS) {
        const cells: number[] = [];
        for (let k = 0; k < 4; k++) {
          const rr = r + dr * k;
          const cc = c + dc * k;
          if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) break;
          cells.push(rr * COLS + cc);
        }
        if (cells.length === 4) out.push(cells);
      }
  return out;
})();

/** Winner and the winning cells, or null. */
export function winner(b: readonly Cell[]): { player: 1 | 2; cells: number[] } | null {
  for (const w of WINDOWS) {
    const p = b[w[0]];
    if (p && b[w[1]] === p && b[w[2]] === p && b[w[3]] === p) {
      // extend to show 5+ in a row too
      return { player: p, cells: w };
    }
  }
  return null;
}

export const isFull = (b: readonly Cell[]) => b.slice(0, COLS).every(Boolean);

function evaluate(b: readonly Cell[], me: 1 | 2): number {
  const op = me === 1 ? 2 : 1;
  let s = 0;
  for (let r = 0; r < ROWS; r++) {
    if (b[r * COLS + 3] === me) s += 3;
    else if (b[r * COLS + 3] === op) s -= 3;
  }
  for (const w of WINDOWS) {
    let m = 0;
    let o = 0;
    for (const i of w) {
      if (b[i] === me) m++;
      else if (b[i] === op) o++;
    }
    if (m && o) continue;
    if (m === 3) s += 5;
    else if (m === 2) s += 2;
    if (o === 3) s -= 6;
    else if (o === 2) s -= 2;
  }
  return s;
}

const ORDER = [3, 2, 4, 1, 5, 0, 6];
const WIN = 100000;

function negamax(b: Board, depth: number, alpha: number, beta: number, p: 1 | 2): number {
  const w = winner(b);
  if (w) return w.player === p ? WIN + depth : -(WIN + depth);
  if (isFull(b)) return 0;
  if (depth === 0) return evaluate(b, p);
  let best = -Infinity;
  for (const c of ORDER) {
    const d = drop(b, c, p);
    if (!d) continue;
    const v = -negamax(d.board, depth - 1, -beta, -alpha, p === 1 ? 2 : 1);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

const DEPTH: Record<BerderetLevel, number> = { mudah: 2, sedang: 4, sulit: 7 };

/**
 * Computer move. "mudah" wins or blocks when it sees it, otherwise often plays at random.
 * Ties between equally good columns are broken at random so games differ.
 */
export function bestMove(b: readonly Cell[], p: 1 | 2, level: BerderetLevel, rand: () => number = Math.random): number {
  const cols = validCols(b);
  if (cols.length === 1) return cols[0];
  const op = p === 1 ? 2 : 1;
  for (const c of cols) if (winner(drop(b, c, p)!.board)) return c;
  for (const c of cols) if (winner(drop(b, c, op)!.board)) return c;
  if (level === "mudah" && rand() < 0.5) return cols[Math.floor(rand() * cols.length)];
  let best = -Infinity;
  let picks: number[] = [];
  for (const c of ORDER) {
    const d = drop(b, c, p);
    if (!d) continue;
    const v = -negamax(d.board, DEPTH[level] - 1, -Infinity, Infinity, op);
    if (v > best) {
      best = v;
      picks = [c];
    } else if (v === best) picks.push(c);
  }
  return picks[Math.floor(rand() * picks.length)];
}
