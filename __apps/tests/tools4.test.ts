import { describe, expect, it } from "vitest";
import { seeded } from "@/lib/random";
import { balanceBySkill, parseSkilled } from "@/lib/teams";
import { rankOptions } from "@/lib/decision";
import { firstRoundSlots, knockoutRounds, nextPow2, roundName, roundRobin, seedOrder, standings, gameKey } from "@/lib/bracket";
import { DEFAULT_BOARD, addCard, addColumn, moveCard, nudge, parseBoard, removeColumn } from "@/lib/kanban";
import { addDays, invoiceTotals, longDateId, nextInvoiceNo, rupiah } from "@/lib/invoice";

describe("tim per kemampuan", () => {
  it("parses names with optional skill", () => {
    expect(parseSkilled("Andi 5\nBudi, 2\nCitra\nandi 1\n\nDewi 9")).toEqual([
      { name: "Andi", skill: 5 },
      { name: "Budi", skill: 2 },
      { name: "Citra", skill: 3 },
      { name: "Dewi 9", skill: 3 },
    ]);
  });
  it("keeps sizes within one and totals close", () => {
    const people = parseSkilled("A 5\nB 5\nC 4\nD 4\nE 3\nF 2\nG 1\nH 1\nI 3");
    for (let seed = 1; seed <= 20; seed++) {
      const teams = balanceBySkill(people, 3, seeded(seed));
      const sizes = teams.map((t) => t.length);
      expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
      expect(teams.flat().length).toBe(9);
      const sums = teams.map((t) => t.reduce((s, p) => s + p.skill, 0));
      expect(Math.max(...sums) - Math.min(...sums)).toBeLessThanOrEqual(1);
    }
  });
});

describe("matriks keputusan", () => {
  it("weights and ranks options, ties share a rank", () => {
    const r = rankOptions(
      [
        { name: "harga", weight: 3 },
        { name: "mutu", weight: 1 },
      ],
      [
        { name: "A", scores: [10, 0] },
        { name: "B", scores: [0, 10] },
        { name: "C", scores: [10, 0] },
      ],
    );
    expect(r.map((x) => [x.name, x.rank, Math.round(x.percent)])).toEqual([
      ["A", 1, 75],
      ["C", 1, 75],
      ["B", 3, 25],
    ]);
  });
});

describe("bagan turnamen", () => {
  it("seed order keeps top seeds apart", () => {
    expect(seedOrder(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6]);
    expect(nextPow2(5)).toBe(8);
  });
  it("byes go to top seeds and never face each other", () => {
    const slots = firstRoundSlots(["A", "B", "C", "D", "E", "F"]);
    expect(slots.length).toBe(8);
    for (let i = 0; i < 8; i += 2) expect(slots[i] === null && slots[i + 1] === null).toBe(false);
    const r = knockoutRounds(slots, {});
    expect(r.length).toBe(3);
    expect(r[0].filter((m) => m.bye).map((m) => m.winner).sort()).toEqual(["A", "B"]);
  });
  it("advances picks and drops stale ones", () => {
    const slots = firstRoundSlots(["A", "B", "C", "D"]); // A-D, B-C
    let r = knockoutRounds(slots, { "0-0": "A", "0-1": "C", "1-0": "C" });
    expect(r[1][0]).toMatchObject({ a: "A", b: "C", winner: "C" });
    r = knockoutRounds(slots, { "0-0": "A", "0-1": "B", "1-0": "C" });
    expect(r[1][0].winner).toBeNull();
    expect(roundName(0, 3)).toBe("Perempat final");
    expect(roundName(1, 3)).toBe("Semifinal");
    expect(roundName(2, 3)).toBe("Final");
    expect(roundName(0, 5)).toBe("Babak 32 besar");
  });
  it("round robin: everyone meets once", () => {
    const names = ["A", "B", "C", "D", "E"];
    const sched = roundRobin(names);
    const pairs = sched.flat().map(([a, b]) => [a, b].sort().join(""));
    expect(pairs.length).toBe(10);
    expect(new Set(pairs).size).toBe(10);
    for (const r of sched) expect(new Set(r.flat()).size).toBe(r.flat().length);
  });
  it("standings: points, goal difference", () => {
    const names = ["A", "B", "C"];
    const sched = roundRobin(names);
    const scores: Record<string, { a: number; b: number }> = {};
    for (const [a, b] of sched.flat()) {
      const w = [a, b].includes("A") ? (a === "A" ? { a: 2, b: 0 } : { a: 0, b: 2 }) : { a: 1, b: 1 };
      scores[gameKey(a, b)] = w;
    }
    const t = standings(names, sched, scores);
    expect(t[0]).toMatchObject({ name: "A", points: 6, won: 2, gf: 4, ga: 0 });
    expect(t[1].points).toBe(1);
  });
});

