/** Meta Ads math. Money in rupiah, rates as percentages (0-100). */

const div = (a: number, b: number) => (b > 0 ? a / b : NaN);

export interface MetricsInput {
  spend: number;
  impressions: number;
  reach: number;
  clicks: number;
  results: number;
  revenue: number;
}

/** Everything Ads Manager shows, from the raw numbers. NaN where it can't be computed. */
export function adMetrics(m: MetricsInput) {
  return {
    cpm: div(m.spend, m.impressions) * 1000,
    cpc: div(m.spend, m.clicks),
    ctr: div(m.clicks, m.impressions) * 100,
    cpa: div(m.spend, m.results),
    cvr: div(m.results, m.clicks) * 100,
    roas: div(m.revenue, m.spend),
    aov: div(m.revenue, m.results),
    frequency: div(m.impressions, m.reach),
    profitBeforeCost: m.revenue - m.spend,
  };
}

/** ROAS needed to break even when `marginPct` of the price is left after product cost. */
export const breakEvenRoas = (marginPct: number) => (marginPct > 0 ? 100 / marginPct : Infinity);

/** Highest cost per purchase before an order loses money. */
export const maxCpa = (price: number, marginPct: number) => (price * marginPct) / 100;

/** Profit after product cost and ads. */
export const profitAfterAds = (revenue: number, marginPct: number, spend: number) => (revenue * marginPct) / 100 - spend;

export interface PlanInput {
  targetSales: number;
  price: number;
  /** % of clicks that buy */
  cvr: number;
  /** % of impressions that click */
  ctr: number;
  cpm: number;
  days: number;
  /** tax added on top of the ad spend (PPN), % */
  taxPct: number;
  /** % of price left after product cost */
  marginPct: number;
}

/** Work backwards from a sales target to the budget it needs. */
export function budgetPlan(p: PlanInput) {
  if (p.cvr <= 0 || p.ctr <= 0) return { error: "CTR dan konversi harus lebih dari 0." };
  const clicks = p.targetSales / (p.cvr / 100);
  const impressions = clicks / (p.ctr / 100);
  const spend = (impressions / 1000) * p.cpm;
  const tax = (spend * p.taxPct) / 100;
  const revenue = p.targetSales * p.price;
  const total = spend + tax;
  return {
    clicks: Math.ceil(clicks),
    impressions: Math.ceil(impressions),
    spend,
    tax,
    total,
    daily: p.days > 0 ? total / p.days : NaN,
    cpc: div(spend, clicks),
    cpa: div(total, p.targetSales),
    revenue,
    roas: div(revenue, total),
    profit: profitAfterAds(revenue, p.marginPct, total),
  };
}

/**
 * Rough scaling table: every time the budget doubles, cost per result rises by `riseOnDouble` %.
 * It's a planning assumption (audiences get more expensive as you scale), not a prediction.
 */
export function scaleTable(budget: number, cpa: number, price: number, marginPct: number, riseOnDouble: number, factors = [1, 1.5, 2, 3, 5]) {
  return factors.map((f) => {
    const b = budget * f;
    const c = cpa * Math.pow(1 + riseOnDouble / 100, Math.log2(f));
    const sales = c > 0 ? b / c : 0;
    const revenue = sales * price;
    return { factor: f, budget: b, cpa: c, sales, revenue, roas: div(revenue, b), profit: profitAfterAds(revenue, marginPct, b) };
  });
}
