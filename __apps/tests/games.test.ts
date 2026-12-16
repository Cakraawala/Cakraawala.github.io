import { describe, expect, it } from "vitest";
import { closeOpen, flip, isWon, makeDeck, stars, fmtTime } from "@/lib/memory";
import { isSolvable, isSolved, shuffled, slide, slideDir, solved } from "@/lib/slidePuzzle";
import { DEFAULT_BEHAVIOUR, DEFAULT_CONFIG, deposit, newPlayer, ruinReachProbability, simulatePlayer, spin, withdrawBlock } from "@/lib/gambling";
import { distributeTeams, type Person } from "@/lib/teams";
import { evaluateWin, groupOf } from "@/lib/undercover";

describe("gambling engine", () => {
  it("realised RTP matches the configured RTP when nothing is rigged", () => {
    const cfg = { ...DEFAULT_CONFIG, baitSpins: 0, lockAbovePct: 0, realRtp: 85 };
    const rand = seeded(7);
    let st = deposit(cfg, newPlayer(), 1e12);
    let paid = 0;
    const N = 400_000;
    for (let i = 0; i < N; i++) {
      const r = spin(cfg, st, 1, rand);
      st = r.state;
      paid += r.result.payout;
    }
    expect((paid / N) * 100).toBeGreaterThan(83.5);
    expect((paid / N) * 100).toBeLessThan(86.5);
  });

  it("is deterministic for the same seed", () => {
    expect(simulatePlayer(DEFAULT_CONFIG, DEFAULT_BEHAVIOUR, 42)).toEqual(simulatePlayer(DEFAULT_CONFIG, DEFAULT_BEHAVIOUR, 42));
  });

  it("bonus is only given on the first deposit", () => {
    let st = deposit(DEFAULT_CONFIG, newPlayer(), 100_000);
    expect(st.balance).toBe(200_000);
    st = deposit(DEFAULT_CONFIG, st, 100_000);
    expect(st.balance).toBe(300_000);
  });

  it("blocks withdrawal until turnover is met", () => {
    const st = deposit(DEFAULT_CONFIG, newPlayer(), 1_000_000);
    expect(withdrawBlock(DEFAULT_CONFIG, st)).toMatch(/Turnover/);
    expect(withdrawBlock(DEFAULT_CONFIG, { ...st, wagered: 1e9 })).toBeNull();
  });

  it("locks wins above the balance threshold", () => {
    const st = { ...deposit(DEFAULT_CONFIG, newPlayer(), 100_000), spins: 100, balance: 1_000_000 };
    expect(spin(DEFAULT_CONFIG, st, 1000, seeded(1)).result.reason).toBe("locked");
  });

  it("default operator settings leave almost nobody able to cash out", () => {
    let cashed = 0;
    for (let i = 1; i <= 200; i++) if (simulatePlayer(DEFAULT_CONFIG, DEFAULT_BEHAVIOUR, i).cashedOut) cashed++;
    expect(cashed / 200).toBeLessThan(0.05);
  });

  it("gambler's ruin", () => {
    expect(ruinReachProbability(0.5, 10, 30)).toBeCloseTo(0.75);
    expect(ruinReachProbability(0.45, 10, 30)).toBeLessThan(0.2);
  });
});

describe("team split", () => {
  it("team sizes never differ by more than one", () => {
    const people: Person[] = [
      ...Array.from({ length: 5 }, (_, i) => ({ id: `m${i}`, name: `M${i}`, gender: "M" as const })),
      ...Array.from({ length: 4 }, (_, i) => ({ id: `f${i}`, name: `F${i}`, gender: "F" as const })),
      { id: "x", name: "X", gender: "X" as const },
    ];
    for (let run = 0; run < 200; run++) {
      for (const n of [2, 3, 4]) {
        const sizes = distributeTeams(people, n).map((t) => t.length);
        expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
        expect(sizes.reduce((a, b) => a + b, 0)).toBe(people.length);
      }
    }
  });
});

