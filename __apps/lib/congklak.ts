/**
 * Congklak, one round. Board: 0-6 = holes of player 0, 7 = store of player 0, 8-14 = holes of player 1, 15 = store of player 1.
 * Sowing goes up the indexes (counter-clockwise) and skips the opponent's store.
 * Rules used here (one common local variant):
 *  - last seed in your own store: you move again
 *  - last seed in a hole that already had seeds: pick them all up and keep sowing
 *  - last seed in an empty hole on your side: "tembak", take it plus the opposite hole into your store (if the opposite hole has seeds)
 *  - last seed in an empty hole on the opponent's side: your turn ends
 *  - the round ends when the player to move has no seeds; the other player stores what is left on their side
 */
export const HOLES = 7;
export const SEEDS = 7;
export type Player = 0 | 1;
export type CongklakLevel = "mudah" | "sedang" | "sulit";

export const storeOf = (p: Player) => (p === 0 ? 7 : 15);
export const holesOf = (p: Player) => Array.from({ length: HOLES }, (_, i) => (p === 0 ? i : 8 + i));
export const ownerOf = (i: number): Player | null => (i < 7 ? 0 : i >= 8 && i < 15 ? 1 : null);
export const opposite = (i: number) => 14 - i;

export const startBoard = (seeds = SEEDS): number[] => Array.from({ length: 16 }, (_, i) => (i === 7 || i === 15 ? 0 : seeds));

export interface Step {
  board: number[];
  /** hole that just received a seed (or was emptied) */
  pos: number;
  /** seeds still in hand */
  hand: number;
  note?: "ambil" | "tembak" | "lumbung";
}

export interface MoveResult {
  board: number[];
  /** same player moves again */
  extra: boolean;
  steps: Step[];
  /** seeds taken with a tembak */
  captured: number;
}

const MAX_SEEDS_SOWN = 5000;

export function sow(start: readonly number[], p: Player, hole: number): MoveResult {
  const b = [...start];
  const own = storeOf(p);
  const skip = storeOf(p === 0 ? 1 : 0);
  const steps: Step[] = [];
  let pos = hole;
  let hand = b[pos];
  b[pos] = 0;
  steps.push({ board: [...b], pos, hand, note: "ambil" });
  let sown = 0;
  let captured = 0;
  for (;;) {
    while (hand > 0) {
      pos = (pos + 1) % 16;
      if (pos === skip) continue;
      b[pos]++;
      hand--;
      sown++;
      steps.push({ board: [...b], pos, hand });
    }
    if (pos === own) {
      steps[steps.length - 1].note = "lumbung";
      return { board: b, extra: true, steps, captured };
    }
    if (b[pos] > 1 && sown < MAX_SEEDS_SOWN) {
      hand = b[pos];
      b[pos] = 0;
      steps.push({ board: [...b], pos, hand, note: "ambil" });
      continue;
    }
    if (b[pos] === 1 && ownerOf(pos) === p && b[opposite(pos)] > 0) {
      captured = b[opposite(pos)] + 1;
      b[own] += captured;
      b[opposite(pos)] = 0;
      b[pos] = 0;
      steps.push({ board: [...b], pos, hand: 0, note: "tembak" });
    }
    return { board: b, extra: false, steps, captured };
  }
}

export const canMove = (b: readonly number[], p: Player) => holesOf(p).some((i) => b[i] > 0);
export const legalMoves = (b: readonly number[], p: Player) => holesOf(p).filter((i) => b[i] > 0);

/** Who moves next after a move by p, or null when the round is over. */
export function nextPlayer(b: readonly number[], p: Player, extra: boolean): Player | null {
  const other: Player = p === 0 ? 1 : 0;
  const want = extra ? p : other;
  if (canMove(b, want)) return want;
  return null;
}

/** End of round: each player stores the seeds left on their own side. */
export function settle(b: readonly number[]): number[] {
  const out = [...b];
  for (const p of [0, 1] as Player[]) {
    for (const i of holesOf(p)) {
      out[storeOf(p)] += out[i];
      out[i] = 0;
    }
  }
  return out;
}

function score(b: readonly number[], me: Player): number {
  const op: Player = me === 0 ? 1 : 0;
  const side = (p: Player) => holesOf(p).reduce((s, i) => s + b[i], 0);
  return b[storeOf(me)] - b[storeOf(op)] + 0.25 * (side(me) - side(op));
}

function search(b: number[], toMove: Player, me: Player, depth: number, alpha: number, beta: number): number {
  if (depth === 0) return score(b, me);
  const moves = legalMoves(b, toMove);
  if (!moves.length) return score(settle(b), me) * 10;
  const maxing = toMove === me;
  let best = maxing ? -Infinity : Infinity;
  for (const m of moves) {
    const r = sow(b, toMove, m);
    const nxt = nextPlayer(r.board, toMove, r.extra);
    const v = nxt === null ? score(settle(r.board), me) * 10 : search(r.board, nxt, me, depth - 1, alpha, beta);
    if (maxing) {
      best = Math.max(best, v);
      alpha = Math.max(alpha, v);
    } else {
      best = Math.min(best, v);
      beta = Math.min(beta, v);
    }
    if (beta <= alpha) break;
  }
  return best;
}

const DEPTH: Record<CongklakLevel, number> = { mudah: 0, sedang: 1, sulit: 4 };

/** Computer move for player p. */
export function pickMove(b: readonly number[], p: Player, level: CongklakLevel, rand: () => number = Math.random): number {
  const moves = legalMoves(b, p);
  if (level === "mudah" || moves.length === 1) return moves[Math.floor(rand() * moves.length)];
  let best = -Infinity;
  let picks: number[] = [];
  for (const m of moves) {
    const r = sow(b, p, m);
    const nxt = nextPlayer(r.board, p, r.extra);
    const v = nxt === null ? score(settle(r.board), p) * 10 : search(r.board, nxt, p, DEPTH[level] - 1, -Infinity, Infinity) + (r.extra ? 0.5 : 0);
    if (v > best + 1e-9) {
      best = v;
      picks = [m];
    } else if (Math.abs(v - best) <= 1e-9) picks.push(m);
  }
  return picks[Math.floor(rand() * picks.length)];
}
