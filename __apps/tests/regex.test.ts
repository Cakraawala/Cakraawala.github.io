import { describe, expect, it } from "vitest";
import { explain, findMatches, PRESETS } from "@/lib/regex";

const tokens = (p: string) => explain(p).map((x) => x.token);

describe("regex explain", () => {
  it("splits escapes, classes, groups and quantifiers", () => {
    expect(tokens(String.raw`^\d{3}-[a-z]+$`)).toEqual(["^", String.raw`\d{3}`, "-", "[a-z]+", "$"]);
    expect(explain(String.raw`\d{3}`)[0].desc).toBe("satu digit 0-9, tepat 3 kali");
    expect(explain("[^0-9]")[0].desc).toBe("satu karakter SELAIN: 0 sampai 9");
    expect(explain("a+?")[0].desc).toContain("lazy");
  });
  it("a quantifier only binds to the last literal character", () => {
    expect(tokens("abc+")).toEqual(["ab", "c+"]);
  });
  it("groups track depth and kinds", () => {
    const p = explain("(?<jam>\\d{2})(?:x|y)(?=z)");
    expect(p[0].desc).toBe('mulai grup tangkap bernama "jam"');
    expect(p[1].depth).toBe(1);
    expect(p.find((x) => x.token === "(?:")!.desc).toContain("tidak ditangkap");
    expect(p.find((x) => x.token === "|")!.desc).toBe("ATAU");
    expect(p.find((x) => x.token === "(?=")!.desc).toContain("harus diikuti");
  });
  it("backreferences and unicode properties", () => {
    expect(explain(String.raw`(\w+)\s\1`).at(-1)!.desc).toBe("ulangi teks yang sama dengan grup 1");
    expect(explain(String.raw`\p{L}`)[0].desc).toContain("Unicode L");
  });
  it("does not crash on unbalanced input", () => {
    expect(() => explain("(a[b")).not.toThrow();
    expect(() => explain("\\")).not.toThrow();
  });
});

describe("matches", () => {
  it("finds all with groups, handles empty matches", () => {
    const m = findMatches("(?<h>\\d{2}):(\\d{2})", "g", "09:30 dan 12:00");
    expect(m.map((x) => x.text)).toEqual(["09:30", "12:00"]);
    expect(m[1].named.h).toBe("12");
    expect(m[0].groups).toEqual(["09", "30"]);
    expect(findMatches("x*", "g", "ab")).toHaveLength(3);
    expect(findMatches("\\d", "", "1 2 3")).toHaveLength(1);
  });
  it("every preset is valid and matches its sample", () => {
    for (const p of PRESETS) expect(findMatches(p.pattern, p.flags, p.sample).length, p.label).toBeGreaterThan(0);
  });
});
