import { describe, expect, it } from "vitest";
import { seeded } from "@/lib/random";
import { addPoints, clipWords, joinStory, liarRound, pairUp, parsePlayers, pickDebaters, placeBlind, ranked, sentenceVotes, trustScore } from "@/lib/party";
import { CERITA_AWAL, DEBAT, DUA_JUJUR_TOPIK, KALIMAT, LIMA_DETIK, MISI_AKSI, MISI_KATA, MISI_PANCING, RANKING } from "@/data/games/party-teks";

describe("party helpers", () => {
  it("parsePlayers trims, dedupes and caps", () => {
    expect(parsePlayers(" A, B\nA,,C ", 2)).toEqual(["A", "B"]);
  });
  it("addPoints and ranked", () => {
    const s = addPoints({ A: 1 }, { A: 2, B: 3 });
    expect(s).toEqual({ A: 3, B: 3 });
    expect(ranked({ B: 1, A: 1, C: 5 }).map(([n]) => n)).toEqual(["C", "A", "B"]);
  });
});

describe("percaya atau khianat", () => {
  it("payoff matrix", () => {
    expect(trustScore("percaya", "percaya")).toEqual([3, 3]);
    expect(trustScore("khianat", "percaya")).toEqual([5, 0]);
    expect(trustScore("percaya", "khianat")).toEqual([0, 5]);
    expect(trustScore("khianat", "khianat")).toEqual([1, 1]);
  });
  it("pairs everyone once, odd player rests and rotation is fair", () => {
    const players = ["A", "B", "C", "D", "E"];
    const rested: Record<string, number> = {};
    for (let r = 0; r < 5; r++) {
      const { pairs, rest } = pairUp(players, rested, seeded(r + 1));
      expect(pairs.length).toBe(2);
      expect(new Set([...pairs.flat(), rest]).size).toBe(5);
      rested[rest!] = (rested[rest!] ?? 0) + 1;
    }
    expect(Object.values(rested).every((n) => n === 1)).toBe(true);
    expect(pairUp(["A", "B", "C", "D"]).rest).toBeNull();
  });
});

describe("dua jujur satu bohong", () => {
  it("guessers score on the lie, teller scores per fooled", () => {
    expect(liarRound("T", 2, { A: 2, B: 0, C: 1, T: 2 })).toEqual({ T: 2, A: 1 });
  });
});

describe("lanjutkan kalimat", () => {
  it("counts votes and ignores self votes", () => {
    const answers = [
      { author: "A", text: "x" },
      { author: "B", text: "y" },
      { author: "C", text: "z" },
    ];
    const r = sentenceVotes(answers, { A: 1, B: 1, C: 2, D: 0 });
    expect(r.votes).toEqual([1, 1, 0]);
    expect(r.gains).toEqual({ A: 1, B: 1, C: 0 });
  });
});

describe("adu debat", () => {
  it("picks two different players, least played first", () => {
    for (let i = 0; i < 20; i++) {
      const { pro, kontra } = pickDebaters(["A", "B", "C", "D"], { A: 3, B: 3 }, seeded(i + 1));
      expect(pro).not.toBe(kontra);
      expect(new Set([pro, kontra])).toEqual(new Set(["C", "D"]));
    }
  });
});

describe("cerita sambung", () => {
  it("clips words and capitalises after full stops", () => {
    expect(clipWords("  satu  dua tiga empat ", 3)).toBe("satu dua tiga");
    expect(joinStory(["kucing itu", "lari .", "lalu", "tidur"])).toBe("Kucing itu lari. Lalu tidur");
  });
});

describe("ranking buta", () => {
  it("never overwrites a filled slot", () => {
    const s = placeBlind([null, "x", null, null, null], 1, "y");
    expect(s[1]).toBe("x");
    expect(placeBlind(s, 0, "y")[0]).toBe("y");
  });
});

describe("party content", () => {
  const all = { MISI_KATA, MISI_AKSI, MISI_PANCING, LIMA_DETIK, KALIMAT, CERITA_AWAL, DEBAT, DUA_JUJUR_TOPIK, RANKING };
  it("has enough unique items and no em dash", () => {
    for (const [name, list] of Object.entries(all)) {
      expect(list.length, name).toBeGreaterThanOrEqual(10);
      expect(new Set(list).size, name).toBe(list.length);
      for (const l of list) expect(l.includes("\u2014"), `${name}: ${l}`).toBe(false);
    }
    expect(LIMA_DETIK.length).toBeGreaterThanOrEqual(100);
  });
  it("ranking themes have exactly 5 unique items", () => {
    for (const l of RANKING) {
      const [, ...items] = l.split("|").map((x) => x.trim());
      expect(items.length, l).toBe(5);
      expect(new Set(items).size, l).toBe(5);
    }
  });
  it("every sentence prompt has one blank", () => {
    for (const k of KALIMAT) expect(k.split("___").length, k).toBe(2);
  });
});
