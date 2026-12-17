/** Time formatting and Pomodoro sequencing for the Timer tool. */

const pad = (n: number) => String(n).padStart(2, "0");

/** 5:07, 25:00, 1:02:03 (rounds up so a countdown never shows 0:00 while time is left). */
export function fmtClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** Stopwatch style: 1:05.43 or 1:02:05.43 (rounds down to hundredths). */
export function fmtStopwatch(ms: number): string {
  const cs = Math.floor(Math.max(0, ms) / 10);
  const h = Math.floor(cs / 360000);
  const m = Math.floor((cs % 360000) / 6000);
  const s = Math.floor((cs % 6000) / 100);
  const c = cs % 100;
  return h ? `${h}:${pad(m)}:${pad(s)}.${pad(c)}` : `${m}:${pad(s)}.${pad(c)}`;
}

export type PomoPhase = "fokus" | "istirahat" | "panjang";
export interface PomoConfig {
  focus: number;
  short: number;
  long: number;
  every: number;
}
export const POMO_DEFAULT: PomoConfig = { focus: 25, short: 5, long: 15, every: 4 };

/** Phase after the current one ends. `done` = focus sessions finished so far, including the one just ended. */
export function nextPomo(phase: PomoPhase, done: number, cfg: PomoConfig): PomoPhase {
  if (phase !== "fokus") return "fokus";
  return done > 0 && done % Math.max(1, cfg.every) === 0 ? "panjang" : "istirahat";
}

export const pomoMinutes = (phase: PomoPhase, cfg: PomoConfig) => (phase === "fokus" ? cfg.focus : phase === "istirahat" ? cfg.short : cfg.long);

/** Hours, minutes, seconds from form strings to ms; invalid parts count as 0, total capped at 99 hours. */
export function toMs(h: string, m: string, s: string): number {
  const n = (x: string) => {
    const v = Math.floor(Number(x));
    return Number.isFinite(v) && v > 0 ? v : 0;
  };
  return Math.min((n(h) * 3600 + n(m) * 60 + n(s)) * 1000, 99 * 3600 * 1000);
}
