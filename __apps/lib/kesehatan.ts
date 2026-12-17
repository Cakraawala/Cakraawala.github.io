/** Formulas for Kalkulator Kesehatan. General estimates, not medical advice. */

export type BmiStandard = "kemenkes" | "who";
export interface BmiBand {
  max: number;
  label: string;
  tone: "good" | "warn" | "bad";
}

/** Kemenkes RI (P2PTM) bands and WHO international bands; `max` is the exclusive upper bound. */
export const BMI_BANDS: Record<BmiStandard, BmiBand[]> = {
  kemenkes: [
    { max: 17, label: "Kurus berat", tone: "bad" },
    { max: 18.5, label: "Kurus ringan", tone: "warn" },
    { max: 25.1, label: "Normal", tone: "good" },
    { max: 27.1, label: "Gemuk ringan", tone: "warn" },
    { max: Infinity, label: "Gemuk berat (obesitas)", tone: "bad" },
  ],
  who: [
    { max: 18.5, label: "Berat badan kurang", tone: "warn" },
    { max: 25, label: "Normal", tone: "good" },
    { max: 30, label: "Berat badan lebih", tone: "warn" },
    { max: Infinity, label: "Obesitas", tone: "bad" },
  ],
};

/** BMI from kg and cm, rounded to one decimal (bands are compared on the rounded value, like the published tables). */
export function bmi(kg: number, cm: number): number {
  if (!(kg > 0) || !(cm > 0)) return NaN;
  return Math.round((kg / (cm / 100) ** 2) * 10) / 10;
}

export const bmiBand = (value: number, std: BmiStandard) => BMI_BANDS[std].find((b) => value < b.max)!;

/** Weight range (kg) that keeps BMI in the normal band for a height. */
export function normalWeight(cm: number, std: BmiStandard): [number, number] {
  const m2 = (cm / 100) ** 2;
  const [lo, hi] = std === "kemenkes" ? [18.5, 25] : [18.5, 24.9];
  return [Math.round(lo * m2 * 10) / 10, Math.round(hi * m2 * 10) / 10];
}

export type Sex = "pria" | "wanita";

/** Basal metabolic rate, Mifflin-St Jeor (kcal/day). */
export function bmr(sex: Sex, kg: number, cm: number, age: number): number {
  if (!(kg > 0) || !(cm > 0) || !(age > 0)) return NaN;
  return Math.round(10 * kg + 6.25 * cm - 5 * age + (sex === "pria" ? 5 : -161));
}

export const ACTIVITY = [
  { key: "duduk", label: "Jarang gerak (kerja duduk, tanpa olahraga)", factor: 1.2 },
  { key: "ringan", label: "Olahraga ringan 1-3 hari per minggu", factor: 1.375 },
  { key: "sedang", label: "Olahraga 3-5 hari per minggu", factor: 1.55 },
  { key: "berat", label: "Olahraga berat 6-7 hari per minggu", factor: 1.725 },
  { key: "atlet", label: "Kerja fisik berat atau latihan 2x sehari", factor: 1.9 },
] as const;
export type Activity = (typeof ACTIVITY)[number]["key"];

/** Total daily energy expenditure (kcal/day). */
export const tdee = (bmrValue: number, act: Activity) => Math.round(bmrValue * ACTIVITY.find((a) => a.key === act)!.factor);

/** Calorie targets for losing / gaining about 0.25 or 0.5 kg per week, never below a safe floor. */
export function calorieGoals(tdeeValue: number, sex: Sex) {
  const floor = sex === "pria" ? 1500 : 1200;
  const at = (delta: number) => {
    const raw = tdeeValue + delta;
    return { kcal: Math.max(floor, raw), floored: raw < floor };
  };
  return {
    floor,
    lose05: at(-500),
    lose025: at(-250),
    keep: { kcal: tdeeValue, floored: false },
    gain025: at(250),
    gain05: at(500),
  };
}

/** Daily water estimate in ml: 30-35 ml per kg plus about 350 ml for every 30 minutes of exercise. */
export function water(kg: number, exerciseMin: number, hot: boolean): [number, number] {
  if (!(kg > 0)) return [NaN, NaN];
  const extra = Math.max(0, exerciseMin) / 30 * 350 + (hot ? 500 : 0);
  const r = (x: number) => Math.round(x / 50) * 50;
  return [r(kg * 30 + extra), r(kg * 35 + extra)];
}

export const SLEEP_CYCLE = 90;
export const FALL_ASLEEP = 15;

/** Minutes since midnight, wrapped to 0..1439. */
const wrap = (m: number) => ((Math.round(m) % 1440) + 1440) % 1440;
export const hhmm = (m: number) => {
  const w = wrap(m);
  return `${String(Math.floor(w / 60)).padStart(2, "0")}:${String(w % 60).padStart(2, "0")}`;
};
export function parseHHMM(s: string): number | null {
  const m = /^(\d{1,2})[:.](\d{2})$/.exec(s.trim());
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return +m[1] * 60 + +m[2];
}

/** Bedtimes (latest first) for waking at `wake`, with 6, 5 and 4 full cycles. */
export const bedtimesFor = (wake: number) => [6, 5, 4].map((c) => ({ cycles: c, at: wrap(wake - c * SLEEP_CYCLE - FALL_ASLEEP) }));

/** Wake times if you go to bed at `bed`, with 4, 5 and 6 full cycles. */
export const wakeTimesFrom = (bed: number) => [4, 5, 6].map((c) => ({ cycles: c, at: wrap(bed + FALL_ASLEEP + c * SLEEP_CYCLE) }));
