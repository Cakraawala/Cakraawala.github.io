import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { TOOLS, READY_TOOLS } from "@/data/tools";
import { groupOf } from "@/lib/undercover";
import { DATA as WYR } from "@/data/games/would-you-rather";
import { DATA as QUESTIONS } from "@/data/games/random-question";
import { LOCATIONS } from "@/data/games/spy-locations";

const root = path.resolve(__dirname, "..");
const readJson = (p: string) => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));

describe("tool registry", () => {
  it("hrefs are unique", () => {
    expect(new Set(TOOLS.map((t) => t.href)).size).toBe(TOOLS.length);
  });

  it.each(READY_TOOLS.map((t) => [t.href.replace("/tools/", "")]))("%s has page, metadata layout and share image", (slug) => {
    expect(fs.existsSync(path.join(root, "app/tools", slug, "page.tsx"))).toBe(true);
    expect(fs.existsSync(path.join(root, "app/tools", slug, "layout.tsx"))).toBe(true);
    expect(fs.existsSync(path.join(root, "public/og", `${slug}.png`))).toBe(true);
  });

  it("descriptions avoid emoji and exclamation marks", () => {
    for (const t of TOOLS) {
      expect(t.desc).not.toMatch(/[\u{1F300}-\u{1FAFF}☀-➿]/u);
      expect(t.desc).not.toContain("!");
    }
  });
});

describe("datasets", () => {
  it("undercover: unique ids, no duplicate pairs, every category grouped", () => {
    const words: { id: number; penduduk: string; undercover: string; kategori: string }[] = readJson("public/undercover.json").undercover;
    expect(new Set(words.map((w) => w.id)).size).toBe(words.length);
    const pairs = words.map((w) => [w.penduduk, w.undercover].map((x) => x.toLowerCase().trim()).sort().join("|"));
    expect(new Set(pairs).size).toBe(pairs.length);
    for (const w of words) expect(groupOf(w.kategori)).not.toBe("Lainnya");
  });

  it("truth or dare: unique per type + id", () => {
    const d = readJson("public/truth_or_dare.json");
    const keys = [...d.truths, ...d.dares].map((x: { type: string; id: number }) => `${x.type}-${x.id}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("card games: unique ids", () => {
    expect(new Set(WYR.map((x) => x.id)).size).toBe(WYR.length);
    expect(new Set(QUESTIONS.map((x) => x.id)).size).toBe(QUESTIONS.length);
  });

  it("spy locations have at least 7 roles each", () => {
    for (const l of LOCATIONS) expect(l.roles.length).toBeGreaterThanOrEqual(7);
  });
});
