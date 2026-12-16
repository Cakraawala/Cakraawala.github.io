/**
 * Pure image helpers (no DOM): sizes, crop math, JPEG EXIF read/strip, ICO packing, format sniffing.
 * Canvas work lives in the page; everything here is testable in Node.
 */

export type ImgFormat = "image/jpeg" | "image/png" | "image/webp";

export const EXT: Record<ImgFormat, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Scale (w, h) down to fit inside maxW x maxH, keeping the ratio. Never upscales. Empty max = no limit. */
export function fitWithin(w: number, h: number, maxW?: number, maxH?: number) {
  const s = Math.min(1, maxW ? maxW / w : 1, maxH ? maxH / h : 1);
  return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) };
}

/** "foto liburan.HEIC" + "webp" -> "foto liburan.webp" */
export function renameExt(name: string, ext: string, suffix = "") {
  const base = name.replace(/\.[^./\\]+$/, "") || "gambar";
  return `${base}${suffix}.${ext}`;
}

// ── Crop ────────────────────────────────────────────────────────────────

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Largest centered rect with the given ratio (w/h). ratio 0 = whole image. */
export function centerCrop(W: number, H: number, ratio: number): Rect {
  if (!ratio) return { x: 0, y: 0, w: W, h: H };
  let w = W;
  let h = W / ratio;
  if (h > H) {
    h = H;
    w = H * ratio;
  }
  return { x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w: Math.round(w), h: Math.round(h) };
}

/** Move a rect by (dx, dy) without leaving the image. */
export function moveRect(r: Rect, dx: number, dy: number, W: number, H: number): Rect {
  return { ...r, x: Math.round(Math.min(Math.max(0, r.x + dx), W - r.w)), y: Math.round(Math.min(Math.max(0, r.y + dy), H - r.h)) };
}

export type Corner = "nw" | "ne" | "sw" | "se";

/**
 * Drag one corner of `r` to (px, py), the opposite corner stays put.
 * Keeps `ratio` (w/h) when set, and stays inside W x H with at least `min` px per side.
 */
export function dragCorner(r: Rect, corner: Corner, px: number, py: number, ratio: number, W: number, H: number, min = 16): Rect {
  const ax = corner.includes("w") ? r.x + r.w : r.x; // fixed anchor
  const ay = corner.includes("n") ? r.y + r.h : r.y;
  const sx = corner.includes("w") ? -1 : 1;
  const sy = corner.includes("n") ? -1 : 1;
  const maxW = sx > 0 ? W - ax : ax;
  const maxH = sy > 0 ? H - ay : ay;
  let w = Math.min(Math.max(min, (px - ax) * sx), maxW);
  let h = Math.min(Math.max(min, (py - ay) * sy), maxH);
  if (ratio) {
    // follow the axis the pointer moved further on, then fit inside the room left
    if (w / h > ratio) h = w / ratio;
    else w = h * ratio;
    if (w > maxW) {
      w = maxW;
      h = w / ratio;
    }
    if (h > maxH) {
      h = maxH;
      w = h * ratio;
    }
  }
  return {
    x: Math.round(sx > 0 ? ax : ax - w),
    y: Math.round(sy > 0 ? ay : ay - h),
    w: Math.round(w),
    h: Math.round(h),
  };
}

// ── Format sniffing ─────────────────────────────────────────────────────

/** Detect image type from the first bytes. */
export function sniffImage(b: Uint8Array): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return "image/gif";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  if (b[0] === 0x42 && b[1] === 0x4d) return "image/bmp";
  if (b[0] === 0x00 && b[1] === 0x00 && b[2] === 0x01 && b[3] === 0x00) return "image/x-icon";
  const head = new TextDecoder().decode(b.slice(0, 256)).trimStart();
  if (head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"))) return "image/svg+xml";
  return null;
}

