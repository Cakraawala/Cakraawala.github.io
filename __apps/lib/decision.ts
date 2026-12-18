/** Matriks keputusan berbobot. */

export interface Criterion {
  name: string;
  weight: number; // 1-5
}
export interface Option {
  name: string;
  scores: number[]; // 1-10 per kriteria, 10 = paling bagus
}
export interface Ranked {
  name: string;
  index: number;
  /** 0-100: persen dari skor maksimal yang mungkin */
  percent: number;
  /** kontribusi tiap kriteria ke total (poin berbobot) */
  parts: number[];
  rank: number;
}

export const MAX_SCORE = 10;

export function rankOptions(criteria: readonly Criterion[], options: readonly Option[]): Ranked[] {
  const wsum = criteria.reduce((s, c) => s + Math.max(0, c.weight), 0);
  const rows = options.map((o, index) => {
    const parts = criteria.map((c, i) => Math.max(0, c.weight) * clampScore(o.scores[i]));
    const total = parts.reduce((s, x) => s + x, 0);
    return { name: o.name, index, parts, percent: wsum ? (total / (wsum * MAX_SCORE)) * 100 : 0, rank: 0 };
  });
  const sorted = [...rows].sort((a, b) => b.percent - a.percent || a.index - b.index);
  sorted.forEach((r, i) => (r.rank = i > 0 && Math.abs(r.percent - sorted[i - 1].percent) < 1e-9 ? sorted[i - 1].rank : i + 1));
  return sorted;
}

export const clampScore = (v: number | undefined) => (Number.isFinite(v) ? Math.min(MAX_SCORE, Math.max(0, Math.round(v as number))) : 0);
