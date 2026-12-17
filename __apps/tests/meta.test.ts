import { describe, expect, it } from "vitest";
import { buildTags, checkMeta, EMPTY_META, hostOf, parseMetaHtml } from "@/lib/meta";

const HTML = `<html><head><title>Toko &amp; Kopi</title>
<meta name="description" content="Kopi lokal &quot;enak&quot;">
<meta property='og:image' content='https://contoh.id/og.png'/>
<meta content="Kopi Kita" property="og:site_name">
<link rel="canonical" href="https://contoh.id/">
<meta name="twitter:site" content="@kopikita"></head></html>`;

describe("meta parse", () => {
  it("reads title, description, og and canonical in any attribute order", () => {
    const f = parseMetaHtml(HTML);
    expect(f.title).toBe("Toko & Kopi");
    expect(f.description).toBe('Kopi lokal "enak"');
    expect(f.image).toBe("https://contoh.id/og.png");
    expect(f.siteName).toBe("Kopi Kita");
    expect(f.url).toBe("https://contoh.id/");
    expect(f.twitter).toBe("@kopikita");
  });
  it("og:title wins over <title>", () => {
    expect(parseMetaHtml(`<title>A</title><meta property="og:title" content="B">`).title).toBe("B");
  });
});

describe("meta build", () => {
  it("escapes values and skips empty fields", () => {
    const t = buildTags({ ...EMPTY_META, title: 'Kopi "Enak" <3', twitter: "kopikita" });
    expect(t).toContain('<meta property="og:title" content="Kopi &quot;Enak&quot; &lt;3" />');
    expect(t).toContain('content="@kopikita"');
    expect(t).not.toContain("og:image");
    expect(t).toContain('content="summary"');
  });
  it("round trips through the parser", () => {
    const f = { ...EMPTY_META, title: "Judul & Tes", description: "Desk", url: "https://a.id/x", image: "https://a.id/i.png", siteName: "A" };
    const back = parseMetaHtml(buildTags(f));
    expect(back).toMatchObject({ title: f.title, description: f.description, url: f.url, image: f.image, siteName: f.siteName });
  });
});

describe("meta checks", () => {
  it("flags long text, relative image and bad ratio", () => {
    const c = checkMeta({ ...EMPTY_META, title: "x".repeat(70), description: "y".repeat(100), image: "/og.png", url: "https://a.id" });
    expect(c[0].ok).toBe(false);
    expect(c[1].ok).toBe(true);
    expect(c.some((x) => x.text.includes("https://, bukan path"))).toBe(true);
    expect(checkMeta({ ...EMPTY_META, title: "Halo" }).some((x) => x.text.includes("terlalu pendek"))).toBe(true);
    const ok = checkMeta({ ...EMPTY_META, title: "Halo, toko kopi", description: "z".repeat(80), image: "https://a.id/i.png", url: "https://a.id" }, { w: 1200, h: 630 });
    expect(ok.every((x) => x.ok)).toBe(true);
    expect(checkMeta({ ...EMPTY_META, image: "https://a.id/i.png" }, { w: 1000, h: 1000 }).some((x) => x.text.includes("rasio"))).toBe(true);
  });
  it("host for previews", () => {
    expect(hostOf("https://www.contoh.id/a/b")).toBe("contoh.id");
    expect(hostOf("contoh.id/a")).toBe("contoh.id");
  });
});