/** Accepts "data:image/png;base64,...." or bare base64 (whitespace allowed). */
export function parseBase64Image(input: string): { mime: string; bytes: Uint8Array } | { error: string } {
  const s = input.trim();
  if (!s) return { error: "" };
  const m = s.match(/^data:([^;,]+)?(;base64)?,([\s\S]*)$/);
  if (m && !m[2]) return { error: "Data URL ini bukan base64." };
  const b64 = (m ? m[3] : s).replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(b64)) return { error: "Ada karakter yang bukan base64." };
  let bytes: Uint8Array;
  try {
    const bin = atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, "="));
    bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return { error: "Base64 tidak valid." };
  }
  const mime = sniffImage(bytes) ?? (m?.[1]?.startsWith("image/") ? m[1] : null);
  if (!mime) return { error: "Isinya bukan gambar yang dikenal (JPG, PNG, GIF, WebP, SVG, BMP, ICO)." };
  return { mime, bytes };
}

/** Bytes -> base64 without blowing the call stack on big files. */
export function bytesToBase64(b: Uint8Array) {
  let bin = "";
  for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...Array.from(b.subarray(i, i + 0x8000)));
  return btoa(bin);
}

// ── SVG ─────────────────────────────────────────────────────────────────

/** Intrinsic size of an SVG from width/height (px or unitless) or viewBox. */
export function svgSize(svg: string): { w: number; h: number } | null {
  const tag = svg.match(/<svg\b[^>]*>/i)?.[0];
  if (!tag) return null;
  const attr = (n: string) => tag.match(new RegExp(`\\s${n}\\s*=\\s*["']([^"']+)["']`, "i"))?.[1];
  const num = (v?: string) => (v && /^\s*[\d.]+\s*(px)?\s*$/.test(v) ? parseFloat(v) : NaN);
  const vb = attr("viewBox")?.trim().split(/[\s,]+/).map(Number);
  const vw = vb?.length === 4 ? vb[2] : NaN;
  const vh = vb?.length === 4 ? vb[3] : NaN;
  let w = num(attr("width"));
  let h = num(attr("height"));
  if (!w && !h) {
    w = vw;
    h = vh;
  } else if (!w) w = vw && vh ? (h * vw) / vh : h;
  else if (!h) h = vw && vh ? (w * vh) / vw : w;
  if (!(w > 0 && h > 0)) return null;
  return { w, h };
}

