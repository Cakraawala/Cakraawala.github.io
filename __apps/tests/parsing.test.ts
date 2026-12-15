import { describe, expect, it } from "vitest";
import { detectDelimiter, inferType, numStats, parseCSV, toNumber } from "@/lib/csv";
import { grouped, parseBig } from "@/lib/baseConvert";
import { normalizePhone } from "@/lib/phone";
import { UNITS } from "@/lib/units";

describe("csv", () => {
  it("handles quotes, escaped quotes and newlines inside quotes", () => {
    const rows = parseCSV('nama,catatan\n"Budi","kata ""halo""\nbaris dua"\nSari,ok', ",");
    expect(rows).toEqual([
      ["nama", "catatan"],
      ["Budi", 'kata "halo"\nbaris dua'],
      ["Sari", "ok"],
    ]);
  });

  it("handles CRLF and skips blank lines", () => {
    expect(parseCSV("a;b\r\n1;2\r\n\r\n", ";")).toEqual([["a", "b"], ["1", "2"]]);
  });

  it("detects the delimiter", () => {
    expect(detectDelimiter("a;b;c\n1;2;3")).toBe(";");
    expect(detectDelimiter("a\tb\n1\t2")).toBe("\t");
    expect(detectDelimiter("a,b\n1,2")).toBe(",");
  });

  it("reads Indonesian and English number formats", () => {
    expect(toNumber("1.234.567,89")).toBeCloseTo(1234567.89);
    expect(toNumber("1,234,567.89")).toBeCloseTo(1234567.89);
    expect(toNumber("12,5")).toBe(12.5);
    expect(toNumber("Rp 18.000")).toBe(18000);
    expect(toNumber("abc")).toBeNull();
  });

  it("infers column types", () => {
    expect(inferType(["1", "2", "3,5", null])).toBe("number");
    expect(inferType(["2026-01-01", "2026-02-03"])).toBe("date");
    expect(inferType(["ya", "tidak"])).toBe("boolean");
    expect(inferType(["Jakarta", "Bandung"])).toBe("text");
  });

  it("computes stats", () => {
    const s = numStats([1, 2, 3, 4]);
    expect(s).toMatchObject({ min: 1, max: 4, sum: 10, mean: 2.5, median: 2.5 });
  });
});

describe("base converter", () => {
  it("is exact above 2^53", () => {
    expect(parseBig("9007199254740993", 10).toString()).toBe("9007199254740993");
    expect(parseBig("FFFFFFFFFFFFFFFF", 16).toString()).toBe("18446744073709551615");
    expect(parseBig("1010", 2).toString()).toBe("10");
  });

  it("groups digits from the right", () => {
    expect(grouped("101101", 4)).toBe("10 1101");
    expect(grouped("-1234567", 3, ".")).toBe("-1.234.567");
  });
});

describe("phone", () => {
  it("normalises Indonesian numbers to 62xxx", () => {
    expect(normalizePhone("0812-3456-7890")).toBe("6281234567890");
    expect(normalizePhone("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizePhone("81234567890")).toBe("6281234567890");
  });
});

describe("units", () => {
  const conv = (cat: keyof typeof UNITS, from: string, to: string, v: number) => {
    const f = UNITS[cat].find((u) => u.key === from)!;
    const t = UNITS[cat].find((u) => u.key === to)!;
    return t.fromBase(f.toBase(v));
  };
  it("temperature", () => {
    expect(conv("suhu", "c", "f", 100)).toBeCloseTo(212);
    expect(conv("suhu", "f", "c", 32)).toBeCloseTo(0);
    expect(conv("suhu", "c", "k", 0)).toBeCloseTo(273.15);
    expect(conv("suhu", "c", "r", 100)).toBeCloseTo(80);
  });
  it("length, weight, speed", () => {
    expect(conv("panjang", "mi", "m", 1)).toBeCloseTo(1609.344);
    expect(conv("berat", "kg", "ons", 1)).toBeCloseTo(10);
    expect(conv("berat", "lbs", "kg", 1)).toBeCloseTo(0.45359237);
    expect(conv("kecepatan", "kmh", "ms", 36)).toBeCloseTo(10);
  });
  it("round-trips every unit", () => {
    for (const list of Object.values(UNITS)) for (const u of list) expect(u.fromBase(u.toBase(123.456))).toBeCloseTo(123.456, 9);
  });
});