describe("undercover rules", () => {
  it("civilians win when no infiltrator is left", () => {
    expect(evaluateWin([{ role: "civilian" }, { role: "civilian" }, { role: "undercover", isEliminated: true }])?.team).toBe("civilian");
  });
  it("infiltrators win when two players remain", () => {
    expect(evaluateWin([{ role: "civilian" }, { role: "undercover" }, { role: "civilian", isEliminated: true }])?.team).toBe("infiltrator");
  });
  it("game continues otherwise", () => {
    expect(evaluateWin([{ role: "civilian" }, { role: "civilian" }, { role: "undercover" }])).toBeNull();
  });
  it("maps known categories", () => {
    expect(groupOf("Minuman/Makanan")).toBe("Makanan & Minuman");
    expect(groupOf("Kuliner Nusantara")).toBe("Kuliner Nusantara");
  });
});

import { seeded } from "@/lib/random";

describe("memory card", () => {
  it("deals every face exactly twice", () => {
    const s = makeDeck(8, 18, seeded(1));
    expect(s.cards).toHaveLength(16);
    const counts = new Map<number, number>();
    s.cards.forEach((c) => counts.set(c.face, (counts.get(c.face) ?? 0) + 1));
    expect([...counts.values()].every((n) => n === 2)).toBe(true);
    expect(counts.size).toBe(8);
  });

  it("matches pairs, counts moves, closes mismatches", () => {
    const s0 = { cards: [0, 1, 0, 1].map((face, id) => ({ id, face })), open: [], matched: [], moves: 0 };
    let s = flip(s0, 0);
    expect(flip(s, 0)).toBe(s); // same card again: ignored
    s = flip(s, 1); // mismatch
    expect(s.open).toEqual([0, 1]);
    expect(s.moves).toBe(1);
    s = flip(s, 2); // third flip closes the pair first
    expect(s.open).toEqual([2]);
    s = flip(s, 0); // match
    expect(s.matched).toEqual([2, 0]);
    expect(closeOpen(s)).toEqual(s);
    s = flip(flip(s, 1), 3);
    expect(isWon(s)).toBe(true);
    expect(s.moves).toBe(3);
  });

  it("rates moves with stars and formats time", () => {
    expect(stars(8, 8)).toBe(3);
    expect(stars(12, 8)).toBe(3);
    expect(stars(17, 8)).toBe(2);
    expect(stars(30, 8)).toBe(1);
    expect(fmtTime(75)).toBe("1:15");
  });
});

describe("sliding puzzle", () => {
  it("knows solvable boards", () => {
    expect(isSolvable(solved(3), 3)).toBe(true);
    expect(isSolvable(solved(4), 4)).toBe(true);
    // swapping 14 and 15 is the famous unsolvable 15-puzzle
    expect(isSolvable([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 14, 0], 4)).toBe(false);
    expect(isSolvable([1, 2, 3, 4, 5, 6, 8, 7, 0], 3)).toBe(false);
  });

  it("shuffles into solvable, unsolved boards", () => {
    const rand = seeded(7);
    for (const n of [3, 4, 5]) {
      for (let k = 0; k < 50; k++) {
        const t = shuffled(n, rand);
        expect(isSolvable(t, n)).toBe(true);
        expect(isSolved(t)).toBe(false);
        expect([...t].sort((a, b) => a - b)).toEqual([...solved(n)].sort((a, b) => a - b));
      }
    }
  });

  it("slides single tiles and whole rows", () => {
    const t = solved(3); // gap at 8
    expect(slide(t, 3, 7)).toEqual({ tiles: [1, 2, 3, 4, 5, 6, 7, 0, 8], moved: 1 });
    expect(slide(t, 3, 6)).toEqual({ tiles: [1, 2, 3, 4, 5, 6, 0, 7, 8], moved: 2 });
    expect(slide(t, 3, 2)).toEqual({ tiles: [1, 2, 0, 4, 5, 3, 7, 8, 6], moved: 2 });
    expect(slide(t, 3, 0)).toBeNull();
    expect(slideDir(t, 3, "left")).toBeNull();
    expect(slideDir(t, 3, "right")!.tiles).toEqual([1, 2, 3, 4, 5, 6, 7, 0, 8]);
  });

  it("a random walk back from solved stays solvable", () => {
    let t = solved(4);
    const rand = seeded(3);
    const dirs = ["up", "down", "left", "right"] as const;
    for (let k = 0; k < 200; k++) t = slideDir(t, 4, dirs[Math.floor(rand() * 4)])?.tiles ?? t;
    expect(isSolvable(t, 4)).toBe(true);
  });
});
