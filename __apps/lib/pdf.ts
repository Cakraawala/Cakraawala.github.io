/** Pure PDF helpers: page ranges, paper sizes, image placement. No pdf-lib here, so it stays testable. */

export const MM = 72 / 25.4; // points per millimetre

export const PAPERS = {
  a4: { label: "A4", w: 210 * MM, h: 297 * MM },
  f4: { label: "F4 / Folio", w: 215 * MM, h: 330 * MM },
  letter: { label: "Letter", w: 612, h: 792 },
  fit: { label: "Ikuti gambar", w: 0, h: 0 },
} as const;
export type Paper = keyof typeof PAPERS;

/**
 * "1-3, 5, 8-" -> [0,1,2,4,7,8,9] (0-based, in the order written, duplicates removed).
 * Also understands "ganjil", "genap", "semua", open ends ("-3", "8-") and descending ranges ("5-3").
 */
export function parseRanges(input: string, total: number): { pages: number[]; error?: string } {
  const text = input.trim().toLowerCase();
  if (!text || text === "semua") return { pages: Array.from({ length: total }, (_, i) => i) };
  const out: number[] = [];
  const seen = new Set<number>();
  const push = (n: number) => {
    if (!seen.has(n)) {
      seen.add(n);
      out.push(n);
    }
  };
  for (const raw of text.split(/[,;]+/)) {
    const part = raw.trim().replace(/\s+/g, "");
    if (!part) continue;
    if (part === "ganjil" || part === "genap") {
      for (let i = part === "ganjil" ? 0 : 1; i < total; i += 2) push(i);
      continue;
    }
    const m = part.match(/^(\d*)(?:([-–])(\d*))?$/);
    if (!m || (!m[1] && !m[3])) return { pages: [], error: `"${raw.trim()}" bukan nomor halaman.` };
    const a = m[1] ? Number(m[1]) : 1;
    const b = m[2] ? (m[3] ? Number(m[3]) : total) : a;
    if (a < 1 || b < 1 || a > total || b > total) return { pages: [], error: `Halaman ${Math.max(a, b)} tidak ada. File ini ${total} halaman.` };
    const step = a <= b ? 1 : -1;
    for (let i = a; step > 0 ? i <= b : i >= b; i += step) push(i - 1);
  }
  if (!out.length) return { pages: [], error: "Belum ada halaman yang dipilih." };
  return { pages: out };
}

/** [0,1,2,4,7,8,9] -> "1-3, 5, 8-10" (1-based, compact). */
export function formatRanges(pages: number[]): string {
  const s = [...new Set(pages)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) {
    let j = i;
    while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++;
    parts.push(j > i ? `${s[i] + 1}-${s[j] + 1}` : `${s[i] + 1}`);
    i = j;
  }
  return parts.join(", ");
}

/** Split `total` pages into chunks of `n`: total 7, n 3 -> [[0,1,2],[3,4,5],[6]]. */
export function chunkPages(total: number, n: number): number[][] {
  const size = Math.max(1, Math.floor(n));
  const out: number[][] = [];
  for (let i = 0; i < total; i += size) out.push(Array.from({ length: Math.min(size, total - i) }, (_, k) => i + k));
  return out;
}

/** Pages not in `remove` (for "hapus halaman"). */
export function invertPages(remove: number[], total: number): number[] {
  const r = new Set(remove);
  return Array.from({ length: total }, (_, i) => i).filter((i) => !r.has(i));
}

export type Orientation = "auto" | "portrait" | "landscape";

/**
 * Page size and image box for one image.
 * Paper "fit" makes the page the image size (1 px = 0.75 pt, i.e. 96 dpi). Otherwise the
 * image is scaled to fit inside the margins and centred; "auto" turns the page to match the image.
 */
export function layoutImage(imgW: number, imgH: number, paper: Paper, orientation: Orientation, marginMm: number) {
  if (paper === "fit") {
    const w = imgW * 0.75;
    const h = imgH * 0.75;
    const m = marginMm * MM;
    return { pageW: w + 2 * m, pageH: h + 2 * m, x: m, y: m, w, h };
  }
  let { w: pageW, h: pageH } = PAPERS[paper];
  const landscape = orientation === "landscape" || (orientation === "auto" && imgW > imgH);
  if (landscape) [pageW, pageH] = [pageH, pageW];
  const m = marginMm * MM;
  const s = Math.min((pageW - 2 * m) / imgW, (pageH - 2 * m) / imgH);
  const w = imgW * s;
  const h = imgH * s;
  return { pageW, pageH, x: (pageW - w) / 2, y: (pageH - h) / 2, w, h };
}

/** "lamaran.pdf" -> "lamaran-hal-1-3.pdf" */
export function pdfName(name: string, suffix: string) {
  return `${name.replace(/\.pdf$/i, "") || "dokumen"}${suffix}.pdf`;
}