/** Set width/height on the root <svg> (Firefox won't draw an SVG image without them). */
export function withSvgSize(svg: string, w: number, h: number) {
  return svg.replace(/<svg\b[^>]*>/i, (tag) => {
    const t = tag.replace(/\s(width|height)\s*=\s*("[^"]*"|'[^']*')/gi, "");
    return t.replace(/^<svg/i, `<svg width="${w}" height="${h}"`);
  });
}

// ── Target size search ──────────────────────────────────────────────────

/**
 * Binary search the highest quality (0.05-0.95) whose encoded size fits `target` bytes.
 * `encode(q)` returns the size at quality q. Returns null when even the lowest quality is too big.
 */
export async function searchQuality(encode: (q: number) => Promise<number>, target: number, steps = 7) {
  let lo = 0.05;
  let hi = 0.95;
  if ((await encode(hi)) <= target) return hi;
  if ((await encode(lo)) > target) return null;
  for (let i = 0; i < steps; i++) {
    const mid = (lo + hi) / 2;
    if ((await encode(mid)) <= target) lo = mid;
    else hi = mid;
  }
  return Math.round(lo * 100) / 100;
}

// ── EXIF (JPEG) ─────────────────────────────────────────────────────────

const TAGS: Record<number, string> = {
  0x010f: "Merek kamera",
  0x0110: "Model kamera",
  0x0112: "Orientasi",
  0x0131: "Software",
  0x0132: "Tanggal diubah",
  0x013b: "Artis",
  0x8298: "Hak cipta",
  0x9003: "Tanggal diambil",
  0x829a: "Exposure",
  0x829d: "Aperture",
  0x8827: "ISO",
  0x920a: "Focal length",
  0x9209: "Flash",
  0xa002: "Lebar asli",
  0xa003: "Tinggi asli",
  0xa433: "Merek lensa",
  0xa434: "Model lensa",
  0xa420: "ID unik foto",
};

export interface ExifInfo {
  /** readable label -> value */
  fields: [string, string][];
  orientation?: number;
  gps?: { lat: number; lon: number; alt?: number };
}

type Raw = number | string | number[];

/** Read EXIF from a JPEG. Returns null when the file has no EXIF block. */
export function readExif(b: Uint8Array): ExifInfo | null {
  const seg = findSegment(b, 0xe1, "Exif\0\0");
  if (!seg) return null;
  const t = seg.start + 6; // TIFF header
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const le = b[t] === 0x49;
  const u16 = (o: number) => dv.getUint16(o, le);
  const u32 = (o: number) => dv.getUint32(o, le);
  const end = seg.end;

  const readIfd = (off: number) => {
    const out = new Map<number, Raw>();
    const at = t + off;
    if (at + 2 > end) return out;
    const n = u16(at);
    for (let i = 0; i < n; i++) {
      const e = at + 2 + i * 12;
      if (e + 12 > end) break;
      const tag = u16(e);
      const type = u16(e + 2);
      const count = u32(e + 4);
      const size = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8][type] ?? 0;
      if (!size) continue;
      const dataAt = size * count <= 4 ? e + 8 : t + u32(e + 8);
      if (dataAt + size * count > end) continue;
      if (type === 2) {
        out.set(tag, new TextDecoder().decode(b.subarray(dataAt, dataAt + count)).replace(/\0+$/, "").trim());
      } else if (type === 5 || type === 10) {
        const vals: number[] = [];
        for (let k = 0; k < count; k++) {
          const nu = type === 5 ? u32(dataAt + k * 8) : dv.getInt32(dataAt + k * 8, le);
          const de = type === 5 ? u32(dataAt + k * 8 + 4) : dv.getInt32(dataAt + k * 8 + 4, le);
          vals.push(de ? nu / de : 0);
        }
        out.set(tag, count === 1 ? vals[0] : vals);
      } else if (type === 3) out.set(tag, count === 1 ? u16(dataAt) : Array.from({ length: count }, (_, k) => u16(dataAt + k * 2)));
      else if (type === 4) out.set(tag, count === 1 ? u32(dataAt) : Array.from({ length: count }, (_, k) => u32(dataAt + k * 4)));
      else if (type === 9) out.set(tag, dv.getInt32(dataAt, le));
      else if (type === 1 || type === 7) out.set(tag, count === 1 ? b[dataAt] : `${count} byte`);
    }
    return out;
  };

  const ifd0 = readIfd(u32(t + 4));
  const exif = typeof ifd0.get(0x8769) === "number" ? readIfd(ifd0.get(0x8769) as number) : new Map<number, Raw>();
  const gpsIfd = typeof ifd0.get(0x8825) === "number" ? readIfd(ifd0.get(0x8825) as number) : null;

  const fields: [string, string][] = [];
  for (const map of [ifd0, exif]) {
    for (const [tag, v] of map) {
      const label = TAGS[tag];
      if (label) fields.push([label, formatTag(tag, v)]);
    }
  }

  let gps: ExifInfo["gps"];
  if (gpsIfd) {
    const dms = (v: Raw | undefined) => (Array.isArray(v) && v.length === 3 ? v[0] + v[1] / 60 + v[2] / 3600 : NaN);
    let lat = dms(gpsIfd.get(2));
    let lon = dms(gpsIfd.get(4));
    if (gpsIfd.get(1) === "S") lat = -lat;
    if (gpsIfd.get(3) === "W") lon = -lon;
    if (Number.isFinite(lat) && Number.isFinite(lon) && (lat || lon)) {
      const alt = gpsIfd.get(6);
      gps = { lat: round6(lat), lon: round6(lon), alt: typeof alt === "number" ? Math.round(alt) : undefined };
    }
  }
  const o = ifd0.get(0x0112);
  return { fields, orientation: typeof o === "number" ? o : undefined, gps };
}

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

