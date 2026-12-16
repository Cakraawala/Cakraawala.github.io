import { describe, expect, it } from "vitest";
import {
  buildIco,
  bytesToBase64,
  centerCrop,
  dragCorner,
  fitWithin,
  moveRect,
  parseBase64Image,
  readExif,
  renameExt,
  searchQuality,
  sniffImage,
  stripJpeg,
  svgSize,
  withSvgSize,
} from "@/lib/image";
import { fmtBytes } from "@/lib/format";
import { chunkPages, formatRanges, invertPages, layoutImage, MM, parseRanges, pdfName } from "@/lib/pdf";

// ── A tiny JPEG with an EXIF block (big-endian TIFF): Make, Orientation, GPS ──
function u16(n: number) {
  return [(n >> 8) & 255, n & 255];
}
function u32(n: number) {
  return [(n >>> 24) & 255, (n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function makeJpegWithExif() {
  // TIFF: header(8) + IFD0 at 8 with 3 entries + next(4) -> 8 + 2 + 36 + 4 = 50
  const make = Array.from(new TextEncoder().encode("Cakra\0")); // 6 bytes, stored at offset 50
  const gpsAt = 56;
  // GPS IFD: 4 entries (LatRef, Lat, LonRef, Lon) -> 2 + 48 + 4 = 54, rationals after at 110
  const ratAt = gpsAt + 54;
  const rat = (n: number, d: number) => [...u32(n), ...u32(d)];
  const tiff = [
    0x4d, 0x4d, ...u16(42), ...u32(8),
    ...u16(3),
    ...u16(0x010f), ...u16(2), ...u32(6), ...u32(50),
    ...u16(0x0112), ...u16(3), ...u32(1), ...u16(6), 0, 0,
    ...u16(0x8825), ...u16(4), ...u32(1), ...u32(gpsAt),
    ...u32(0),
    ...make,
    ...u16(4),
    ...u16(1), ...u16(2), ...u32(2), 0x53, 0, 0, 0, // "S"
    ...u16(2), ...u16(5), ...u32(3), ...u32(ratAt),
    ...u16(3), ...u16(2), ...u32(2), 0x45, 0, 0, 0, // "E"
    ...u16(4), ...u16(5), ...u32(3), ...u32(ratAt + 24),
    ...u32(0),
    ...rat(6, 1), ...rat(12, 1), ...rat(0, 1), // 6deg 12' 0" -> 6.2
    ...rat(106, 1), ...rat(48, 1), ...rat(36, 1), // 106deg 48' 36" -> 106.81
  ];
  const app1Payload = [...Array.from(new TextEncoder().encode("Exif\0\0")), ...tiff];
  const app1 = [0xff, 0xe1, ...u16(app1Payload.length + 2), ...app1Payload];
  const app0 = [0xff, 0xe0, ...u16(16), 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0];
  const com = [0xff, 0xfe, ...u16(7), 0x68, 0x61, 0x6c, 0x6f, 0x6f];
  const sos = [0xff, 0xda, ...u16(4), 1, 2, 3, 4, 5, 0xff, 0xd9];
  return new Uint8Array([0xff, 0xd8, ...app0, ...app1, ...com, ...sos]);
}

describe("image: sizes and crop", () => {
  it("fits inside a box without upscaling", () => {
    expect(fitWithin(4000, 3000, 1920)).toEqual({ w: 1920, h: 1440 });
    expect(fitWithin(4000, 3000, 1920, 1000)).toEqual({ w: 1333, h: 1000 });
    expect(fitWithin(800, 600, 1920)).toEqual({ w: 800, h: 600 });
  });

  it("renames the extension", () => {
    expect(renameExt("foto liburan.HEIC", "webp")).toBe("foto liburan.webp");
    expect(renameExt("scan", "jpg", "-kecil")).toBe("scan-kecil.jpg");
  });

  it("center crop keeps the ratio", () => {
    expect(centerCrop(4000, 3000, 1)).toEqual({ x: 500, y: 0, w: 3000, h: 3000 });
    expect(centerCrop(3000, 4000, 16 / 9)).toEqual({ x: 0, y: 1156, w: 3000, h: 1688 });
    expect(centerCrop(100, 50, 0)).toEqual({ x: 0, y: 0, w: 100, h: 50 });
  });

  it("move stays inside the image", () => {
    expect(moveRect({ x: 10, y: 10, w: 50, h: 50 }, -100, 500, 200, 100)).toEqual({ x: 0, y: 50, w: 50, h: 50 });
  });

  it("dragging a corner keeps the opposite corner and the ratio", () => {
    const r = dragCorner({ x: 100, y: 100, w: 100, h: 100 }, "se", 300, 250, 1, 1000, 1000);
    expect(r).toEqual({ x: 100, y: 100, w: 200, h: 200 });
    const nw = dragCorner({ x: 100, y: 100, w: 100, h: 100 }, "nw", -50, 150, 0, 1000, 1000);
    expect(nw).toEqual({ x: 0, y: 150, w: 200, h: 50 });
    // ratio clamps to the image edge
    const edge = dragCorner({ x: 0, y: 0, w: 100, h: 100 }, "se", 5000, 5000, 2, 400, 1000);
    expect(edge).toEqual({ x: 0, y: 0, w: 400, h: 200 });
  });
});

describe("image: formats and base64", () => {
  it("sniffs common formats", () => {
    expect(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe("image/png");
    expect(sniffImage(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))).toBe("image/webp");
    expect(sniffImage(new TextEncoder().encode('  <svg xmlns="x"></svg>'))).toBe("image/svg+xml");
    expect(sniffImage(new TextEncoder().encode("hello"))).toBeNull();
  });

  it("parses data URL and bare base64, rejects junk", () => {
    const png = bytesToBase64(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]));
    const a = parseBase64Image(`data:image/png;base64,${png}`);
    expect("mime" in a && a.mime).toBe("image/png");
    const b = parseBase64Image(png.slice(0, 4) + "\n" + png.slice(4));
    expect("mime" in b && b.bytes.length).toBe(7);
    expect("error" in parseBase64Image("bukan base64 %%")).toBe(true);
    expect("error" in parseBase64Image(bytesToBase64(new TextEncoder().encode("halo dunia")))).toBe(true);
  });

  it("base64 of large buffers does not overflow the stack", () => {
    expect(bytesToBase64(new Uint8Array(300_000)).length).toBe(400_000);
  });

  it("reads SVG size from width/height or viewBox", () => {
    expect(svgSize('<svg width="120" height="40"></svg>')).toEqual({ w: 120, h: 40 });
    expect(svgSize('<svg viewBox="0 0 24 12"></svg>')).toEqual({ w: 24, h: 12 });
    expect(svgSize('<svg width="48" viewBox="0 0 24 12"></svg>')).toEqual({ w: 48, h: 24 });
    expect(svgSize('<svg width="100%" viewBox="0 0 10 10"></svg>')).toEqual({ w: 10, h: 10 });
    expect(svgSize("<div></div>")).toBeNull();
  });

  it("sets SVG size on the root tag only", () => {
    const out = withSvgSize('<svg width="10%" viewBox="0 0 2 1"><rect width="5"/></svg>', 200, 100);
    expect(out).toBe('<svg width="200" height="100" viewBox="0 0 2 1"><rect width="5"/></svg>');
  });

  it("formats byte sizes", () => {
    expect(fmtBytes(500)).toBe("500 B");
    expect(fmtBytes(1536)).toBe("1,5 KB");
    expect(fmtBytes(2.5 * 1024 * 1024)).toBe("2,5 MB");
  });
});

describe("image: EXIF", () => {
  const jpg = makeJpegWithExif();

  it("reads camera make, orientation and GPS", () => {
    const e = readExif(jpg)!;
    expect(e.fields).toContainEqual(["Merek kamera", "Cakra"]);
    expect(e.orientation).toBe(6);
    expect(e.gps).toEqual({ lat: -6.2, lon: 106.81, alt: undefined });
  });

  it("returns null for files without EXIF", () => {
    expect(readExif(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2, 0xff, 0xd9]))).toBeNull();
    expect(readExif(new Uint8Array([1, 2, 3]))).toBeNull();
  });

  it("strips EXIF and comments but keeps JFIF and image data", () => {
    const { bytes, removed } = stripJpeg(jpg);
    expect(readExif(bytes)).toBeNull();
    expect(removed).toBeGreaterThan(0);
    expect(bytes.length).toBe(jpg.length - removed);
    expect(Array.from(bytes.subarray(2, 4))).toEqual([0xff, 0xe0]);
    expect(Array.from(bytes.subarray(-2))).toEqual([0xff, 0xd9]);
  });
});

