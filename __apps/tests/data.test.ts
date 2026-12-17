import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { TOOLS, READY_TOOLS, audienceOf, newToolsByAudience, playersLabel } from "@/data/tools";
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

describe("player labels", () => {
  it("every game says how many can play", () => {
    for (const t of TOOLS.filter((x) => x.group === "games")) {
      expect(t.players, t.label).toBeDefined();
      const [a, b] = t.players!;
      expect(a).toBeGreaterThanOrEqual(1);
      if (b !== null) expect(b).toBeGreaterThanOrEqual(a);
    }
  });
  it("formats solo, ranges and open-ended counts", () => {
    const g = (players: [number, number | null]) => playersLabel({ ...TOOLS[0], players });
    expect(g([1, 1])).toBe("Main sendiri");
    expect(g([3, 12])).toBe("3-12 pemain");
    expect(g([2, null])).toBe("2+ pemain");
    expect(playersLabel(TOOLS.find((t) => t.group === "dev")!)).toBeNull();
  });
});

describe("new tools highlight", () => {
  const now = Date.parse("2026-12-18");
  const list = newToolsByAudience(READY_TOOLS, now);
  it("puts general tools before specific ones, newest first within a level", () => {
    for (let i = 1; i < list.length; i++) {
      const a = audienceOf(list[i - 1]);
      const b = audienceOf(list[i]);
      expect(a).toBeLessThanOrEqual(b);
      if (a === b) expect(list[i - 1].addedAt! >= list[i].addedAt!).toBe(true);
    }
  });
  it("developer tools land after everyday ones", () => {
    const first = list.findIndex((t) => t.group === "dev");
    expect(list.slice(first).every((t) => audienceOf(t) >= 2)).toBe(true);
    expect(audienceOf(list[0])).toBe(1);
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

  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
  const perCategory = (xs: readonly { category: string }[]) =>
    Object.values(xs.reduce<Record<string, number>>((m, x) => ({ ...m, [x.category]: (m[x.category] ?? 0) + 1 }), {}));

  it("card games: no duplicate text, every category has at least 20 cards", () => {
    expect(new Set(QUESTIONS.map((x) => norm(x.q))).size).toBe(QUESTIONS.length);
    expect(new Set(WYR.map((x) => norm(x.a + "|" + x.b))).size).toBe(WYR.length);
    for (const n of [...perCategory(QUESTIONS), ...perCategory(WYR)]) expect(n).toBeGreaterThanOrEqual(20);
  });

  it("counts in tool descriptions match the datasets", () => {
    const desc = (slug: string) => TOOLS.find((t) => t.href === `/tools/${slug}`)!.desc;
    const cats = (xs: readonly { category: string }[]) => new Set(xs.map((x) => x.category)).size;
    expect(desc("random-question")).toContain(`${QUESTIONS.length} pertanyaan dalam ${cats(QUESTIONS)} kategori`);
    expect(desc("would-you-rather")).toContain(`${WYR.length} dilema dalam ${cats(WYR)} kategori`);
    expect(desc("siapa-mata-mata")).toContain(`${LOCATIONS.length} lokasi`);
  });

  it("spy locations: unique ids and names, at least 7 distinct roles each", () => {
    expect(new Set(LOCATIONS.map((l) => l.id)).size).toBe(LOCATIONS.length);
    expect(new Set(LOCATIONS.map((l) => norm(l.name))).size).toBe(LOCATIONS.length);
    for (const l of LOCATIONS) {
      expect(l.roles.length).toBeGreaterThanOrEqual(7);
      expect(new Set(l.roles).size).toBe(l.roles.length);
    }
  });
});
