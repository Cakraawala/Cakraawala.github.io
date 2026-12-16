/** Browser-only canvas helpers for Alat Gambar. Pure math lives in lib/image.ts. */
import type { ImgFormat, Rect } from "@/lib/image";

export const FORMATS: { key: ImgFormat; label: string }[] = [
  { key: "image/jpeg", label: "JPG" },
  { key: "image/png", label: "PNG" },
  { key: "image/webp", label: "WebP" },
];

export const UNREADABLE = "Browser tidak bisa membaca file ini. Kalau formatnya HEIC (foto iPhone), ubah dulu ke JPG lewat pengaturan kamera atau aplikasi galeri.";

/** Decode a File/Blob into an <img> (browsers apply EXIF rotation when drawing it). */
export function loadImage(src: Blob | string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = typeof src === "string" ? src : URL.createObjectURL(src);
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => {
      if (typeof src !== "string") URL.revokeObjectURL(url);
      reject(new Error(UNREADABLE));
    };
    img.src = url;
  });
}

export function canvasToBlob(c: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("Gagal membuat gambar."))), type, quality));
}

/**
 * Draw `src` (optionally only the `crop` part) into a w x h canvas with good downscaling.
 * `fill` paints a background first (needed for JPG, which has no transparency).
 */
export function render(src: CanvasImageSource & { width: number; height: number }, w: number, h: number, opts: { crop?: Rect; fill?: string } = {}) {
  const crop = opts.crop ?? { x: 0, y: 0, w: (src as HTMLImageElement).naturalWidth || src.width, h: (src as HTMLImageElement).naturalHeight || src.height };
  // halve step by step when shrinking a lot: a single drawImage looks jagged below 50%
  let source: CanvasImageSource = src;
  let sx = crop.x;
  let sy = crop.y;
  let sw = crop.w;
  let sh = crop.h;
  while (sw / 2 > w && sh / 2 > h) {
    const step = document.createElement("canvas");
    step.width = Math.round(sw / 2);
    step.height = Math.round(sh / 2);
    const sc = step.getContext("2d")!;
    sc.imageSmoothingQuality = "high";
    sc.drawImage(source, sx, sy, sw, sh, 0, 0, step.width, step.height);
    source = step;
    sx = 0;
    sy = 0;
    sw = step.width;
    sh = step.height;
  }
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  if (opts.fill) {
    ctx.fillStyle = opts.fill;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, w, h);
  return c;
}

/** Encode with a background for JPG. */
export async function encode(c: HTMLCanvasElement, type: string, quality?: number) {
  return canvasToBlob(c, type, type === "image/png" ? undefined : quality);
}
