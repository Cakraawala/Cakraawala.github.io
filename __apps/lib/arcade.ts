/** Logic murni untuk mini game layar bagi (Batch 4 chunk C). */

type Rand = () => number;
const int = (n: number, rand: Rand) => Math.floor(rand() * n);

// ── Warna Menipu ───────────────────────────────────────────────────────
export const STROOP = ["MERAH", "BIRU", "HIJAU", "KUNING"] as const;

/** Kata warna dengan tinta warna lain (selalu beda supaya menipu). Jawabannya = tinta. */
export function stroopRound(rand: Rand = Math.random): { word: number; ink: number } {
  const word = int(STROOP.length, rand);
  const ink = (word + 1 + int(STROOP.length - 1, rand)) % STROOP.length;
  return { word, ink };
}

// ── Ubin Hitam ─────────────────────────────────────────────────────────
export const TILE_COLS = 4;
/** Satu baris baru: kolom ubin hitam, tidak sama dengan baris sebelumnya. */
export function nextTile(prev: number | null, rand: Rand = Math.random): number {
  if (prev === null) return int(TILE_COLS, rand);
  return (prev + 1 + int(TILE_COLS - 1, rand)) % TILE_COLS;
}
export function tileRows(n: number, rand: Rand = Math.random): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(nextTile(out.at(-1) ?? null, rand));
  return out;
}

// ── Hitung Cepat: mode adu ─────────────────────────────────────────────
/** Tiga pilihan salah yang dekat dengan jawaban, unik, tidak negatif, lalu diacak. */
export function mathChoices(answer: number, rand: Rand = Math.random): number[] {
  const set = new Set<number>([answer]);
  const spread = Math.max(3, Math.round(Math.abs(answer) * 0.2));
  let guard = 0;
  while (set.size < 4 && guard++ < 200) {
    const d = 1 + int(spread, rand);
    const v = answer + (rand() < 0.5 ? -d : d);
    if (v >= 0) set.add(v);
  }
  for (let v = answer + 1; set.size < 4; v++) set.add(v);
  const arr = [...set];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = int(i + 1, rand);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ── Fisika sederhana (Pong, Hoki Meja) ─────────────────────────────────
export interface Vec {
  x: number;
  y: number;
}
export interface Body extends Vec {
  vx: number;
  vy: number;
  r: number;
}

/** Pantulan bola di bet Pong: makin ke pinggir bet, makin miring (maks 60 derajat). */
export function paddleBounce(ballX: number, paddleX: number, paddleW: number, speed: number, up: boolean): { vx: number; vy: number } {
  const rel = Math.max(-1, Math.min(1, (ballX - paddleX) / (paddleW / 2)));
  const ang = rel * (Math.PI / 3);
  return { vx: speed * Math.sin(ang), vy: (up ? -1 : 1) * speed * Math.cos(ang) };
}

/**
 * Tumbukan puck dengan pemukul (massa pemukul dianggap tak hingga).
 * Puck didorong keluar dari pemukul lalu kecepatannya dipantulkan relatif ke kecepatan pemukul.
 * Mengembalikan true kalau terjadi tumbukan.
 */
export function hitMallet(puck: Body, mallet: Body, restitution = 0.9): boolean {
  const dx = puck.x - mallet.x;
  const dy = puck.y - mallet.y;
  const dist = Math.hypot(dx, dy);
  const min = puck.r + mallet.r;
  if (dist >= min || dist === 0) return false;
  const nx = dx / dist;
  const ny = dy / dist;
  puck.x = mallet.x + nx * min;
  puck.y = mallet.y + ny * min;
  const rvx = puck.vx - mallet.vx;
  const rvy = puck.vy - mallet.vy;
  const along = rvx * nx + rvy * ny;
  if (along < 0) {
    puck.vx -= (1 + restitution) * along * nx;
    puck.vy -= (1 + restitution) * along * ny;
  }
  return true;
}

/** Batasi kecepatan supaya puck tidak menembus dinding di layar lambat. */
export function capSpeed(b: Body, max: number) {
  const s = Math.hypot(b.vx, b.vy);
  if (s > max) {
    b.vx = (b.vx / s) * max;
    b.vy = (b.vy / s) * max;
  }
}

/** Untuk gawang: true kalau x ada di dalam mulut gawang selebar `goalW` di tengah lapangan selebar `w`. */
export const inGoal = (x: number, w: number, goalW: number) => Math.abs(x - w / 2) < goalW / 2;
