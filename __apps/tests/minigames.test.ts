import { describe, expect, it } from "vitest";
import { seeded } from "@/lib/random";
import {
  extendPattern,
  flashMs,
  fuseMs,
  FUSES,
  mathPoints,
  mathProblem,
  provinceQuiz,
  scramble,
  tally,
  tickGap,
  wordAccepted,
} from "@/lib/minigames";
import { PROVINCES } from "@/data/games/provinsi";
import { WORDS } from "@/data/games/susun-kata";
import { CARDS } from "@/data/games/belum-pernah";
import { PROMPTS } from "@/data/games/siapa-paling";
import { TOPICS } from "@/data/games/bom-waktu";
import { TOOLS } from "@/data/tools";

describe("hitung cepat", () => {
  const rand = seeded(7);
  it("answers are whole, non-negative and match the text", () => {
    for (const level of ["mudah", "sedang", "sulit"] as const) {
      for (let i = 0; i < 500; i++) {
        const p = mathProblem(level, rand);
        expect(Number.isInteger(p.answer)).toBe(true);
        expect(p.answer).toBeGreaterThanOrEqual(0);
        const [a, op, b] = p.text.split(" ");
        const x = Number(a);
        const y = Number(b);
        const v = op === "+" ? x + y : op === "-" ? x - y : op === "×" ? x * y : x / y;
        expect(v).toBe(p.answer);
        if (level === "mudah") expect(["+", "-"]).toContain(op);
      }
    }
  });
  it("points grow with level and streak, capped", () => {
    expect(mathPoints("mudah", 0)).toBe(1);
    expect(mathPoints("sulit", 0)).toBe(3);
    expect(mathPoints("sedang", 10)).toBe(4);
    expect(mathPoints("sedang", 100)).toBe(5);
  });
});

describe("susun kata", () => {
  const dict = new Set<string>(WORDS.map((w) => w.word));
  it("scramble keeps the letters and never returns the word", () => {
    const rand = seeded(3);
    for (const { word } of WORDS) {
      const s = scramble(word, rand);
      expect([...s].sort().join("")).toBe([...word].sort().join(""));
      expect(s.join("")).not.toBe(word);
    }
  });
  it("accepts the target or a listed anagram, nothing else", () => {
    expect(wordAccepted("kopi", "KOPI", dict)).toBe(true);
    expect(wordAccepted("PIKO", "KOPI", dict)).toBe(false);
    expect(wordAccepted("ASAM", "MASA", new Set(["ASAM", "MASA"]))).toBe(true);
    expect(wordAccepted("ASAM", "MASA", new Set(["MASA"]))).toBe(false);
  });
  it("word list: unique, 4-8 letters A-Z", () => {
    expect(dict.size).toBe(WORDS.length);
    for (const w of WORDS) expect(w.word).toMatch(/^[A-Z]{4,8}$/);
  });
});

describe("tebak provinsi", () => {
  it("has 38 provinces with unique names and capitals", () => {
    expect(PROVINCES).toHaveLength(38);
    expect(new Set(PROVINCES.map((p) => p.name)).size).toBe(38);
    const caps = PROVINCES.map((p) => p.capital).filter(Boolean);
    expect(new Set(caps).size).toBe(caps.length);
    const foods = PROVINCES.map((p) => p.food).filter(Boolean);
    expect(new Set(foods).size).toBe(foods.length);
  });
  it("builds 4 distinct options with the answer among them", () => {
    const rand = seeded(11);
    for (const mode of ["ibukota", "provinsi", "makanan"] as const) {
      const qs = provinceQuiz(PROVINCES, mode, 10, rand);
      expect(qs).toHaveLength(10);
      expect(new Set(qs.map((q) => q.province)).size).toBe(10);
      for (const q of qs) {
        expect(new Set(q.options).size).toBe(4);
        expect(q.options).toContain(q.answer);
        expect(q.prompt).not.toBe(q.answer);
      }
    }
  });
  it("skips provinces that give the answer away and ones without data", () => {
    const qs = provinceQuiz(PROVINCES, "ibukota", 99, seeded(1));
    expect(qs.map((q) => q.province)).not.toContain("Jambi");
    expect(qs.map((q) => q.province)).not.toContain("DKI Jakarta");
    expect(provinceQuiz(PROVINCES, "makanan", 99, seeded(1)).map((q) => q.province)).not.toContain("Maluku");
  });
});

