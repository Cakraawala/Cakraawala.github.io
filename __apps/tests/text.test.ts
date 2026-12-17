import { describe, expect, it } from "vitest";
import { seeded } from "@/lib/random";
import { emailProblem, emailSuggestion, extractEmails, inspectChars, invisibleCount, lineOp, lorem, reverseText, slugify, stats, tidy, toCase, topWords } from "@/lib/text";
import { MAX_EDITS, canonicalJson, diffArrays, diffLines, diffWords, jsonChanges, summary } from "@/lib/diff";

describe("text stats", () => {
  it("counts words, sentences, paragraphs, lines", () => {
    const s = stats("Halo dunia. Apa kabar?\n\nBaris  kedua - ok");
    expect(s.words).toBe(7);
    expect(s.sentences).toBe(3);
    expect(s.paragraphs).toBe(2);
    expect(s.lines).toBe(3);
  });
  it("counts an emoji as one character", () => {
    expect(stats("a👍🏽b").chars).toBe(3);
    expect(stats("").words).toBe(0);
  });
  it("top words ignores short words and case", () => {
    expect(topWords("Kopi kopi KOPI teh di")[0]).toEqual(["kopi", 3]);
  });
});

describe("case", () => {
  it("identifier styles", () => {
    expect(toCase("harga jual produk", "camel")).toBe("hargaJualProduk");
    expect(toCase("hargaJualProduk", "snake")).toBe("harga_jual_produk");
    expect(toCase("XMLHttpRequest", "kebab")).toBe("xml-http-request");
    expect(toCase("user id", "constant")).toBe("USER_ID");
    expect(toCase("a b\nc d", "pascal")).toBe("AB\nCD");
  });
  it("title keeps small words lowercase except the first", () => {
    expect(toCase("di balik layar judi dan trik", "title")).toBe("Di Balik Layar Judi dan Trik");
  });
  it("sentence case", () => {
    expect(toCase("HALO SEMUA. APA KABAR?", "sentence")).toBe("Halo semua. Apa kabar?");
  });
});

describe("slug, lines, tidy", () => {
  it("slugify", () => {
    expect(slugify("Harga Kopi Susu Rp15.000!")).toBe("harga-kopi-susu-rp15000");
    expect(slugify("  Café Ñandú  ", "_")).toBe("cafe_nandu");
  });
  it("line operations", () => {
    expect(lineOp("b\na\nB\na", "unique")).toBe("b\na\nB");
    expect(lineOp("b\na\nB\na", "uniqueCi")).toBe("b\na");
    expect(lineOp("item 10\nitem 2\nitem 1", "sortAsc")).toBe("item 1\nitem 2\nitem 10");
    expect(lineOp("a\n\n b \n", "removeEmpty")).toBe("a\n b ");
    expect(lineOp("x\ny\nx", "dupesOnly")).toBe("x (2x)");
    const r = seeded(1);
    expect(lineOp("1\n2\n3\n4", "shuffle", r).split("\n").sort()).toEqual(["1", "2", "3", "4"]);
  });
  it("tidy", () => {
    expect(tidy("a   b \n\n\n\nc", "spaces")).toBe("a b\n\nc");
    expect(tidy("baris satu yang ter-\npotong di sini\n\nparagraf dua", "joinLines")).toBe("baris satu yang terpotong di sini\n\nparagraf dua");
    expect(tidy("<p>Halo &amp; <b>dunia</b></p>", "stripHtml")).toBe("Halo & dunia");
    expect(tidy("“kutip” \u2014 ok…", "quotes")).toBe('"kutip" - ok...');
    expect(tidy("a\u200bb\ufeff", "invisible")).toBe("ab");
  });
  it("reverse keeps emoji intact", () => {
    expect(reverseText("ab👍🏽")).toBe("👍🏽ba");
  });
  it("lorem starts classic and is deterministic", () => {
    const a = lorem(2, 3, seeded(5));
    expect(a.startsWith("Lorem ipsum dolor sit amet")).toBe(true);
    expect(a).toBe(lorem(2, 3, seeded(5)));
    expect(a.split("\n\n")).toHaveLength(2);
  });
});

