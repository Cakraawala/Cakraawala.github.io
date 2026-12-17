/**
 * THR (Tunjangan Hari Raya) per Permenaker No. 6 Tahun 2016.
 * - Pasal 2: berhak setelah masa kerja 1 bulan terus-menerus, termasuk PKWT dan PKWTT.
 * - Pasal 3: masa kerja >= 12 bulan dapat 1 bulan upah; 1 sampai < 12 bulan dapat (masa kerja / 12) x 1 bulan upah.
 *   Upah 1 bulan = upah tanpa tunjangan (upah bersih) atau upah pokok + tunjangan tetap.
 *   Harian lepas: rata-rata upah 12 bulan terakhir (>= 12 bulan) atau rata-rata per bulan selama masa kerja (< 12 bulan).
 *   Satuan hasil/borongan: rata-rata upah 12 bulan terakhir.
 * - Pasal 4: kalau perjanjian kerja / peraturan perusahaan memberi lebih besar, yang dipakai yang lebih besar.
 * - Pasal 5: dibayar paling lambat 7 hari sebelum hari raya.
 */

export type WorkerType = "tetap" | "harian" | "borongan";

export const WORKER_TYPES: { key: WorkerType; label: string; hint: string }[] = [
  { key: "tetap", label: "Bulanan (tetap atau kontrak)", hint: "Upah pokok + tunjangan tetap, atau upah bersih kalau tidak ada tunjangan." },
  { key: "harian", label: "Harian lepas", hint: "Rata-rata upah per bulan: 12 bulan terakhir, atau selama masa kerja kalau belum setahun." },
  { key: "borongan", label: "Borongan / satuan hasil", hint: "Rata-rata upah per bulan selama 12 bulan terakhir." },
];

/** "2026-03-20" -> local date (no timezone shift). */
export function parseDate(s: string): Date | null {
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.getMonth() === Number(m[2]) - 1 ? d : null;
}

export const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Completed months and leftover days from start to end (end = hari raya). */
export function serviceLength(start: Date, end: Date) {
  if (end < start) return { months: 0, days: 0, before: true };
  let months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  if (end.getDate() < start.getDate()) months--;
  const anchor = new Date(start.getFullYear(), start.getMonth() + months, start.getDate());
  // clamp day overflow (31 Jan + 1 month)
  if (anchor.getDate() !== start.getDate()) anchor.setDate(0);
  const days = Math.round((end.getTime() - anchor.getTime()) / 86_400_000);
  return { months, days, before: false };
}

export interface ThrResult {
  eligible: boolean;
  months: number;
  /** months / 12, capped at 1 */
  factor: number;
  amount: number;
  reason: string;
}

export function thr(monthlyWage: number, months: number): ThrResult {
  if (months < 1) return { eligible: false, months, factor: 0, amount: 0, reason: "Masa kerja belum 1 bulan, belum berhak THR." };
  if (months >= 12) return { eligible: true, months, factor: 1, amount: monthlyWage, reason: "Masa kerja 12 bulan atau lebih: THR 1 bulan upah." };
  return { eligible: true, months, factor: months / 12, amount: (monthlyWage * months) / 12, reason: `Masa kerja ${months} bulan: THR ${months}/12 dari 1 bulan upah.` };
}

/** Latest payment date: 7 days before the holiday. */
export const payBy = (holiday: Date) => new Date(holiday.getFullYear(), holiday.getMonth(), holiday.getDate() - 7);

/** Average of the monthly wages given (harian lepas / borongan), ignoring empty months. */
export function averageWage(values: number[]): number {
  const v = values.filter((x) => x > 0);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
}
