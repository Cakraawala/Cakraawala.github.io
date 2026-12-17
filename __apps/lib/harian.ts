/** Shared logic for the daily games (Kuis Harian, Tebak Kata Harian). Everything is keyed by the WIB calendar date. */
import { seeded, shuffle } from "./random";

const WIB_OFFSET_MS = 7 * 3600_000;
const DAY_MS = 86_400_000;
/** Day 1 of the daily games. */
export const HARIAN_START = "2026-12-17";

/** "YYYY-MM-DD" of the given moment in WIB (UTC+7). */
export function wibDate(now: Date | number = Date.now()): string {
  const t = typeof now === "number" ? now : now.getTime();
  return new Date(t + WIB_OFFSET_MS).toISOString().slice(0, 10);
}

/** Whole days since 1970-01-01 for a "YYYY-MM-DD" key. */
export function dayIndex(date: string): number {
  return Math.round(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
}

/** Puzzle number shown to players: 1 on HARIAN_START. */
export function puzzleNo(date: string): number {
  return dayIndex(date) - dayIndex(HARIAN_START) + 1;
}

/** Milliseconds until the next WIB midnight. */
export function msToNextDay(now: number = Date.now()): number {
  const wib = now + WIB_OFFSET_MS;
  return DAY_MS - (((wib % DAY_MS) + DAY_MS) % DAY_MS);
}

/**
 * Indices of `perDay` items for a day. The pool is walked in a shuffled order, so no item
 * repeats until the whole pool has been used; each pass through the pool gets a new order.
 */
export function dailyPick(poolSize: number, perDay: number, day: number, salt = 0): number[] {
  if (poolSize <= 0 || perDay <= 0) return [];
  const n = Math.min(perDay, poolSize);
  const out: number[] = [];
  const base = Math.max(0, day) * n;
  // a day that straddles two passes could draw the same item twice: skip ahead past repeats
  for (let pos = base; out.length < n; pos++) {
    const cycle = Math.floor(pos / poolSize);
    const pick = cycleOrder(poolSize, cycle, salt)[pos % poolSize];
    if (!out.includes(pick)) out.push(pick);
  }
  return out;
}

const orderCache = new Map<string, number[]>();
function cycleOrder(size: number, cycle: number, salt: number): number[] {
  const key = `${size}:${cycle}:${salt}`;
  let o = orderCache.get(key);
  if (!o) {
    o = shuffle(
      Array.from({ length: size }, (_, i) => i),
      seeded(0x9e3779b1 ^ (cycle * 7919 + salt * 104729)),
    );
    orderCache.set(key, o);
  }
  return o;
}

export interface DailyStats {
  played: number;
  /** wins (Tebak Kata) or perfect scores (Kuis) */
  wins: number;
  streak: number;
  bestStreak: number;
  /** dayIndex of the last day counted, -1 if never */
  last: number;
}

export const EMPTY_STATS: DailyStats = { played: 0, wins: 0, streak: 0, bestStreak: 0, last: -1 };

/**
 * Record a finished day. `keepsStreak` decides if the day extends the streak (for the quiz:
 * any finished day; for the word game: a win). Recording the same day twice changes nothing.
 */
export function recordDay(s: DailyStats, day: number, keepsStreak: boolean, win: boolean): DailyStats {
  if (s.last === day) return s;
  const streak = keepsStreak ? (s.last === day - 1 ? s.streak + 1 : 1) : 0;
  return {
    played: s.played + 1,
    wins: s.wins + (win ? 1 : 0),
    streak,
    bestStreak: Math.max(s.bestStreak, streak),
    last: day,
  };
}

/** Streak shown today: a streak only survives if yesterday or today was counted. */
export function liveStreak(s: DailyStats, today: number): number {
  return s.last === today || s.last === today - 1 ? s.streak : 0;
}

/** Tebak Kata feedback: letters in the right spot, and letters present but in the wrong spot (duplicates counted once per match). */
export function scoreGuess(guess: string, answer: string): { tepat: number; ada: number } {
  const g = guess.toUpperCase();
  const a = answer.toUpperCase();
  let tepat = 0;
  const left: Record<string, number> = {};
  const rest: string[] = [];
  for (let i = 0; i < a.length; i++) {
    if (g[i] === a[i]) tepat++;
    else {
      left[a[i]] = (left[a[i]] ?? 0) + 1;
      rest.push(g[i] ?? "");
    }
  }
  let ada = 0;
  for (const ch of rest) {
    if (ch && left[ch] > 0) {
      ada++;
      left[ch]--;
    }
  }
  return { tepat, ada };
}

export const QUIZ_PER_DAY = 10;

/** The day's quiz: questions picked with dailyPick, options shuffled the same way for everyone that day. */
export function dailyQuiz<T extends { id: number; answer: string; wrong: readonly string[] }>(
  pool: readonly T[],
  date: string,
): (T & { options: string[] })[] {
  const day = dayIndex(date);
  return dailyPick(pool.length, QUIZ_PER_DAY, day, 1).map((i) => {
    const q = pool[i];
    return { ...q, options: shuffle([q.answer, ...q.wrong], seeded(day * 31 + q.id)) };
  });
}

/** The day's word: one per day, no repeats until the list runs out. */
export function dailyWord(words: readonly string[], date: string): string {
  return words[dailyPick(words.length, 1, dayIndex(date), 2)[0]];
}

/** "Kamis, 17 Desember 2026" for a "YYYY-MM-DD" key. */
export function longDate(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
