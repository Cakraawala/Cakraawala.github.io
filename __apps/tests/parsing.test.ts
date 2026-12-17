import { checkBarcode, contrast, darkOnLight, escapeWifi, gs1Check, normalizeUrl, parseScan, vcardPayload, waPayload, wifiPayload } from "@/lib/qr";
import { describe, expect, it } from "vitest";
import { detectDelimiter, inferType, numStats, parseCSV, toNumber } from "@/lib/csv";
import { grouped, parseBig } from "@/lib/baseConvert";
import { normalizePhone } from "@/lib/phone";
import { UNITS } from "@/lib/units";
import { asTimestamp, detect, flatten, formatPath, get, parsePayload } from "@/lib/webhook";
import { WEBHOOK_SAMPLES } from "@/data/webhook-samples";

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

describe("qr payloads", () => {
  it("builds and escapes WiFi payloads", () => {
    expect(escapeWifi('a;b,c:d"e\\f')).toBe('a\\;b\\,c\\:d\\"e\\\\f');
    expect(wifiPayload({ ssid: "Warung;Kopi", password: "rahasia123", auth: "WPA", hidden: false })).toBe("WIFI:T:WPA;S:Warung\\;Kopi;P:rahasia123;;");
    expect(wifiPayload({ ssid: "Tamu", password: "x", auth: "nopass", hidden: true })).toBe("WIFI:T:nopass;S:Tamu;H:true;;");
  });

  it("WiFi payload survives a round trip through the scanner parser", () => {
    const w = { ssid: 'Kos "Melati"; Lt 2', password: "a:b;c\\d", auth: "WPA" as const, hidden: true };
    expect(parseScan(wifiPayload(w))).toEqual({ kind: "wifi", ssid: w.ssid, password: w.password, auth: "WPA", hidden: true });
  });

  it("builds vCard with CRLF and international phone", () => {
    const v = vcardPayload({ name: "Budi, S.Kom", phone: "0812-3456-7890", email: "budi@contoh.id", org: "", title: "", url: "" });
    expect(v.split("\r\n")).toContain("TEL;TYPE=CELL:+6281234567890");
    expect(v).toContain("FN:Budi\\, S.Kom");
    expect(v).not.toContain("ORG:");
    expect(parseScan(v)).toEqual({ kind: "vcard", name: "Budi, S.Kom", phone: "+6281234567890", email: "budi@contoh.id" });
  });

  it("builds WhatsApp links and URLs", () => {
    expect(waPayload("0812 3456 7890", "Halo, mau pesan")).toBe("https://wa.me/6281234567890?text=Halo%2C%20mau%20pesan");
    expect(waPayload("+62 812", "")).toBe("https://wa.me/62812");
    expect(normalizeUrl("tokoku.com/menu")).toBe("https://tokoku.com/menu");
    expect(normalizeUrl("mailto:a@b.c")).toBe("mailto:a@b.c");
  });

  it("recognises scanned content", () => {
    expect(parseScan("https://wa.me/628123?text=Halo%20kak")).toMatchObject({ kind: "wa", phone: "628123", text: "Halo kak" });
    expect(parseScan("https://cakraawala.github.io").kind).toBe("url");
    expect(parseScan("tel:+62812").kind).toBe("tel");
    expect(parseScan("halo dunia")).toEqual({ kind: "text", text: "halo dunia" });
  });
});

describe("barcodes", () => {
  it("computes GS1 check digits", () => {
    expect(gs1Check("899999910001")).toBe(8); // 8999999100018 (sum 122)
    expect(gs1Check("400638133393")).toBe(1); // 4006381333931 (known valid EAN)
    expect(gs1Check("9638507")).toBe(4); // EAN-8 96385074
  });

  it("adds a missing check digit and rejects a wrong one", () => {
    expect(checkBarcode("EAN13", "400638133393")).toEqual({ value: "4006381333931", added: true });
    expect(checkBarcode("EAN13", "4006381333931")).toEqual({ value: "4006381333931" });
    expect(checkBarcode("EAN13", "4006381333932")).toEqual({ error: "Digit terakhir (cek) seharusnya 1, bukan 2." });
    expect(checkBarcode("EAN8", "96385074")).toEqual({ value: "96385074" });
    expect("error" in checkBarcode("UPC", "12345")).toBe(true);
    expect("error" in checkBarcode("EAN13", "12ab")).toBe(true);
  });

  it("CODE128 takes printable ASCII only", () => {
    expect(checkBarcode("CODE128", "INV-2026/001")).toEqual({ value: "INV-2026/001" });
    expect("error" in checkBarcode("CODE128", "café")).toBe(true);
  });

  it("checks QR colour contrast", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#888888")).toBeLessThan(1.5);
    expect(darkOnLight("#111111", "#ffffff")).toBe(true);
    expect(darkOnLight("#ffffff", "#111111")).toBe(false);
  });
});

describe("webhook", () => {
  const segs = ["entry", 0, "changes", 0, "value", "messages", 0, "text", "body"];
  it("paths in each style", () => {
    expect(formatPath(segs, "js")).toBe("data.entry[0].changes[0].value.messages[0].text.body");
    expect(formatPath(segs, "php")).toBe("$data['entry'][0]['changes'][0]['value']['messages'][0]['text']['body']");
    expect(formatPath(segs, "laravel")).toBe("$request->input('entry.0.changes.0.value.messages.0.text.body')");
    expect(formatPath(["d-e", 1], "python")).toBe('data["d-e"][1]');
    expect(formatPath(["d-e"], "js")).toBe('data["d-e"]');
    expect(formatPath(["a"], "jsonpath")).toBe("$.a");
  });
  it("parses json and form-urlencoded", () => {
    expect(parsePayload('{"a":1}')).toEqual({ value: { a: 1 }, format: "json" });
    expect(parsePayload("a=1&b=2&a=3")).toEqual({ value: { a: ["1", "3"], b: "2" }, format: "form" });
    expect("error" in parsePayload("{oops")).toBe(true);
  });
  it("recognises every sample and finds real values", () => {
    const names = WEBHOOK_SAMPLES.map((s) => detect(s.body as never)?.name);
    expect(names.every(Boolean)).toBe(true);
    const wa = WEBHOOK_SAMPLES[0].body as never;
    const d = detect(wa)!;
    expect(get(wa, d.fields.find((f) => f.label === "Isi pesan")!.segs)).toBe("Halo, kopi susu masih ada?");
    const btn = WEBHOOK_SAMPLES[1].body as never;
    expect(get(btn, detect(btn)!.fields.find((f) => f.label.startsWith("ID tombol"))!.segs)).toBe("konfirmasi_ya");
    expect(detect({ hello: 1 })).toBeNull();
  });
  it("flatten and timestamps", () => {
    expect(flatten({ a: [1, { b: null }], c: {} }).map((l) => l.segs.join("."))).toEqual(["a.0", "a.1.b", "c"]);
    expect(asTimestamp("1765861200")?.toISOString()).toBe("2025-12-16T05:00:00.000Z");
    expect(asTimestamp(1765861200000)).not.toBeNull();
    expect(asTimestamp(12345)).toBeNull();
    expect(asTimestamp("0812345678")).toBeNull();
  });
});
