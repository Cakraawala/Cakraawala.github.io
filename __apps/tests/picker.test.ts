import { describe, expect, it } from "vitest";
import { seeded } from "@/lib/random";
import { parseOptions, randomInts, sliceAt, wheelRotation } from "@/lib/picker";

const rng = seeded(42);
const randInt = (k: number) => Math.floor(rng() * k);

describe("spin wheel", () => {
  it("always stops on the chosen slice and keeps spinning forward", () => {
    let rot = 0;
    for (const n of [2, 3, 6, 13, 60]) {
      for (let i = 0; i < n; i++) {
        for (const jitter of [0, 0.5, 0.999]) {
          const next = wheelRotation(rot, i, n, 6, jitter);
          expect(next).toBeGreaterThan(rot + 360);
          expect(sliceAt(next, n)).toBe(i);
          rot = next;
        }
      }
    }
  });
});

describe("random numbers", () => {
  it("stays in range and respects unique", () => {
    const r = randomInts(1, 10, 10, true, randInt);
    expect([...r].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(randomInts(1, 5, 50, true, randInt)).toHaveLength(5);
    const big = randomInts(1, 1_000_000, 20, true, randInt);
    expect(new Set(big).size).toBe(20);
    for (const x of randomInts(-3, 3, 200, false, randInt)) {
      expect(x).toBeGreaterThanOrEqual(-3);
      expect(x).toBeLessThanOrEqual(3);
    }
  });
  it("handles swapped bounds and bad input", () => {
    expect(randomInts(10, 1, 3, true, randInt).every((x) => x >= 1 && x <= 10)).toBe(true);
    expect(randomInts(NaN, 5, 3, true, randInt)).toEqual([]);
    expect(randomInts(1, 5, 0, false, randInt)).toEqual([]);
  });
});

describe("wheel options", () => {
  it("drops blank lines and caps the list", () => {
    expect(parseOptions(" a \n\n b\n")).toEqual(["a", "b"]);
    expect(parseOptions(Array.from({ length: 80 }, (_, i) => `x${i}`).join("\n"))).toHaveLength(60);
  });
});
