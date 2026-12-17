import { describe, expect, it } from "vitest";
import { Mp3Encoder } from "@breezystack/lamejs";
import { MAX_BYTES, MAX_MINUTES, checkLimits, encodeMp3, floatTo16, mixDown, mp3Size } from "@/lib/mp3";

const sine = (seconds: number, hz: number, rate = 44100) => {
  const f = new Float32Array(Math.round(seconds * rate));
  for (let i = 0; i < f.length; i++) f[i] = 0.5 * Math.sin((2 * Math.PI * hz * i) / rate);
  return f;
};

describe("mp3", () => {
  it("floatTo16 clamps and scales", () => {
    expect(Array.from(floatTo16(new Float32Array([0, 1, -1, 2, -2, 0.5])))).toEqual([0, 32767, -32768, 32767, -32768, 16383]);
  });

  it("mixDown averages channels", () => {
    const m = mixDown([new Float32Array([1, 0]), new Float32Array([0, 1])]);
    expect(Array.from(m)).toEqual([0.5, 0.5]);
    const one = new Float32Array([0.3]);
    expect(mixDown([one])).toBe(one);
  });

  it("checkLimits", () => {
    expect(checkLimits(1000, 60)).toBeNull();
    expect(checkLimits(1000, null)).toBeNull();
    expect(checkLimits(MAX_BYTES + 1, 10)).toMatch(/terlalu besar/);
    expect(checkLimits(1000, MAX_MINUTES * 60 + 1)).toMatch(/menit/);
  });

  it("encodes stereo to valid MP3 frames near the expected size", () => {
    const progress: number[] = [];
    const parts = encodeMp3(Mp3Encoder, [sine(2, 440), sine(2, 660)], 44100, 128, (p) => progress.push(p));
    const bytes = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0;
    for (const p of parts) bytes.set(p, (o += p.length) - p.length);
    // MPEG frame sync 0xFFE
    expect(bytes[0]).toBe(0xff);
    expect(bytes[1] & 0xe0).toBe(0xe0);
    const want = mp3Size(2, 128);
    expect(bytes.length).toBeGreaterThan(want * 0.9);
    expect(bytes.length).toBeLessThan(want * 1.2);
    expect(progress.at(-1)).toBe(100);
  });

  it("encodes mono", () => {
    const parts = encodeMp3(Mp3Encoder, [sine(1, 440)], 44100, 192);
    const len = parts.reduce((n, p) => n + p.length, 0);
    expect(len).toBeGreaterThan(mp3Size(1, 192) * 0.9);
  });
});