function formatTag(tag: number, v: Raw): string {
  if (tag === 0x829a && typeof v === "number") return v >= 1 ? `${v} dtk` : `1/${Math.round(1 / v)} dtk`;
  if (tag === 0x829d && typeof v === "number") return `f/${Math.round(v * 10) / 10}`;
  if (tag === 0x920a && typeof v === "number") return `${Math.round(v * 10) / 10} mm`;
  if (tag === 0x9209 && typeof v === "number") return v & 1 ? "Menyala" : "Tidak";
  if (tag === 0x0112 && typeof v === "number") return v === 1 ? "Normal" : `Diputar (kode ${v})`;
  return Array.isArray(v) ? v.join(", ") : String(v);
}

/** Find an APPn segment whose payload starts with `id`. */
function findSegment(b: Uint8Array, marker: number, id: string) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1];
    if (m === 0xda || m === 0xd9) return null; // image data starts, no more metadata
    const len = (b[i + 2] << 8) | b[i + 3];
    const start = i + 4;
    if (m === marker && String.fromCharCode(...Array.from(b.subarray(start, start + id.length))) === id) return { start, end: Math.min(b.length, i + 2 + len) };
    i += 2 + len;
  }
  return null;
}

/**
 * Remove metadata from a JPEG without re-encoding: drops APP1-APP15 (EXIF, XMP, maker notes)
 * and comments. Keeps APP0 (JFIF) and the ICC colour profile so colours don't shift.
 */
export function stripJpeg(b: Uint8Array): { bytes: Uint8Array; removed: number } {
  if (b[0] !== 0xff || b[1] !== 0xd8) throw new Error("Bukan file JPEG");
  const parts: Uint8Array[] = [b.subarray(0, 2)];
  let removed = 0;
  let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) break;
    const m = b[i + 1];
    if (m === 0xda) break; // start of scan: copy the rest untouched
    const len = (b[i + 2] << 8) | b[i + 3];
    const seg = b.subarray(i, i + 2 + len);
    const isIcc = m === 0xe2 && String.fromCharCode(...Array.from(seg.subarray(4, 15))) === "ICC_PROFILE";
    if ((m >= 0xe1 && m <= 0xef && !isIcc) || m === 0xfe) removed += seg.length;
    else parts.push(seg);
    i += 2 + len;
  }
  parts.push(b.subarray(i));
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return { bytes: out, removed };
}

// ── ICO ─────────────────────────────────────────────────────────────────

/** Pack PNG images into one .ico (modern browsers and Windows read PNG-in-ICO). */
export function buildIco(images: { size: number; png: Uint8Array }[]): Uint8Array {
  const head = 6 + 16 * images.length;
  const total = head + images.reduce((s, x) => s + x.png.length, 0);
  const out = new Uint8Array(total);
  const dv = new DataView(out.buffer);
  dv.setUint16(2, 1, true); // type: icon
  dv.setUint16(4, images.length, true);
  let offset = head;
  images.forEach((img, k) => {
    const e = 6 + k * 16;
    out[e] = img.size >= 256 ? 0 : img.size;
    out[e + 1] = img.size >= 256 ? 0 : img.size;
    dv.setUint16(e + 4, 1, true); // planes
    dv.setUint16(e + 6, 32, true); // bits per pixel
    dv.setUint32(e + 8, img.png.length, true);
    dv.setUint32(e + 12, offset, true);
    out.set(img.png, offset);
    offset += img.png.length;
  });
  return out;
}
