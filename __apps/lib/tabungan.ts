/** Savings & investment math (Kalkulator Tabungan & Investasi). Money in rupiah, rates in % per year. */
import { num } from "@/lib/jualan";

const monthly = (ratePct: number) => ratePct / 100 / 12;

export interface CompoundInput {
  initial: number;
  monthly: number;
  /** % per year, compounded monthly */
  ratePct: number;
  years: number;
  /** deposit at the start of each month (earns that month's interest) or at the end */
  timing?: "start" | "end";
}

export interface YearRow {
  year: number;
  deposits: number;
  interest: number;
  balance: number;
}

/** Month-by-month simulation, summarised per year. */
export function compound({ initial, monthly: pmt, ratePct, years, timing = "end" }: CompoundInput) {
  const r = monthly(ratePct);
  const months = Math.round(years * 12);
  let bal = initial;
  let deposits = initial;
  const rows: YearRow[] = [];
  for (let m = 1; m <= months; m++) {
    if (timing === "start") bal += pmt;
    bal *= 1 + r;
    if (timing === "end") bal += pmt;
    deposits += pmt;
    if (m % 12 === 0 || m === months) rows.push({ year: Math.ceil(m / 12), deposits, interest: bal - deposits, balance: bal });
  }
  return { final: bal, deposits, interest: bal - deposits, rows };
}

/** Monthly deposit (end of month) needed to reach target. 0 when the initial amount already gets there. */
export function monthlyForTarget(target: number, initial: number, ratePct: number, years: number): number {
  const n = Math.round(years * 12);
  if (n <= 0) return Math.max(0, target - initial);
  const r = monthly(ratePct);
  const grow = Math.pow(1 + r, n);
  const gap = target - initial * grow;
  if (gap <= 0) return 0;
  return r === 0 ? gap / n : (gap * r) / (grow - 1);
}

/** Months until balance >= target with a fixed monthly deposit. null if never (within 100 years). */
export function monthsToTarget(target: number, initial: number, pmt: number, ratePct: number): number | null {
  const r = monthly(ratePct);
  let bal = initial;
  for (let m = 0; m <= 1200; m++) {
    if (bal >= target) return m;
    bal = bal * (1 + r) + pmt;
  }
  return null;
}

/** Common rule of thumb for emergency funds (months of expenses). */
export const EMERGENCY_MONTHS = [
  { key: "single", label: "Lajang", months: 6 },
  { key: "couple", label: "Menikah", months: 9 },
  { key: "kids", label: "Menikah + anak", months: 12 },
] as const;

export function emergencyFund(expense: number, months: number, saved: number, saving: number) {
  const need = expense * months;
  const gap = Math.max(0, need - saved);
  return {
    need,
    gap,
    progress: need > 0 ? Math.min(1, saved / need) : 0,
    monthsToGo: gap === 0 ? 0 : saving > 0 ? Math.ceil(gap / saving) : null,
  };
}

/** Price of the same thing in `years`, and what today's money buys then. */
export function inflation(amount: number, ratePct: number, years: number) {
  const f = Math.pow(1 + ratePct / 100, years);
  return { futureCost: amount * f, buyingPower: amount / f, lossPct: (1 - 1 / f) * 100 };
}

/** Real return after inflation, in %. 6% return with 3% inflation = 2,91%. */
export const realReturn = (ratePct: number, inflPct: number) => ((1 + ratePct / 100) / (1 + inflPct / 100) - 1) * 100;

/** "10.000\n12.500; 11000" -> [10000, 12500, 11000]. Empty and non-positive values are skipped. */
export const parsePrices = (s: string) =>
  s
    .split(/[\n;\s]+/)
    .map((x) => num(x))
    .filter((x) => x > 0);

/** Buying a fixed amount at each price. Compared with putting the same total in at the first price. */
export function dca(prices: number[], amount: number) {
  let units = 0;
  const rows = prices.map((price, i) => {
    const bought = amount / price;
    units += bought;
    return { period: i + 1, price, bought, units, invested: amount * (i + 1), value: units * price };
  });
  const invested = amount * prices.length;
  const last = prices[prices.length - 1] ?? 0;
  const value = units * last;
  const lumpUnits = prices.length ? invested / prices[0] : 0;
  return {
    rows,
    invested,
    units,
    avgPrice: units > 0 ? invested / units : 0,
    value,
    profit: value - invested,
    profitPct: invested > 0 ? ((value - invested) / invested) * 100 : 0,
    lumpValue: lumpUnits * last,
  };
}

/** Total return and compound annual growth rate. */
export function cagr(start: number, end: number, years: number) {
  const total = start > 0 ? ((end - start) / start) * 100 : NaN;
  const yearly = start > 0 && end > 0 && years > 0 ? (Math.pow(end / start, 1 / years) - 1) * 100 : NaN;
  return { total, yearly, profit: end - start };
}

/** Years to double at a yearly rate (exact, plus the rule-of-72 estimate). */
export const doublingYears = (ratePct: number) => ({
  exact: ratePct > 0 ? Math.log(2) / Math.log(1 + ratePct / 100) : Infinity,
  rule72: ratePct > 0 ? 72 / ratePct : Infinity,
});
