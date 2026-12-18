// Dadu Bohong: tawar-menawar jumlah dadu, angka 1 jadi joker.

export const START_DICE = 5;
export const MIN_FACE = 2;
export const MAX_FACE = 6;

export interface Bid {
  qty: number;
  face: number;
}

export function rollDice(n: number, rand = Math.random): number[] {
  return Array.from({ length: n }, () => 1 + Math.floor(rand() * 6)).sort((a, b) => a - b);
}

/** Berapa dadu yang cocok dengan angka itu di semua tangan; angka 1 ikut dihitung (joker). */
export function countFace(hands: readonly (readonly number[])[], face: number): number {
  return hands.reduce((sum, h) => sum + h.filter((d) => d === face || d === 1).length, 0);
}

/** Tawaran baru harus lebih banyak, atau sama banyak dengan angka lebih tinggi. */
export function validRaise(prev: Bid | null, next: Bid, totalDice: number): boolean {
  if (!Number.isInteger(next.qty) || next.qty < 1 || next.qty > totalDice) return false;
  if (next.face < MIN_FACE || next.face > MAX_FACE) return false;
  if (!prev) return true;
  return next.qty > prev.qty || (next.qty === prev.qty && next.face > prev.face);
}

/** Tawaran sah terkecil sesudah prev, untuk isian awal. Null kalau sudah mentok. */
export function minRaise(prev: Bid | null, totalDice: number): Bid | null {
  if (!prev) return { qty: 1, face: MIN_FACE };
  if (prev.face < MAX_FACE) return { qty: prev.qty, face: prev.face + 1 };
  if (prev.qty < totalDice) return { qty: prev.qty + 1, face: MIN_FACE };
  return null;
}

/** Hasil tantangan: kalau jumlahnya cukup, penantang kalah; kalau kurang, penawar kalah. */
export function resolveChallenge(hands: readonly (readonly number[])[], bid: Bid, bidder: number, challenger: number): { count: number; loser: number } {
  const count = countFace(hands, bid.face);
  return { count, loser: count >= bid.qty ? challenger : bidder };
}

/** Pemain berikutnya yang masih punya dadu, mulai dari sesudah `from`. */
export function nextAlive(dice: readonly number[], from: number): number {
  const n = dice.length;
  for (let k = 1; k <= n; k++) {
    const i = (from + k) % n;
    if (dice[i] > 0) return i;
  }
  return from;
}

export const aliveCount = (dice: readonly number[]) => dice.filter((d) => d > 0).length;
