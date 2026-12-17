import { describe, expect, it } from "vitest";
import { EMPTY_STATS, QUIZ_PER_DAY, dailyPick, dailyQuiz, dailyWord, dayIndex, liveStreak, msToNextDay, puzzleNo, recordDay, scoreGuess, wibDate } from "@/lib/harian";
import { QUIZ } from "@/data/games/kuis-harian";
import { ANSWERS, NOT_ANSWER, WORDS5 } from "@/data/games/tebak-kata";

describe("WIB dates", () => {
  it("rolls over at midnight WIB, not UTC", () => {
    expect(wibDate(Date.parse("2026-12-17T16:59:00Z"))).toBe("2026-12-17");
    expect(wibDate(Date.parse("2026-12-17T17:00:00Z"))).toBe("2026-12-18");
  });
  it("numbers puzzles from the start day", () => {
    expect(puzzleNo("2026-12-17")).toBe(1);
    expect(puzzleNo("2027-01-01")).toBe(16);
  });
  it("counts down to the next WIB midnight", () => {
    expect(msToNextDay(Date.parse("2026-12-17T16:00:00Z"))).toBe(3600_000);
  });
});

describe("dailyPick", () => {
  it("is stable for a day and never repeats within one pass", () => {
    expect(dailyPick(50, 10, 100)).toEqual(dailyPick(50, 10, 100));
    const seen = new Set<number>();
    for (let d = 0; d < 5; d++) for (const i of dailyPick(50, 10, d)) seen.add(i);
    expect(seen.size).toBe(50);
  });
  it("has no repeats inside a day even across passes", () => {
    for (let d = 0; d < 40; d++) {
      const p = dailyPick(23, 10, d);
      expect(new Set(p).size).toBe(10);
      expect(p.every((i) => i >= 0 && i < 23)).toBe(true);
    }
  });
});

describe("streaks", () => {
  it("extends on consecutive days and resets after a gap", () => {
    let s = recordDay(EMPTY_STATS, 10, true, false);
    s = recordDay(s, 11, true, true);
    expect(s).toMatchObject({ played: 2, wins: 1, streak: 2, bestStreak: 2 });
    expect(recordDay(s, 11, true, true)).toBe(s);
    s = recordDay(s, 14, true, false);
    expect(s.streak).toBe(1);
    expect(s.bestStreak).toBe(2);
    expect(recordDay(s, 15, false, false).streak).toBe(0);
  });
  it("shows a streak only while it is alive", () => {
    const s = { ...EMPTY_STATS, streak: 4, last: 20 };
    expect(liveStreak(s, 20)).toBe(4);
    expect(liveStreak(s, 21)).toBe(4);
    expect(liveStreak(s, 22)).toBe(0);
  });
});

describe("scoreGuess", () => {
  it("counts right spot and wrong spot", () => {
    expect(scoreGuess("RUMAH", "RUMAH")).toEqual({ tepat: 5, ada: 0 });
    expect(scoreGuess("HUMAR", "RUMAH")).toEqual({ tepat: 3, ada: 2 });
    expect(scoreGuess("PIANO", "RUMAH")).toEqual({ tepat: 0, ada: 1 });
  });
  it("counts repeated letters once per match", () => {
    expect(scoreGuess("AAAAA", "SALAK")).toEqual({ tepat: 2, ada: 0 });
    expect(scoreGuess("KAKAK", "SALAK")).toEqual({ tepat: 3, ada: 0 });
    expect(scoreGuess("SALAK", "KAKAK")).toEqual({ tepat: 3, ada: 0 });
    expect(scoreGuess("BALAP", "PALSU")).toEqual({ tepat: 2, ada: 1 });
  });
});

describe("Kuis Harian data", () => {
  it("has unique, complete questions with 4 distinct options", () => {
    expect(QUIZ.length).toBeGreaterThanOrEqual(200);
    for (const q of QUIZ) {
      const opts = [q.answer, ...q.wrong];
      expect(new Set(opts).size, q.question).toBe(4);
      expect(opts.every((o) => o.trim().length > 0)).toBe(true);
      expect(q.question).not.toMatch(/\u2014/);
    }
    const keys = QUIZ.map((q) => `${q.question}|${q.answer}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("gives the same 10 questions to everyone on a day, options include the answer", () => {
    const a = dailyQuiz(QUIZ, "2026-12-17");
    expect(a).toHaveLength(QUIZ_PER_DAY);
    expect(dailyQuiz(QUIZ, "2026-12-17").map((q) => q.options)).toEqual(a.map((q) => q.options));
    for (const q of a) expect(q.options).toContain(q.answer);
    expect(dailyQuiz(QUIZ, "2026-12-18").map((q) => q.id)).not.toEqual(a.map((q) => q.id));
  });
});

describe("Tebak Kata data", () => {
  it("has unique 5-letter A-Z words", () => {
    expect(WORDS5.length).toBeGreaterThanOrEqual(400);
    expect(WORDS5.every((w) => /^[A-Z]{5}$/.test(w))).toBe(true);
    expect(new Set(WORDS5).size).toBe(WORDS5.length);
  });
  it("answers are guessable and skip function words", () => {
    for (const w of NOT_ANSWER) expect(WORDS5).toContain(w);
    expect(ANSWERS.some((w) => NOT_ANSWER.has(w))).toBe(false);
    const w = dailyWord(ANSWERS, "2026-12-17");
    expect(WORDS5).toContain(w);
    expect(dailyWord(ANSWERS, "2026-12-17")).toBe(w);
    const week = Array.from({ length: 30 }, (_, i) => dailyWord(ANSWERS, new Date(Date.UTC(2026, 11, 17 + i)).toISOString().slice(0, 10)));
    expect(new Set(week).size).toBe(30);
    expect(dayIndex("2026-12-18") - dayIndex("2026-12-17")).toBe(1);
  });
});