describe("email and characters", () => {
  it("format problems", () => {
    expect(emailProblem("budi@contoh.id")).toBeNull();
    expect(emailProblem("budi@@contoh.id")).toMatch(/satu @/);
    expect(emailProblem("budi@contoh")).toMatch(/titik/);
    expect(emailProblem("bu..di@contoh.id")).toMatch(/dobel/);
    expect(emailProblem("budi@contoh.c")).toMatch(/2 huruf/);
    expect(emailSuggestion("budi@gmial.com")).toBe("budi@gmail.com");
  });
  it("extracts unique emails", () => {
    expect(extractEmails("a@x.com, A@X.com; b@y.co.id")).toEqual(["a@x.com", "b@y.co.id"]);
  });
  it("finds invisible characters", () => {
    expect(invisibleCount("a\u200bb")).toBe(1);
    const info = inspectChars("é\u200b");
    expect(info[0]).toMatchObject({ code: "U+00E9", utf8: "C3 A9", flag: "other" });
    expect(info[1].flag).toBe("invisible");
  });
});

describe("diff", () => {
  const rebuild = (ops: { type: string; a?: string; b?: string }[]) => ({
    a: ops.filter((o) => o.type !== "add").map((o) => o.a),
    b: ops.filter((o) => o.type !== "del").map((o) => o.b),
  });

  it("random edits always rebuild both sides and stay minimal on small changes", () => {
    const r = seeded(42);
    for (let t = 0; t < 300; t++) {
      const a = Array.from({ length: Math.floor(r() * 30) }, () => "abcde"[Math.floor(r() * 5)]);
      const b = a.filter(() => r() > 0.2).flatMap((x) => (r() < 0.2 ? [x, "z"] : [x]));
      const ops = diffArrays(a, b);
      expect(rebuild(ops)).toEqual({ a, b });
    }
    const ops = diffArrays([..."abcdef"], [..."abXdef"]);
    expect(ops.filter((o) => o.type !== "eq")).toHaveLength(2);
  });

  it("falls back to replace-all when inputs are too different", () => {
    const a = Array.from({ length: MAX_EDITS }, (_, i) => `a${i}`);
    const b = Array.from({ length: MAX_EDITS }, (_, i) => `b${i}`);
    const ops = diffArrays(a, b);
    expect(rebuild(ops)).toEqual({ a, b });
  });

  it("pairs changed lines and counts", () => {
    const rows = diffLines("satu\ndua\ntiga", "satu\nDUA!\ntiga\nempat");
    expect(rows.map((r) => r.type)).toEqual(["eq", "mod", "eq", "add"]);
    expect(summary(rows)).toEqual({ added: 1, removed: 0, changed: 1, same: 2 });
    expect(diffLines("A  b", "a b", { ignoreCase: true, ignoreSpace: true })[0].type).toBe("eq");
  });

  it("word highlights", () => {
    const w = diffWords("harga 15000 rupiah", "harga 18000 rupiah");
    expect(w.left).toEqual([
      { text: "harga ", type: "eq" },
      { text: "15000", type: "del" },
      { text: " rupiah", type: "eq" },
    ]);
    expect(w.right[1]).toEqual({ text: "18000", type: "add" });
  });

  it("json: key order ignored, changes listed by path", () => {
    expect(canonicalJson({ b: 1, a: { d: 2, c: 3 } })).toBe(canonicalJson({ a: { c: 3, d: 2 }, b: 1 }));
    const ch = jsonChanges({ a: 1, b: [1, 2], c: "x", "d-e": true }, { a: 2, b: [1], c: 3, f: null, "d-e": true });
    expect(ch).toEqual([
      { path: "$.a", kind: "changed", before: "1", after: "2" },
      { path: "$.b[1]", kind: "removed", before: "2" },
      { path: "$.c", kind: "type", before: 'string "x"', after: "number 3" },
      { path: "$.f", kind: "added", after: "null" },
    ]);
  });
});
