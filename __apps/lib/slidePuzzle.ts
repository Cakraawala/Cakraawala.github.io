/** Sliding puzzle (15-puzzle family). Tiles are 1..n*n-1, 0 is the empty slot. */
import { shuffle } from "./random";

export const solved = (n: number) => [...Array.from({ length: n * n - 1 }, (_, i) => i + 1), 0];

export const isSolved = (t: number[]) => t.every((v, i) => (i === t.length - 1 ? v === 0 : v === i + 1));

/** Classic parity rule: only half of all arrangements can be solved. */
export function isSolvable(t: number[], n: number) {
  const seq = t.filter((v) => v !== 0);
  let inv = 0;
  for (let i = 0; i < seq.length; i++) for (let j = i + 1; j < seq.length; j++) if (seq[i] > seq[j]) inv++;
  if (n % 2 === 1) return inv % 2 === 0;
  const blankRowFromBottom = n - Math.floor(t.indexOf(0) / n);
  return (blankRowFromBottom % 2 === 0) !== (inv % 2 === 0);
}

/** Random arrangement that is solvable and not already solved. */
export function shuffled(n: number, rand: () => number = Math.random) {
  for (;;) {
    const t = shuffle(solved(n), rand);
    if (!isSolvable(t, n)) {
      // swapping two real tiles flips the parity
      const [a, b] = t.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
      [t[a], t[b]] = [t[b], t[a]];
    }
    if (!isSolved(t)) return t;
  }
}

/**
 * Slide tile i toward the gap. Works for any tile in the gap's row or column: the tiles in
 * between move too. Returns the new board and how many tiles moved, or null if i can't move.
 */
export function slide(t: number[], n: number, i: number): { tiles: number[]; moved: number } | null {
  const g = t.indexOf(0);
  if (i === g || i < 0 || i >= t.length) return null;
  const [gr, gc, r, c] = [Math.floor(g / n), g % n, Math.floor(i / n), i % n];
  if (gr !== r && gc !== c) return null;
  const step = gr === r ? (c < gc ? -1 : 1) : c === gc ? (r < gr ? -n : n) : 0;
  const out = [...t];
  let cur = g;
  let moved = 0;
  while (cur !== i) {
    out[cur] = out[cur + step];
    cur += step;
    moved++;
  }
  out[i] = 0;
  return { tiles: out, moved };
}

export type Dir = "up" | "down" | "left" | "right";

/** Arrow keys: "up" moves the tile below the gap up into it, and so on. */
export function slideDir(t: number[], n: number, dir: Dir) {
  const g = t.indexOf(0);
  const [r, c] = [Math.floor(g / n), g % n];
  const from = dir === "up" ? (r < n - 1 ? g + n : -1) : dir === "down" ? (r > 0 ? g - n : -1) : dir === "left" ? (c < n - 1 ? g + 1 : -1) : c > 0 ? g - 1 : -1;
  return from < 0 ? null : slide(t, n, from);
}