describe("bom waktu", () => {
  it("fuse stays inside its range", () => {
    const rand = seeded(5);
    for (const len of Object.keys(FUSES) as (keyof typeof FUSES)[]) {
      for (let i = 0; i < 200; i++) {
        const ms = fuseMs(len, rand);
        expect(ms).toBeGreaterThanOrEqual(FUSES[len][0] * 1000);
        expect(ms).toBeLessThanOrEqual(FUSES[len][1] * 1000);
      }
    }
  });
  it("ticks speed up toward the end", () => {
    expect(tickGap(30000, 30000)).toBeGreaterThan(tickGap(5000, 30000));
    expect(tickGap(0, 30000)).toBe(180);
  });
});

describe("ikuti pola", () => {
  it("adds one step at a time and never repeats a pad three times", () => {
    const rand = seeded(9);
    let seq: number[] = [];
    for (let i = 0; i < 500; i++) {
      seq = extendPattern(seq, 4, rand);
      expect(seq).toHaveLength(i + 1);
      const n = seq.length;
      if (n >= 3) expect(seq[n - 1] === seq[n - 2] && seq[n - 2] === seq[n - 3]).toBe(false);
      expect(seq[n - 1]).toBeGreaterThanOrEqual(0);
      expect(seq[n - 1]).toBeLessThan(4);
    }
    expect(flashMs(1)).toBeGreaterThan(flashMs(20));
    expect(flashMs(100)).toBe(220);
  });
});

describe("siapa paling", () => {
  it("tallies votes and reports ties", () => {
    const t = tally(["A", "B", "C"], ["A", "B", "A", "B", "C"]);
    expect(t.winners).toEqual(["A", "B"]);
    expect(t.counts[0].votes).toBe(2);
    expect(tally(["A", "B"], []).winners).toEqual([]);
  });
});

describe("party datasets", () => {
  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
  const desc = (slug: string) => TOOLS.find((t) => t.href === `/tools/${slug}`)!.desc;
  it("unique ids and texts, no em dash", () => {
    const sets: (readonly { id: number; text: string }[])[] = [CARDS, PROMPTS, TOPICS];
    for (const set of sets) {
      expect(new Set(set.map((x) => x.id)).size).toBe(set.length);
      expect(new Set(set.map((x) => norm(x.text))).size).toBe(set.length);
      for (const x of set) expect(x.text).not.toMatch(/[\u2013\u2014]/);
    }
  });
  it("counts in tool descriptions match", () => {
    expect(desc("aku-belum-pernah")).toContain(`${CARDS.length} kartu`);
    expect(desc("siapa-paling")).toContain(`${PROMPTS.length} pertanyaan`);
    expect(desc("bom-waktu")).toContain(`${TOPICS.length} topik`);
    expect(desc("susun-kata")).toContain(`${WORDS.length} kata`);
  });
});

describe("tes waktu reaksi", () => {
  it("faster times beat more people, clamped to 1-99", async () => {
    const { fasterThan, reactionDelay, REACTION_MEAN } = await import("@/lib/minigames");
    expect(fasterThan(REACTION_MEAN)).toBe(50);
    expect(fasterThan(200)).toBeGreaterThan(fasterThan(300));
    expect(fasterThan(50)).toBe(99);
    expect(fasterThan(900)).toBe(1);
    for (let i = 0; i < 100; i++) {
      const d = reactionDelay();
      expect(d).toBeGreaterThanOrEqual(1500);
      expect(d).toBeLessThanOrEqual(5000);
    }
  });
});
