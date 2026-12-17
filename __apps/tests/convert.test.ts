import { describe, expect, it } from "vitest";
import { csvToJson, htmlToMd, jsonToCsv, mdTable, mdToHtml, pastedRows, type MiniNode } from "@/lib/convert";

describe("csv <-> json", () => {
  it("csv to objects with types, keeping leading zeros", () => {
    const j = csvToJson("nama,umur,hp,aktif\nBudi,30,0812,true\n\"Sari, S.Kom\",,08,false\n");
    expect(j).toEqual([
      { nama: "Budi", umur: "30", hp: "0812", aktif: "true" },
      { nama: "Sari, S.Kom", umur: "", hp: "08", aktif: "false" },
    ]);
    const t = csvToJson("nama;umur;hp\nBudi;30;0812\nAni;;1.5", { types: true });
    expect(t).toEqual([
      { nama: "Budi", umur: 30, hp: "0812" },
      { nama: "Ani", umur: null, hp: 1.5 },
    ]);
    expect(csvToJson("a,b\n1,2", { header: false })).toEqual([["a", "b"], ["1", "2"]]);
  });
  it("json to csv with nested keys, quotes and key union", () => {
    const c = jsonToCsv([{ a: 1, b: { c: "x,y" } }, { a: 2, d: 'kata "kutip"', tags: [1, 2] }]);
    expect(c).toBe('a,b.c,d,tags\n1,"x,y",,\n2,,"kata ""kutip""","[1,2]"');
    expect(jsonToCsv([[1, 2], [3, 4]], ";")).toBe("1;2\n3;4");
    expect(jsonToCsv({ x: 1 })).toBe("x\n1");
  });
  it("round trip", () => {
    const data = [{ nama: "Budi", kota: "Bandung" }, { nama: "Ani", kota: "Medan, Sumut" }];
    expect(csvToJson(jsonToCsv(data))).toEqual(data);
  });
});

describe("markdown to html", () => {
  it("blocks", () => {
    expect(mdToHtml("# Judul\n\nIsi **tebal** dan *miring*.")).toBe("<h1>Judul</h1>\n<p>Isi <strong>tebal</strong> dan <em>miring</em>.</p>");
    expect(mdToHtml("- a\n- b\n  - c\n- d")).toBe("<ul>\n<li>a</li>\n<li>b\n<ul>\n<li>c</li>\n</ul>\n</li>\n<li>d</li>\n</ul>");
    expect(mdToHtml("3. x\n4. y")).toBe('<ol start="3">\n<li>x</li>\n<li>y</li>\n</ol>');
    expect(mdToHtml("```js\nconst a = 1 < 2;\n```")).toBe('<pre><code class="language-js">const a = 1 &lt; 2;</code></pre>');
    expect(mdToHtml("> kutip\n> lagi")).toBe("<blockquote>\n<p>kutip\nlagi</p>\n</blockquote>");
    expect(mdToHtml("---")).toBe("<hr />");
    expect(mdToHtml("- [x] beres\n- [ ] belum")).toContain('<input type="checkbox" disabled checked /> beres');
  });
  it("tables with alignment", () => {
    const h = mdToHtml("| A | B |\n|:--|--:|\n| 1 | 2 |");
    expect(h).toContain('<th style="text-align:left">A</th>');
    expect(h).toContain('<td style="text-align:right">2</td>');
  });
  it("inline links, code and safety", () => {
    expect(mdToHtml("[situs](https://a.id) dan `<b>`")).toBe('<p><a href="https://a.id">situs</a> dan <code>&lt;b&gt;</code></p>');
    expect(mdToHtml("[x](javascript:alert(1))")).toContain('href="#"');
    expect(mdToHtml("<script>alert(1)</script>")).toBe("<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>");
    expect(mdToHtml("snake_case_name")).toBe("<p>snake_case_name</p>");
  });
});

// tiny element builder standing in for DOMParser output
const el = (name: string, kids: (MiniNode | string)[] = [], attrs: Record<string, string> = {}): MiniNode => ({
  nodeType: 1,
  nodeName: name.toUpperCase(),
  textContent: null,
  getAttribute: (n) => attrs[n] ?? null,
  childNodes: kids.map((k) => (typeof k === "string" ? { nodeType: 3, nodeName: "#text", textContent: k, childNodes: [] } : k)),
});

describe("html to markdown", () => {
  it("headings, inline, lists, links, tables", () => {
    const doc = el("body", [
      el("h2", ["Judul"]),
      el("p", ["Halo ", el("strong", ["dunia"]), " dan ", el("a", ["link"], { href: "https://a.id" })]),
      el("ul", [el("li", ["satu"]), el("li", ["dua", el("ol", [el("li", ["dalam"])])])]),
      el("table", [el("tr", [el("th", ["A"]), el("th", ["B"])]), el("tr", [el("td", ["1"]), el("td", ["x|y"])])]),
      el("pre", [el("code", ["a < b\n"], { class: "language-js" })]),
    ]);
    expect(htmlToMd(doc)).toBe(
      "## Judul\n\nHalo **dunia** dan [link](https://a.id)\n\n- satu\n- dua\n  1. dalam\n\n| A | B |\n| --- | --- |\n| 1 | x\\|y |\n\n```js\na < b\n```"
    );
  });
});

describe("markdown table", () => {
  it("pads columns and marks alignment", () => {
    expect(mdTable([["Nama", "Harga"], ["Kopi", "15000"]], ["left", "right"])).toBe("| Nama | Harga |\n| ---- | ----: |\n| Kopi | 15000 |");
  });
  it("reads tab separated paste from a spreadsheet", () => {
    expect(pastedRows("a\tb\n1\t2\n")).toEqual([["a", "b"], ["1", "2"]]);
  });
});
