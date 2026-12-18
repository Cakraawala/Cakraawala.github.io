import { describe, expect, it } from "vitest";
import { STROOP, TILE_COLS, capSpeed, hitMallet, inGoal, mathChoices, nextTile, paddleBounce, stroopRound, tileRows, type Body } from "@/lib/arcade";
import { START_DICE, aliveCount, countFace, minRaise, nextAlive, resolveChallenge, rollDice, validRaise } from "@/lib/dadu";
import { OPTIONAL_ROLES, assignRoles, countsOk, nightDeaths, suggestedCounts } from "@/lib/serigala";

const seq = (vals: number[]) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};

describe("arcade", () => {
  it("stroop ink always differs from the word", () => {
    for (let k = 0; k < 200; k++) {
      const r = stroopRound();
      expect(r.ink).not.toBe(r.word);
      expect(r.ink).toBeGreaterThanOrEqual(0);
      expect(r.ink).toBeLessThan(STROOP.length);
    }
  });

  it("tiles never repeat the previous column", () => {
    const rows = tileRows(300);
    rows.forEach((c, i) => {
      expect(c).toBeGreaterThanOrEqual(0);
      expect(c).toBeLessThan(TILE_COLS);
      if (i) expect(c).not.toBe(rows[i - 1]);
    });
    expect(nextTile(2, () => 0)).toBe(3);
  });

  it("math choices are 4 unique non-negative values incl. the answer", () => {
    for (const a of [0, 1, 7, 42, 1000]) {
      const c = mathChoices(a);
      expect(c).toHaveLength(4);
      expect(new Set(c).size).toBe(4);
      expect(c).toContain(a);
      expect(c.every((v) => v >= 0)).toBe(true);
    }
    // a rand that always pushes negative still fills up
    expect(new Set(mathChoices(0, () => 0.1)).size).toBe(4);
  });

  it("paddle bounce keeps speed and angles with offset", () => {
    const mid = paddleBounce(50, 50, 20, 10, true);
    expect(mid.vx).toBeCloseTo(0);
    expect(mid.vy).toBeCloseTo(-10);
    const edge = paddleBounce(100, 50, 20, 10, false);
    expect(Math.hypot(edge.vx, edge.vy)).toBeCloseTo(10);
    expect(edge.vx).toBeGreaterThan(0);
    expect(edge.vy).toBeGreaterThan(0);
  });

  it("mallet hit pushes the puck out and reverses its approach", () => {
    const puck: Body = { x: 0, y: 15, vx: 0, vy: -5, r: 10 };
    const mallet: Body = { x: 0, y: 0, vx: 0, vy: 0, r: 10 };
    expect(hitMallet(puck, mallet)).toBe(true);
    expect(puck.y).toBeCloseTo(20);
    expect(puck.vy).toBeGreaterThan(0);
    const far: Body = { x: 0, y: 50, vx: 0, vy: 0, r: 10 };
    expect(hitMallet(far, mallet)).toBe(false);
  });

  it("caps speed and detects goals", () => {
    const b: Body = { x: 0, y: 0, vx: 30, vy: 40, r: 1 };
    capSpeed(b, 10);
    expect(Math.hypot(b.vx, b.vy)).toBeCloseTo(10);
    expect(inGoal(50, 100, 40)).toBe(true);
    expect(inGoal(75, 100, 40)).toBe(false);
  });
});

describe("dadu bohong", () => {
  const hands = [
    [1, 3, 3, 5, 6],
    [2, 3, 4, 4, 1],
  ];

  it("rolls sorted dice in range", () => {
    const d = rollDice(START_DICE);
    expect(d).toHaveLength(5);
    expect(d.every((v) => v >= 1 && v <= 6)).toBe(true);
    expect([...d].sort((a, b) => a - b)).toEqual(d);
  });

  it("counts ones as wild", () => {
    expect(countFace(hands, 3)).toBe(5);
    expect(countFace(hands, 6)).toBe(3);
  });

  it("validates raises", () => {
    expect(validRaise(null, { qty: 2, face: 4 }, 10)).toBe(true);
    expect(validRaise(null, { qty: 2, face: 1 }, 10)).toBe(false);
    expect(validRaise(null, { qty: 11, face: 4 }, 10)).toBe(false);
    expect(validRaise({ qty: 3, face: 4 }, { qty: 3, face: 5 }, 10)).toBe(true);
    expect(validRaise({ qty: 3, face: 4 }, { qty: 3, face: 4 }, 10)).toBe(false);
    expect(validRaise({ qty: 3, face: 4 }, { qty: 3, face: 2 }, 10)).toBe(false);
    expect(validRaise({ qty: 3, face: 6 }, { qty: 4, face: 2 }, 10)).toBe(true);
  });

  it("finds the smallest raise", () => {
    expect(minRaise(null, 10)).toEqual({ qty: 1, face: 2 });
    expect(minRaise({ qty: 3, face: 4 }, 10)).toEqual({ qty: 3, face: 5 });
    expect(minRaise({ qty: 3, face: 6 }, 10)).toEqual({ qty: 4, face: 2 });
    expect(minRaise({ qty: 10, face: 6 }, 10)).toBeNull();
  });

  it("resolves a challenge", () => {
    expect(resolveChallenge(hands, { qty: 5, face: 3 }, 0, 1)).toEqual({ count: 5, loser: 1 });
    expect(resolveChallenge(hands, { qty: 4, face: 6 }, 0, 1)).toEqual({ count: 3, loser: 0 });
  });

  it("skips players without dice", () => {
    expect(nextAlive([2, 0, 0, 3], 0)).toBe(3);
    expect(nextAlive([2, 0, 0, 3], 3)).toBe(0);
    expect(aliveCount([2, 0, 0, 3])).toBe(2);
  });
});

describe("manusia serigala peran tambahan", () => {
  it("witch save and poison", () => {
    expect(nightDeaths(2, null, false, null)).toEqual([2]);
    expect(nightDeaths(2, 2, false, null)).toEqual([]);
    expect(nightDeaths(2, null, true, null)).toEqual([]);
    expect(nightDeaths(2, null, true, 4)).toEqual([4]);
    expect(nightDeaths(2, null, false, 4)).toEqual([2, 4]);
    expect(nightDeaths(2, null, false, 2)).toEqual([2]);
    expect(nightDeaths(null, null, false, null)).toEqual([]);
  });

  it("assigns penyihir and pangeran when on", () => {
    const counts = { serigala: 2, peramal: true, pelindung: false, pemburu: false, penyihir: true, pangeran: true };
    const ps = assignRoles(Array.from({ length: 8 }, (_, i) => `P${i}`), counts, seq([0.3, 0.7, 0.1, 0.9, 0.5]));
    const roles = ps.map((p) => p.role);
    expect(roles.filter((r) => r === "penyihir")).toHaveLength(1);
    expect(roles.filter((r) => r === "pangeran")).toHaveLength(1);
    expect(roles.filter((r) => r === "serigala")).toHaveLength(2);
    expect(OPTIONAL_ROLES).toContain("penyihir");
  });

  it("old saved settings without the new roles still work", () => {
    const old = { serigala: 1, peramal: true, pelindung: true, pemburu: false };
    expect(countsOk(6, old)).toBe(true);
    expect(assignRoles(["a", "b", "c", "d", "e", "f"], old).some((p) => p.role === "penyihir")).toBe(false);
    expect(suggestedCounts(13).pangeran).toBe(true);
  });
});
