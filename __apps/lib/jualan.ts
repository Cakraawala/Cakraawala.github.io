/** Seller math for Kalkulator Jualan (UMKM). All money in rupiah, percentages as 0-100. */

/** "1.500.000" -> 1500000, "2,5" -> 2.5, "" -> 0 (Indonesian separators). */
export function num(s: string | number): number {
  if (typeof s === "number") return Number.isFinite(s) ? s : 0;
  const t = s.trim().replace(/\s|Rp/gi, "");
  if (!t) return 0;
  // "1.500.000" or "1.500" (thousands) vs "2,5" (decimal)
  const clean = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t) ? t.replace(/\./g, "").replace(",", ".") : t.replace(",", ".");
  const n = Number(clean);
  return Number.isFinite(n) ? n : 0;
}

/** Round up to a nice price step (100, 500, 1000). */
export const roundUp = (n: number, step: number) => (step > 0 ? Math.ceil(n / step) * step : n);

// ── Markup vs margin ────────────────────────────────────────────────────

/** markup 25% -> margin 20% */
export const marginFromMarkup = (markup: number) => (markup / (100 + markup)) * 100;
/** margin 20% -> markup 25%. Margin 100% or more is impossible. */
export const markupFromMargin = (margin: number) => (margin >= 100 ? Infinity : (margin / (100 - margin)) * 100);

/** Both views of one cost/price pair. */
export function compareMarkupMargin(cost: number, price: number) {
  const profit = price - cost;
  return {
    profit,
    markup: cost > 0 ? (profit / cost) * 100 : NaN,
    margin: price > 0 ? (profit / price) * 100 : NaN,
  };
}

// ── Selling price from cost ─────────────────────────────────────────────

export interface PriceInput {
  cost: number;
  /** target percentage */
  target: number;
  basis: "margin" | "markup";
  /** marketplace / payment fee, % of selling price */
  feePct: number;
  /** fixed fee per order (packing, admin) */
  feeFixed: number;
  /** round the price up to this step (0 = off) */
  step: number;
}

/**
 * Selling price that leaves the target profit after fees.
 * margin: profit = target% of price   -> P = (cost + fixed) / (1 - fee% - margin%)
 * markup: profit = target% of cost    -> P = (cost * (1 + markup%) + fixed) / (1 - fee%)
 */
export function sellingPrice(i: PriceInput) {
  const fee = i.feePct / 100;
  const t = i.target / 100;
  const denom = i.basis === "margin" ? 1 - fee - t : 1 - fee;
  if (denom <= 0) return { error: i.basis === "margin" ? "Margin + potongan marketplace tidak boleh 100% atau lebih." : "Potongan marketplace tidak boleh 100% atau lebih." };
  const exact = i.basis === "margin" ? (i.cost + i.feeFixed) / denom : (i.cost * (1 + t) + i.feeFixed) / denom;
  const price = roundUp(exact, i.step);
  const feeAmount = price * fee + i.feeFixed;
  const profit = price - i.cost - feeAmount;
  return {
    exact,
    price,
    feeAmount,
    profit,
    margin: price > 0 ? (profit / price) * 100 : 0,
    markup: i.cost > 0 ? (profit / i.cost) * 100 : 0,
  };
}

// ── Discounts ───────────────────────────────────────────────────────────

/** 50% + 20% on 100.000 -> 40.000 (total 60%, not 70%). */
export function stackedDiscount(price: number, discounts: number[]) {
  let cur = price;
  const steps = discounts
    .filter((d) => d > 0)
    .map((d) => {
      const cut = (cur * Math.min(d, 100)) / 100;
      cur -= cut;
      return { pct: d, cut, after: cur };
    });
  return { final: cur, saved: price - cur, totalPct: price > 0 ? ((price - cur) / price) * 100 : 0, steps };
}

/** Percentage off from a crossed-out price: 150.000 -> 99.000 = 34%. */
export const discountPct = (before: number, after: number) => (before > 0 ? ((before - after) / before) * 100 : 0);

// ── Break-even ──────────────────────────────────────────────────────────

/** Units and revenue needed to cover fixed costs. */
export function breakEven(fixed: number, price: number, variable: number) {
  const contribution = price - variable;
  if (contribution <= 0) return { error: "Harga jual harus lebih besar dari biaya per unit. Kalau tidak, makin banyak terjual makin rugi." };
  const unitsExact = fixed / contribution;
  const units = Math.ceil(unitsExact);
  return { contribution, contributionPct: (contribution / price) * 100, unitsExact, units, revenue: units * price };
}

/** Profit at a given sales volume (for the "kalau terjual N" table). */
export const profitAt = (units: number, fixed: number, price: number, variable: number) => units * (price - variable) - fixed;

// ── Profit and loss ─────────────────────────────────────────────────────

export function profitLoss(revenue: number, cogs: number, expenses: number, taxPct: number) {
  const gross = revenue - cogs;
  const tax = (revenue * taxPct) / 100; // e.g. PPh final UMKM 0,5% of turnover
  const net = gross - expenses - tax;
  return {
    gross,
    grossMargin: revenue > 0 ? (gross / revenue) * 100 : 0,
    tax,
    net,
    netMargin: revenue > 0 ? (net / revenue) * 100 : 0,
  };
}

// ── ROI ─────────────────────────────────────────────────────────────────

/** ROI and, when months > 0, the annualised (compound) rate. */
export function roi(invest: number, returned: number, months: number) {
  if (invest <= 0) return { error: "Isi modal yang dikeluarkan." };
  const gain = returned - invest;
  const pct = (gain / invest) * 100;
  const annual = months > 0 && returned > 0 ? (Math.pow(returned / invest, 12 / months) - 1) * 100 : NaN;
  return { gain, pct, annual, paybackMonths: months > 0 && gain > 0 ? (invest / returned) * months : NaN };
}
