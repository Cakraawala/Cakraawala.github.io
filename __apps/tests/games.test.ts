import { describe, expect, it } from "vitest";
import { DEFAULT_BEHAVIOUR, DEFAULT_CONFIG, deposit, newPlayer, ruinReachProbability, simulatePlayer, spin, withdrawBlock } from "@/lib/gambling";
import { seeded } from "@/lib/random";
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
