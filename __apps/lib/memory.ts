/** Memory card game rules (pure). Faces are indexes into the page's icon list. */
import { shuffle } from "./random";

export interface Card {
  id: number;
  face: number;
}
export interface MemoryState {
  cards: Card[];
  /** indexes currently face up and not matched (0-2) */
  open: number[];
  matched: number[];
  moves: number;
}

/** `pairs` random faces out of `faceCount`, each twice, shuffled. */
export function makeDeck(pairs: number, faceCount: number, rand: () => number = Math.random): MemoryState {
  const faces = shuffle(Array.from({ length: faceCount }, (_, i) => i), rand).slice(0, pairs);
  const cards = shuffle([...faces, ...faces], rand).map((face, id) => ({ id, face }));
  return { cards, open: [], matched: [], moves: 0 };
}

/**
 * Flip card i. A second card counts one move; a pair stays up. When two unmatched cards are
 * up, flipping a third closes them first (no need to wait for the timeout).
 */
export function flip(s: MemoryState, i: number): MemoryState {
  if (i < 0 || i >= s.cards.length || s.matched.includes(i) || s.open.includes(i)) return s;
  const open = s.open.length >= 2 ? [] : s.open;
  if (open.length === 0) return { ...s, open: [i] };
  const a = open[0];
  const moves = s.moves + 1;
  if (s.cards[a].face === s.cards[i].face) return { ...s, open: [], matched: [...s.matched, a, i], moves };
  return { ...s, open: [a, i], moves };
}

/** Close two mismatched cards (called after a short delay). */
export const closeOpen = (s: MemoryState): MemoryState => (s.open.length === 2 ? { ...s, open: [] } : s);

export const isWon = (s: MemoryState) => s.cards.length > 0 && s.matched.length === s.cards.length;

/** 3 stars for a near-perfect memory, 1 for lots of guessing. Perfect play = `pairs` moves. */
export function stars(moves: number, pairs: number) {
  if (moves <= Math.ceil(pairs * 1.5)) return 3;
  if (moves <= Math.ceil(pairs * 2.2)) return 2;
  return 1;
}

/** 75 -> "1:15" */
export const fmtTime = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
