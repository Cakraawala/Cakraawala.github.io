import type { Mp3Encoder } from "@breezystack/lamejs";

/** Batas supaya browser (terutama HP) tidak kehabisan memori. Cukup untuk lagu dan klip. */
export const MAX_MINUTES = 15;
export const MAX_BYTES = 500 * 1024 * 1024;
export const SAMPLE_RATE = 44100;
export const BITRATES = [128, 192, 320] as const;
export type Bitrate = (typeof BITRATES)[number];

/** Perkiraan ukuran MP3 dalam byte. */
export const mp3Size = (seconds: number, kbps: number) => Math.round((seconds * kbps * 1000) / 8);

/** Float -1..1 ke PCM 16-bit, dengan clamp. */
export function floatTo16(f: Float32Array): Int16Array {
  const out = new Int16Array(f.length);
  for (let i = 0; i < f.length; i++) {
    const s = f[i] < -1 ? -1 : f[i] > 1 ? 1 : f[i];
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

/** Rata-rata semua channel jadi satu. */
export function mixDown(chans: Float32Array[]): Float32Array {
  if (chans.length === 1) return chans[0];
  const n = chans[0].length;
  const out = new Float32Array(n);
  for (const c of chans) for (let i = 0; i < n; i++) out[i] += c[i];
  for (let i = 0; i < n; i++) out[i] /= chans.length;
  return out;
}

/** Cek batas sebelum file dibaca. Mengembalikan pesan error, atau null kalau aman. */
export function checkLimits(bytes: number, seconds: number | null): string | null {
  if (bytes > MAX_BYTES) return `File terlalu besar (maks ${MAX_BYTES / 1024 / 1024} MB).`;
  if (seconds !== null && seconds > MAX_MINUTES * 60) return `Durasi lebih dari ${MAX_MINUTES} menit. Potong dulu videonya.`;
  return null;
}

const BLOCK = 1152 * 8;

/**
 * Encode 1 atau 2 channel PCM float jadi potongan MP3.
 * `Encoder` dioper dari luar supaya lamejs hanya dimuat di worker.
 */
export function encodeMp3(
  Encoder: typeof Mp3Encoder,
  chans: Float32Array[],
  sampleRate: number,
  kbps: number,
  onProgress?: (p: number) => void,
): Uint8Array[] {
  const stereo = chans.length >= 2;
  const left = floatTo16(chans[0]);
  const right = stereo ? floatTo16(chans[1]) : undefined;
  const enc = new Encoder(stereo ? 2 : 1, sampleRate, kbps);
  const parts: Uint8Array[] = [];
  const push = (b: Uint8Array) => b.length && parts.push(new Uint8Array(b));
  let lastPct = -1;
  for (let i = 0; i < left.length; i += BLOCK) {
    push(enc.encodeBuffer(left.subarray(i, i + BLOCK), right?.subarray(i, i + BLOCK)));
    const pct = Math.floor((i / left.length) * 100);
    if (onProgress && pct !== lastPct) onProgress((lastPct = pct));
  }
  push(enc.flush());
  onProgress?.(100);
  return parts;
}
