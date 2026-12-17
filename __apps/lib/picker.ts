/** Logic for the extra Random Picker tabs: spin wheel, random numbers, dice. */

/**
 * Rotation (degrees, clockwise) that brings slice `index` of `n` under a pointer at the top,
 * continuing from the current rotation and adding `turns` full spins. `jitter` in [0, 1) picks a spot inside the slice.
 */
export function wheelRotation(current: number, index: number, n: number, turns = 6, jitter = 0.5): number {
  const slice = 360 / n;
  // slice i spans [i*slice, (i+1)*slice) measured clockwise from the top before rotating
  const target = 360 - (index * slice + slice * (0.15 + 0.7 * jitter));
  const base = current - (((current % 360) + 360) % 360);
  let r = base + turns * 360 + target;
  if (r <= current + 360) r += 360;
  return r;
}

/** Which slice sits under the top pointer for a given rotation. */
export function sliceAt(rotation: number, n: number): number {
  const a = (((360 - (rotation % 360)) % 360) + 360) % 360;
  return Math.floor(a / (360 / n)) % n;
}

/**
 * `count` integers in [min, max]. With `unique`, no repeats (count is capped at the range size).
 * `randInt(k)` must return an integer in [0, k).
 */
export function randomInts(min: number, max: number, count: number, unique: boolean, randInt: (k: number) => number): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  const size = hi - lo + 1;
  if (size <= 0) return [];
  const n = Math.max(0, Math.min(Math.floor(count), unique ? size : 1000));
  if (!unique) return Array.from({ length: n }, () => lo + randInt(size));
  if (n > size / 2 && size <= 100_000) {
    // partial Fisher-Yates over the whole range
    const all = Array.from({ length: size }, (_, i) => lo + i);
    for (let i = 0; i < n; i++) {
      const j = i + randInt(size - i);
      [all[i], all[j]] = [all[j], all[i]];
    }
    return all.slice(0, n);
  }
  const seen = new Set<number>();
  while (seen.size < n) seen.add(lo + randInt(size));
  return [...seen];
}

/** Parse wheel options: one per line, trimmed, empty lines dropped, max 60. */
export const parseOptions = (text: string) =>
  text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 60);
