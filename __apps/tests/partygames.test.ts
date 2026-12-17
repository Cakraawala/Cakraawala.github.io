import { describe, expect, it } from "vitest";
import { seeded } from "@/lib/random";
import { assignRoles, countsOk, kill, nightVictim, suggestedCounts, suggestedWolves, winner } from "@/lib/serigala";
import { readTilt } from "@/lib/tilt";
import { TABOO_CARDS } from "@/data/games/kata-terlarang";
import { CHARADE_WORDS } from "@/data/games/tebak-gaya";

describe("manusia serigala", () => {
  const names = Array.from({ length: 9 }, (_, i) => `P${i + 1}`);
  it("suggests a playable setup for 6-15 players", () => {
    expect(suggestedWolves(6)).toBe(1);
    expect(suggestedWolves(12)).toBe(3);
    for (let n = 6; n <= 15; n++) expect(countsOk(n, suggestedCounts(n))).toBe(true);
    expect(countsOk(6, { serigala: 3, peramal: true, pelindung: false, pemburu: false })).toBe(false);
    expect(countsOk(5, suggestedCounts(5))).toBe(false);
  });
  it("deals exactly the chosen roles", () => {
    const ps = assignRoles(names, suggestedCounts(9), seeded(1));
    const count = (r: string) => ps.filter((p) => p.role === r).length;
    expect(count("serigala")).toBe(2);
    expect(count("peramal")).toBe(1);
    expect(count("pelindung")).toBe(1);
    expect(count("pemburu")).toBe(1);
    expect(count("warga")).toBe(4);
    expect(ps.map((p) => p.name)).toEqual(names);
  });
  it("protection saves the target", () => {
    expect(nightVictim(3, 3)).toBeNull();
    expect(nightVictim(3, 4)).toBe(3);
    expect(nightVictim(null, 4)).toBeNull();
  });
  it("decides the winner", () => {
    let ps = assignRoles(names.slice(0, 6), { serigala: 1, peramal: true, pelindung: false, pemburu: false }, seeded(2));
    expect(winner(ps)).toBeNull();
    const wolf = ps.findIndex((p) => p.role === "serigala");
    expect(winner(kill(ps, wolf))).toBe("warga");
    // kill villagers until the wolf equals the rest
    for (let i = 0; i < ps.length && winner(ps) === null; i++) if (i !== wolf) ps = kill(ps, i);
    expect(winner(ps)).toBe("serigala");
    expect(ps.filter((p) => p.alive)).toHaveLength(2);
  });
});

describe("tebak gaya tilt", () => {
  it("fires once per tilt and re-arms when upright", () => {
    let s = readTilt(0, true, false);
    expect(s.action).toBeNull();
    s = readTilt(-8, s.armed, false);
    expect(s.action).toBe("benar");
    s = readTilt(-9, s.armed, false);
    expect(s.action).toBeNull();
    s = readTilt(1, s.armed, false);
    expect(s.armed).toBe(true);
    expect(readTilt(8, true, false).action).toBe("lewat");
    expect(readTilt(8, true, true).action).toBe("benar");
  });
});

describe("party game data", () => {
  it("Kata Terlarang cards have 5 distinct forbidden words, none equal to the word", () => {
    expect(TABOO_CARDS.length).toBeGreaterThanOrEqual(200);
    for (const c of TABOO_CARDS) {
      expect(c.taboo, c.word).toHaveLength(5);
      expect(new Set(c.taboo.map((t) => t.toLowerCase())).size, c.word).toBe(5);
      expect(c.taboo.map((t) => t.toLowerCase())).not.toContain(c.word.toLowerCase());
    }
    const words = TABOO_CARDS.map((c) => c.word.toLowerCase());
    expect(new Set(words).size).toBe(words.length);
  });
  it("Tebak Gaya words are unique and not empty", () => {
    expect(CHARADE_WORDS.length).toBeGreaterThanOrEqual(250);
    const w = CHARADE_WORDS.map((x) => x.word.toLowerCase());
    expect(w.every(Boolean)).toBe(true);
    expect(new Set(w).size).toBe(w.length);
  });
});
