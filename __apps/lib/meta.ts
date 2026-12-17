/** Meta Tag & Open Graph Previewer: read tags from pasted HTML, build tags from fields, and check them. */

export interface MetaFields {
  title: string;
  description: string;
  url: string;
  image: string;
  siteName: string;
  twitter: string;
  type: string;
}

export const EMPTY_META: MetaFields = { title: "", description: "", url: "", image: "", siteName: "", twitter: "", type: "website" };

const decode = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&");

export const escapeAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Attributes of one tag: name="x" name='x' name=x. Keys are lower-cased. */
function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /([a-zA-Z:_-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(tag))) out[m[1].toLowerCase()] = decode(m[3] ?? m[4] ?? m[5] ?? "");
  return out;
}

/** Pull title, description, Open Graph and Twitter tags out of an HTML snippet or a whole page. */
export function parseMetaHtml(html: string): MetaFields {
  const meta: Record<string, string> = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const a = attrs(tag);
    const key = (a.property ?? a.name ?? "").toLowerCase();
    if (key && a.content !== undefined && !(key in meta)) meta[key] = a.content;
  }
  let canonical = "";
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const a = attrs(tag);
    if ((a.rel ?? "").toLowerCase() === "canonical" && a.href) canonical = a.href;
  }
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1].trim() ?? "";
  return {
    title: meta["og:title"] ?? meta["twitter:title"] ?? decode(title),
    description: meta["og:description"] ?? meta["description"] ?? meta["twitter:description"] ?? "",
    url: meta["og:url"] ?? canonical,
    image: meta["og:image"] ?? meta["og:image:url"] ?? meta["twitter:image"] ?? "",
    siteName: meta["og:site_name"] ?? "",
    twitter: meta["twitter:site"] ?? meta["twitter:creator"] ?? "",
    type: meta["og:type"] ?? "website",
  };
}

/** The tags to paste into <head>. Empty fields are left out. */
export function buildTags(f: MetaFields): string {
  const lines: string[] = [];
  const add = (s: string) => lines.push(s);
  const m = (attr: "name" | "property", key: string, v: string) => v && add(`<meta ${attr}="${key}" content="${escapeAttr(v)}" />`);
  if (f.title) add(`<title>${escapeAttr(f.title)}</title>`);
  m("name", "description", f.description);
  if (f.url) add(`<link rel="canonical" href="${escapeAttr(f.url)}" />`);
  add("");
  add("<!-- Open Graph: Facebook, WhatsApp, LinkedIn, Telegram -->");
  m("property", "og:type", f.type);
  m("property", "og:title", f.title);
  m("property", "og:description", f.description);
  m("property", "og:url", f.url);
  m("property", "og:image", f.image);
  if (f.image) {
    add(`<meta property="og:image:width" content="1200" />`);
    add(`<meta property="og:image:height" content="630" />`);
  }
  m("property", "og:site_name", f.siteName);
  m("property", "og:locale", "id_ID");
  add("");
  add("<!-- X (Twitter) -->");
  add(`<meta name="twitter:card" content="${f.image ? "summary_large_image" : "summary"}" />`);
  m("name", "twitter:title", f.title);
  m("name", "twitter:description", f.description);
  m("name", "twitter:image", f.image);
  if (f.twitter) m("name", "twitter:site", f.twitter.startsWith("@") ? f.twitter : `@${f.twitter}`);
  return lines.join("\n");
}

export interface Check {
  ok: boolean;
  text: string;
}

/** Practical checks; limits are what search and chat apps usually show before cutting text. */
export function checkMeta(f: MetaFields, img?: { w: number; h: number } | null): Check[] {
  const out: Check[] = [];
  const t = f.title.trim().length;
  out.push(t === 0 ? { ok: false, text: "Judul kosong." } : t < 10 ? { ok: false, text: `Judul ${t} karakter, terlalu pendek. Tambahkan kata kunci atau nama situs.` } : t > 60 ? { ok: false, text: `Judul ${t} karakter. Google biasanya memotong di sekitar 60.` } : { ok: true, text: `Judul ${t} karakter.` });
  const d = f.description.trim().length;
  out.push(
    d === 0
      ? { ok: false, text: "Deskripsi kosong. Google akan mengambil potongan teks halaman." }
      : d > 160
        ? { ok: false, text: `Deskripsi ${d} karakter. Biasanya terpotong setelah sekitar 155-160.` }
        : d < 50
          ? { ok: false, text: `Deskripsi ${d} karakter, agak pendek. Idealnya 50-160.` }
          : { ok: true, text: `Deskripsi ${d} karakter.` }
  );
  if (!f.image) out.push({ ok: false, text: "Belum ada og:image. Link akan tampil tanpa gambar di WhatsApp dan Facebook." });
  else if (!/^https:\/\//i.test(f.image)) out.push({ ok: false, text: "og:image harus URL lengkap dengan https://, bukan path relatif." });
  else if (img) {
    const ratio = img.w / img.h;
    if (img.w < 600) out.push({ ok: false, text: `Gambar ${img.w}x${img.h} terlalu kecil. Pakai minimal 1200x630.` });
    else if (Math.abs(ratio - 1.91) > 0.15) out.push({ ok: false, text: `Gambar ${img.w}x${img.h}, rasio ${ratio.toFixed(2)}:1. Rasio 1,91:1 (1200x630) paling aman, selain itu akan dipotong.` });
    else out.push({ ok: true, text: `Gambar ${img.w}x${img.h}, ukurannya pas.` });
  }
  if (f.url && !/^https?:\/\//i.test(f.url)) out.push({ ok: false, text: "URL harus diawali https://." });
  if (!f.url) out.push({ ok: false, text: "URL kanonik kosong. Isi supaya share dari alamat berbeda tetap dihitung satu halaman." });
  return out;
}

/** Host shown in previews: "contoh.id". */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url.replace(/^https?:\/\//, "").split("/")[0];
  }
}
