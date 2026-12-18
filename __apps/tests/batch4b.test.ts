import { describe, expect, it } from "vitest";
import { answerHint } from "@/lib/party";
import { EMOJI_CATEGORIES, EMOJI_PUZZLES } from "@/data/games/tebak-emoji";
import { TEMPLATES, decodeShare, encodeShare, shortError, svgSize } from "@/lib/diagram";

describe("tebak emoji", () => {
  it("hint shows word count and initials, ignoring alternatives", () => {
    expect(answerHint("Nasi goreng")).toBe("2 kata: N___ G_____");
    expect(answerHint("Tokyo (atau Jepang)")).toBe("1 kata: T____");
    expect(answerHint("E.T.")).toBe("1 kata: E_");
  });

  it("puzzles are unique, categorized and clean", () => {
    const cats = new Set(EMOJI_CATEGORIES.map((c) => c.id));
    const seenE = new Set<string>();
    expect(EMOJI_PUZZLES.length).toBeGreaterThanOrEqual(150);
    for (const p of EMOJI_PUZZLES) {
      expect(cats.has(p.c)).toBe(true);
      expect(p.e.trim()).not.toBe("");
      expect(p.a.trim()).not.toBe("");
      expect(seenE.has(p.e), p.e).toBe(false);
      seenE.add(p.e);
      expect(p.a.includes("\u2014")).toBe(false);
    }
    for (const c of cats) expect(EMOJI_PUZZLES.filter((p) => p.c === c).length).toBeGreaterThanOrEqual(20);
  });
});

describe("editor diagram", () => {
  it("share link round-trips unicode", () => {
    for (const t of TEMPLATES) expect(decodeShare(encodeShare(t.code))).toBe(t.code);
    const s = "flowchart LR\n  A[Kopi ☕ é] --> B";
    const enc = encodeShare(s);
    expect(enc).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeShare(enc)).toBe(s);
    expect(decodeShare("%%%")).toBeNull();
  });

  it("reads svg size from viewBox", () => {
    expect(svgSize("0 0 320.5 200")).toEqual({ w: 321, h: 200 });
    expect(svgSize("-8 -8 100,50")).toEqual({ w: 100, h: 50 });
    expect(svgSize(null)).toEqual({ w: 800, h: 600 });
    expect(svgSize("0 0 0 0")).toEqual({ w: 800, h: 600 });
  });

  it("shortens errors", () => {
    expect(shortError("Parse error on line 2:\n\n...A --> \n---^\nExpecting X\nmore\nmore")).toBe("Parse error on line 2:\n...A -->\n---^\nExpecting X");
  });
});