describe("kanban", () => {
  it("adds, moves and nudges cards", () => {
    let b = addCard(DEFAULT_BOARD, "todo", "Satu");
    b = addCard(b, "todo", "Dua");
    b = addCard(b, "todo", "  ");
    expect(b.columns[0].cards.map((c) => c.title)).toEqual(["Satu", "Dua"]);
    const id = b.columns[0].cards[1].id;
    b = nudge(b, id, "up");
    expect(b.columns[0].cards[0].id).toBe(id);
    b = nudge(b, id, "left");
    expect(b.columns[0].cards[0].id).toBe(id);
    b = nudge(b, id, "right");
    expect(b.columns[1].cards.map((c) => c.id)).toEqual([id]);
    b = moveCard(b, id, 2, 99);
    expect(b.columns[2].cards.length).toBe(1);
    expect(b.columns[1].cards.length).toBe(0);
  });
  it("only removes empty columns", () => {
    const b = addCard(addColumn(DEFAULT_BOARD, "Nanti"), "todo", "x");
    expect(removeColumn(b, "todo").columns.length).toBe(4);
    expect(removeColumn(b, b.columns[3].id).columns.length).toBe(3);
  });
  it("import validates and sanitises", () => {
    expect(parseBoard("bukan json")).toBeNull();
    expect(parseBoard('{"columns":[]}')).toBeNull();
    const b = parseBoard('{"columns":[{"title":"A","cards":[{"title":"t","label":"ungu"}]}]}');
    expect(b?.columns[0].cards[0]).toMatchObject({ title: "t", label: "none", note: "" });
  });
});

describe("invoice", () => {
  it("totals with percent discount, tax, other and down payment", () => {
    const t = invoiceTotals(
      [
        { desc: "a", qty: 2, price: 150_000 },
        { desc: "b", qty: 1.5, price: 99_999 },
      ],
      { discountType: "persen", discount: 10, taxRate: 11, other: 20_000, paid: 100_000 },
    );
    expect(t.lines).toEqual([300_000, 149_999]);
    expect(t.subtotal).toBe(449_999);
    expect(t.discount).toBe(45_000);
    expect(t.base).toBe(404_999);
    expect(t.tax).toBe(44_550);
    expect(t.total).toBe(404_999 + 44_550 + 20_000);
    expect(t.due).toBe(t.total - 100_000);
  });
  it("discount and paid never exceed limits", () => {
    const t = invoiceTotals([{ desc: "a", qty: 1, price: 1000 }], { discountType: "nominal", discount: 5000, taxRate: 0, other: 0, paid: 9999 });
    expect(t.discount).toBe(1000);
    expect(t.total).toBe(0);
    expect(t.due).toBe(0);
  });
  it("numbering, dates and rupiah", () => {
    expect(nextInvoiceNo("INV/2026/009")).toBe("INV/2026/010");
    expect(nextInvoiceNo("INV-99-A")).toBe("INV-100-A");
    expect(nextInvoiceNo("")).toBe("INV-001");
    expect(addDays("2026-12-25", 14)).toBe("2027-01-08");
    expect(longDateId("2026-02-03")).toBe("3 Februari 2026");
    expect(rupiah(1234567)).toBe("Rp1.234.567");
  });
});