describe("image: quality search and ICO", () => {
  it("finds the highest quality under the target", async () => {
    const encode = async (q: number) => Math.round(q * 1000); // size grows with quality
    expect(await searchQuality(encode, 2000)).toBe(0.95);
    expect(await searchQuality(encode, 10)).toBeNull();
    const q = (await searchQuality(encode, 500))!;
    expect(q).toBeLessThanOrEqual(0.5);
    expect(q).toBeGreaterThan(0.48);
  });

  it("packs PNGs into an ICO directory", () => {
    const a = new Uint8Array([1, 2, 3]);
    const b = new Uint8Array([4, 5]);
    const ico = buildIco([{ size: 16, png: a }, { size: 256, png: b }]);
    const dv = new DataView(ico.buffer);
    expect(dv.getUint16(2, true)).toBe(1);
    expect(dv.getUint16(4, true)).toBe(2);
    expect(ico[6]).toBe(16);
    expect(ico[22]).toBe(0); // 256 is written as 0
    expect(dv.getUint32(6 + 12, true)).toBe(38);
    expect(Array.from(ico.subarray(38))).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("pdf: page ranges", () => {
  it("parses lists, ranges and open ends", () => {
    expect(parseRanges("1-3, 5, 8-", 10).pages).toEqual([0, 1, 2, 4, 7, 8, 9]);
    expect(parseRanges("-2", 5).pages).toEqual([0, 1]);
    expect(parseRanges("", 3).pages).toEqual([0, 1, 2]);
    expect(parseRanges("semua", 2).pages).toEqual([0, 1]);
  });

  it("keeps written order, drops duplicates, supports descending", () => {
    expect(parseRanges("3, 1, 3", 5).pages).toEqual([2, 0]);
    expect(parseRanges("5-3", 5).pages).toEqual([4, 3, 2]);
  });

  it("understands ganjil / genap", () => {
    expect(parseRanges("ganjil", 5).pages).toEqual([0, 2, 4]);
    expect(parseRanges("genap", 5).pages).toEqual([1, 3]);
  });

  it("reports pages out of range and junk", () => {
    expect(parseRanges("2-12", 10).error).toMatch(/12 tidak ada/);
    expect(parseRanges("0", 10).error).toBeTruthy();
    expect(parseRanges("abc", 10).error).toMatch(/bukan nomor/);
  });

  it("formats a selection back to text", () => {
    expect(formatRanges([9, 0, 1, 2, 4, 7, 8])).toBe("1-3, 5, 8-10");
    expect(formatRanges([])).toBe("");
  });

  it("chunks and inverts", () => {
    expect(chunkPages(7, 3)).toEqual([[0, 1, 2], [3, 4, 5], [6]]);
    expect(chunkPages(2, 0)).toEqual([[0], [1]]);
    expect(invertPages([0, 2], 4)).toEqual([1, 3]);
  });

  it("names output files", () => {
    expect(pdfName("Lamaran.PDF", "-hal-1-3")).toBe("Lamaran-hal-1-3.pdf");
  });
});

describe("pdf: image layout", () => {
  it("fits a portrait photo on A4 with margins, centred", () => {
    const l = layoutImage(3000, 4000, "a4", "auto", 10);
    expect(l.pageW).toBeCloseTo(595.28, 1);
    expect(l.pageH).toBeCloseTo(841.89, 1);
    expect(l.w / l.h).toBeCloseTo(0.75, 5);
    expect(l.w).toBeLessThanOrEqual(l.pageW - 20 * MM + 1e-6);
    expect(l.x).toBeCloseTo((l.pageW - l.w) / 2, 6);
  });

  it("turns the page for landscape images in auto mode", () => {
    const l = layoutImage(4000, 3000, "a4", "auto", 0);
    expect(l.pageW).toBeGreaterThan(l.pageH);
    expect(layoutImage(4000, 3000, "a4", "portrait", 0).pageW).toBeLessThan(layoutImage(4000, 3000, "a4", "portrait", 0).pageH);
  });

  it("fit paper uses the image size at 96 dpi", () => {
    expect(layoutImage(800, 600, "fit", "auto", 0)).toEqual({ pageW: 600, pageH: 450, x: 0, y: 0, w: 600, h: 450 });
  });
});
