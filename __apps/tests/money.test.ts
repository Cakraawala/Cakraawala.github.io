import { describe, expect, it } from "vitest";
import { annuityPayment, computeLoan, effectiveRate } from "@/lib/loan";
import { computeSalary, DEFAULT_INPUT, pasal17 } from "@/lib/pph21";
import { breakEven, compareMarkupMargin, discountPct, marginFromMarkup, markupFromMargin, num, profitAt, profitLoss, roi, roundUp, sellingPrice, stackedDiscount } from "@/lib/jualan";
import { adMetrics, breakEvenRoas, budgetPlan, maxCpa, profitAfterAds, scaleTable } from "@/lib/ads";
import { computeBill, DEFAULT as BILL_DEFAULT, type BillState } from "@/lib/splitBill";
import { cagr, compound, dca, doublingYears, emergencyFund, inflation, monthlyForTarget, monthsToTarget, parsePrices, realReturn } from "@/lib/tabungan";
import { averageWage, parseDate, payBy, serviceLength, thr, isoDate } from "@/lib/thr";
import { integerWords, needsMeterai, parseNumber, terbilang } from "@/lib/terbilang";

describe("loan", () => {
  it("annuity payment matches the standard formula", () => {
    // 10 jt, 12%/yr, 24 months -> 470.734,72
    expect(annuityPayment(10_000_000, 0.01, 24)).toBeCloseTo(470_734.72, 1);
  });

  it("zero interest is principal / months", () => {
    expect(annuityPayment(12_000_000, 0, 12)).toBe(1_000_000);
  });

  it("effective rate of an annuity is its own nominal rate", () => {
    expect(effectiveRate(10_000_000, annuityPayment(10_000_000, 0.01, 24), 24)).toBeCloseTo(12, 2);
  });

  it("flat 8% is about 14.68% effective", () => {
    const P = 10_000_000;
    expect(effectiveRate(P, P / 24 + (P * 0.08) / 12, 24)).toBeCloseTo(14.68, 1);
  });

  it("flat schedule totals principal + flat interest", () => {
    const r = computeLoan({ name: "x", principal: "10000000", rate: "8", months: "24", type: "flat", adminFee: "0", extra: "0" })!;
    expect(r.totalInterest).toBeCloseTo(10_000_000 * 0.08 * 2, 0);
    expect(r.schedule).toHaveLength(24);
  });

  it("paying extra shortens the loan and saves interest", () => {
    const base = computeLoan({ name: "a", principal: "100000000", rate: "10", months: "120", type: "anuitas", adminFee: "0", extra: "0" })!;
    const fast = computeLoan({ name: "b", principal: "100000000", rate: "10", months: "120", type: "anuitas", adminFee: "0", extra: "1000000" })!;
    expect(fast.paidOffIn).toBeLessThan(base.paidOffIn);
    expect(fast.totalInterest).toBeLessThan(base.totalInterest);
    expect(fast.schedule.at(-1)!.remaining).toBeCloseTo(0, 0);
  });

  it("returns null for empty input", () => {
    expect(computeLoan({ name: "", principal: "", rate: "10", months: "12", type: "anuitas", adminFee: "0", extra: "0" })).toBeNull();
  });
});

describe("PPh 21 (annual method)", () => {
  it("progressive brackets", () => {
    expect(pasal17(60_000_000).tax).toBe(3_000_000);
    // 60 jt x 5% + 190 jt x 15% + 50 jt x 25%
    expect(pasal17(300_000_000).tax).toBe(3_000_000 + 28_500_000 + 12_500_000);
    expect(pasal17(0).tax).toBe(0);
  });

  it("default example: 8 jt + 1 jt, bonus 8 jt, TK/0", () => {
    const r = computeSalary(DEFAULT_INPUT);
    expect(r.grossYear).toBeCloseTo(120_903_200, 0);
    expect(r.pkp).toBe(57_663_000);
    expect(r.tax).toBeCloseTo(2_883_150, 0);
    expect(r.takeHome).toBeCloseTo(8_399_737.5, 0);
  });

  it("income below PTKP pays no tax", () => {
    expect(computeSalary({ ...DEFAULT_INPUT, salary: "4000000", allowance: "0", bonusYear: "0" }).tax).toBe(0);
  });

  it("dependents are capped at 3", () => {
    const three = computeSalary({ ...DEFAULT_INPUT, married: true, dependents: 3 });
    const five = computeSalary({ ...DEFAULT_INPUT, married: true, dependents: 5 });
    expect(five.ptkp).toBe(three.ptkp);
    expect(three.ptkp).toBe(54_000_000 + 4_500_000 * 4);
  });

  it("position cost is capped at 6 jt per year", () => {
    expect(computeSalary({ ...DEFAULT_INPUT, salary: "50000000" }).positionCost).toBe(6_000_000);
  });

  it("BPJS Kesehatan uses the 12 jt wage cap", () => {
    expect(computeSalary({ ...DEFAULT_INPUT, salary: "30000000", allowance: "0" }).kesEmp).toBe(120_000);
  });
});

describe("split bill", () => {
  it("per-person totals add up to the bill total", () => {
    const r = computeBill(BILL_DEFAULT);
    const sum = r.perPerson.reduce((a, p) => a + p.total, 0);
    expect(sum).toBeCloseTo(r.total, 6);
  });

  it("items are charged only to the people sharing them", () => {
    const r = computeBill(BILL_DEFAULT);
    const byName = Object.fromEntries(r.perPerson.map((p) => [p.name, p.base]));
    expect(byName.Alice).toBe(33_000);
    expect(byName.Bob).toBe(33_000);
    expect(byName.Charlie).toBe(93_000);
  });

  it("even mode splits equally", () => {
    const bill: BillState = { ...BILL_DEFAULT, mode: "even" };
    const r = computeBill(bill);
    const totals = r.perPerson.map((p) => p.total);
    expect(Math.max(...totals) - Math.min(...totals)).toBeLessThan(1e-6);
  });

  it("PPN is charged on subtotal + service, discount first", () => {
    const r = computeBill({ ...BILL_DEFAULT, discount: "9000", service: "10", tax: "11", tip: "0", delivery: "" });
    const after = r.subtotal - 9000;
    expect(r.service).toBeCloseTo(after * 0.1, 6);
    expect(r.tax).toBeCloseTo((after + after * 0.1) * 0.11, 6);
  });

  it("delivery is split evenly", () => {
    const r = computeBill({ ...BILL_DEFAULT, mode: "items", delivery: "30000", tax: "0", service: "0", tip: "0", discount: "" });
    const extra = r.perPerson.map((p) => p.total - p.base);
    extra.forEach((e) => expect(e).toBeCloseTo(10_000, 6));
  });
});

describe("jualan (UMKM)", () => {
  it("parses Indonesian number input", () => {
    expect(num("1.500.000")).toBe(1_500_000);
    expect(num("2,5")).toBe(2.5);
    expect(num("Rp 25.000")).toBe(25_000);
    expect(num("")).toBe(0);
    expect(num("abc")).toBe(0);
  });

  it("markup and margin convert both ways", () => {
    expect(marginFromMarkup(25)).toBeCloseTo(20, 10);
    expect(markupFromMargin(20)).toBeCloseTo(25, 10);
    expect(markupFromMargin(100)).toBe(Infinity);
    const c = compareMarkupMargin(80_000, 100_000);
    expect(c.markup).toBeCloseTo(25, 10);
    expect(c.margin).toBeCloseTo(20, 10);
  });

  it("selling price for a target margin after marketplace fees", () => {
    // modal 50rb, margin 20%, potongan 10% + 1.000 -> (51.000) / 0,7 = 72.857
    const r = sellingPrice({ cost: 50_000, target: 20, basis: "margin", feePct: 10, feeFixed: 1_000, step: 0 });
    if ("error" in r) throw new Error();
    expect(r.price).toBeCloseTo(72_857.14, 1);
    expect(r.margin).toBeCloseTo(20, 6);
    // rounding up only adds profit
    const up = sellingPrice({ cost: 50_000, target: 20, basis: "margin", feePct: 10, feeFixed: 1_000, step: 500 });
    if ("error" in up) throw new Error();
    expect(up.price).toBe(73_000);
    expect(up.profit).toBeGreaterThan(r.profit);
  });

  it("selling price for a markup without fees is cost x (1 + markup)", () => {
    const r = sellingPrice({ cost: 40_000, target: 50, basis: "markup", feePct: 0, feeFixed: 0, step: 0 });
    if ("error" in r) throw new Error();
    expect(r.price).toBe(60_000);
    expect(r.profit).toBe(20_000);
    expect("error" in sellingPrice({ cost: 1, target: 60, basis: "margin", feePct: 40, feeFixed: 0, step: 0 })).toBe(true);
  });

  it("stacked discounts multiply, they don't add", () => {
    const d = stackedDiscount(100_000, [50, 20]);
    expect(d.final).toBe(40_000);
    expect(d.totalPct).toBeCloseTo(60, 10);
    expect(d.steps.map((s) => s.after)).toEqual([50_000, 40_000]);
    expect(discountPct(150_000, 99_000)).toBeCloseTo(34, 10);
    expect(roundUp(72_857, 1000)).toBe(73_000);
  });

  it("break-even point", () => {
    // sewa+gaji 6 jt, jual 25rb, modal 15rb -> 600 porsi
    const b = breakEven(6_000_000, 25_000, 15_000);
    if ("error" in b) throw new Error();
    expect(b.units).toBe(600);
    expect(b.revenue).toBe(15_000_000);
    expect(profitAt(600, 6_000_000, 25_000, 15_000)).toBe(0);
    expect(profitAt(800, 6_000_000, 25_000, 15_000)).toBe(2_000_000);
    expect("error" in breakEven(1, 10, 10)).toBe(true);
  });

  it("profit and loss with PPh final 0,5%", () => {
    const p = profitLoss(20_000_000, 12_000_000, 3_000_000, 0.5);
    expect(p.gross).toBe(8_000_000);
    expect(p.tax).toBe(100_000);
    expect(p.net).toBe(4_900_000);
    expect(p.netMargin).toBeCloseTo(24.5, 10);
  });

  it("ROI and annualised return", () => {
    const r = roi(10_000_000, 12_100_000, 24);
    if ("error" in r) throw new Error();
    expect(r.pct).toBeCloseTo(21, 10);
    expect(r.annual).toBeCloseTo(10, 6); // 1.21 over 2 years = 10%/yr
    expect("error" in roi(0, 5, 1)).toBe(true);
  });
});

describe("iklan Meta", () => {
  it("computes Ads Manager metrics", () => {
    const m = adMetrics({ spend: 1_000_000, impressions: 50_000, reach: 20_000, clicks: 1_000, results: 20, revenue: 4_000_000 });
    expect(m.cpm).toBe(20_000);
    expect(m.cpc).toBe(1_000);
    expect(m.ctr).toBe(2);
    expect(m.cpa).toBe(50_000);
    expect(m.cvr).toBe(2);
    expect(m.roas).toBe(4);
    expect(m.aov).toBe(200_000);
    expect(m.frequency).toBe(2.5);
    expect(adMetrics({ spend: 0, impressions: 0, reach: 0, clicks: 0, results: 0, revenue: 0 }).cpc).toBeNaN();
  });

  it("break-even ROAS and max CPA from margin", () => {
    expect(breakEvenRoas(40)).toBe(2.5);
    expect(breakEvenRoas(0)).toBe(Infinity);
    expect(maxCpa(150_000, 40)).toBe(60_000);
    expect(profitAfterAds(1_000_000, 40, 300_000)).toBe(100_000);
  });

  it("plans the budget for a sales target", () => {
    // 100 sales, CVR 2% -> 5.000 clicks, CTR 1% -> 500.000 impressions, CPM 20rb -> 10 jt
    const p = budgetPlan({ targetSales: 100, price: 250_000, cvr: 2, ctr: 1, cpm: 20_000, days: 30, taxPct: 11, marginPct: 50 });
    if ("error" in p) throw new Error();
    expect(p.clicks).toBe(5_000);
    expect(p.impressions).toBe(500_000);
    expect(p.spend).toBeCloseTo(10_000_000, 6);
    expect(p.total).toBeCloseTo(11_100_000, 6);
    expect(p.cpc).toBeCloseTo(2_000, 6);
    expect(p.cpa).toBeCloseTo(111_000, 6);
    expect(p.roas).toBeCloseTo(25_000_000 / 11_100_000, 9);
    expect(p.profit).toBeCloseTo(12_500_000 - 11_100_000, 6);
    expect("error" in budgetPlan({ targetSales: 1, price: 1, cvr: 0, ctr: 1, cpm: 1, days: 1, taxPct: 0, marginPct: 1 })).toBe(true);
  });

  it("scaling raises CPA by the given % per doubling", () => {
    const t = scaleTable(1_000_000, 50_000, 200_000, 50, 20, [1, 2, 4]);
    expect(t[0].sales).toBeCloseTo(20, 9);
    expect(t[1].cpa).toBeCloseTo(60_000, 6);
    expect(t[2].cpa).toBeCloseTo(72_000, 6);
    expect(t[2].roas).toBeLessThan(t[0].roas);
  });
});

describe("tabungan", () => {
  it("compound interest, monthly compounding", () => {
    expect(compound({ initial: 0, monthly: 1_000_000, ratePct: 0, years: 1 }).final).toBe(12_000_000);
    expect(compound({ initial: 10_000_000, monthly: 0, ratePct: 12, years: 1 }).final).toBeCloseTo(11_268_250.3, 1);
    const end = compound({ initial: 0, monthly: 1_000_000, ratePct: 12, years: 1 });
    expect(end.final).toBeCloseTo(12_682_503.01, 1);
    expect(end.interest).toBeCloseTo(682_503.01, 1);
    expect(compound({ initial: 0, monthly: 1_000_000, ratePct: 12, years: 1, timing: "start" }).final).toBeCloseTo(12_809_328.04, 1);
    expect(compound({ initial: 0, monthly: 100, ratePct: 5, years: 2.5 }).rows.map((r) => r.year)).toEqual([1, 2, 3]);
  });
  it("target and time to target", () => {
    expect(monthlyForTarget(12_682_503.01, 0, 12, 1)).toBeCloseTo(1_000_000, 0);
    expect(monthlyForTarget(12_000_000, 0, 0, 1)).toBe(1_000_000);
    expect(monthlyForTarget(1_000, 5_000, 5, 1)).toBe(0);
    expect(monthsToTarget(12_000_000, 0, 1_000_000, 0)).toBe(12);
    expect(monthsToTarget(1e12, 0, 0, 0)).toBeNull();
  });
  it("emergency fund", () => {
    expect(emergencyFund(5_000_000, 6, 10_000_000, 2_000_000)).toMatchObject({ need: 30_000_000, gap: 20_000_000, monthsToGo: 10 });
    expect(emergencyFund(5_000_000, 6, 40_000_000, 0)).toMatchObject({ gap: 0, monthsToGo: 0, progress: 1 });
    expect(emergencyFund(5_000_000, 6, 0, 0).monthsToGo).toBeNull();
  });
  it("inflation and real return", () => {
    const i = inflation(1_000_000, 5, 10);
    expect(i.futureCost).toBeCloseTo(1_628_894.63, 1);
    expect(i.buyingPower).toBeCloseTo(613_913.25, 1);
    expect(realReturn(6, 3)).toBeCloseTo(2.9126, 3);
  });
  it("dca vs lump sum, prices parsed in Indonesian format", () => {
    expect(parsePrices("10.000\n5.000; 10000 Rp")).toEqual([10_000, 5_000, 10_000]);
    const d = dca([10_000, 5_000, 10_000], 100_000);
    expect(d).toMatchObject({ invested: 300_000, units: 40, avgPrice: 7_500, value: 400_000, profit: 100_000, lumpValue: 300_000 });
  });
  it("cagr and doubling", () => {
    const c = cagr(100, 121, 2);
    expect(c.yearly).toBeCloseTo(10, 6);
    expect(c.total).toBeCloseTo(21, 6);
    expect(doublingYears(8).rule72).toBe(9);
    expect(doublingYears(8).exact).toBeCloseTo(9.006, 3);
  });
});

describe("thr", () => {
  const d = (s: string) => parseDate(s)!;
  it("service length in completed months", () => {
    expect(serviceLength(d("2026-01-15"), d("2026-12-20"))).toEqual({ months: 11, days: 5, before: false });
    expect(serviceLength(d("2025-03-10"), d("2026-03-20")).months).toBe(12);
    expect(serviceLength(d("2026-03-01"), d("2026-03-20")).months).toBe(0);
    expect(serviceLength(d("2026-04-01"), d("2026-03-20")).before).toBe(true);
    expect(parseDate("2026-02-30")).toBeNull();
  });
  it("prorata under 12 months, full above", () => {
    expect(thr(6_000_000, 11).amount).toBe(5_500_000);
    expect(thr(6_000_000, 12).amount).toBe(6_000_000);
    expect(thr(6_000_000, 40).amount).toBe(6_000_000);
    expect(thr(6_000_000, 0)).toMatchObject({ eligible: false, amount: 0 });
  });
  it("pay date and average wage", () => {
    expect(isoDate(payBy(d("2026-03-20")))).toBe("2026-03-13");
    expect(isoDate(payBy(d("2026-03-05")))).toBe("2026-02-26");
    expect(averageWage([3_000_000, 0, 3_600_000])).toBe(3_300_000);
  });
});

describe("terbilang", () => {
  const t = (s: string, o = {}) => {
    const r = terbilang(s, { casing: "lower", ...o });
    return "text" in r ? r.text : r.error;
  };
  it("integers", () => {
    expect(integerWords("0")).toBe("nol");
    expect(integerWords("11")).toBe("sebelas");
    expect(integerWords("115")).toBe("seratus lima belas");
    expect(integerWords("210")).toBe("dua ratus sepuluh");
    expect(integerWords("1000")).toBe("seribu");
    expect(integerWords("1001000")).toBe("satu juta seribu");
    expect(integerWords("100000")).toBe("seratus ribu");
    expect(integerWords("1000000000")).toBe("satu miliar");
    expect(integerWords("21000000000000")).toBe("dua puluh satu triliun");
  });
  it("rupiah, decimals, sign, casing", () => {
    expect(terbilang("1.500.000", { currency: true })).toEqual({ text: "Satu juta lima ratus ribu rupiah" });
    expect(t("2500,75")).toBe("dua ribu lima ratus koma tujuh lima");
    expect(t("2500,75", { currency: true, decimals: "sen" })).toBe("dua ribu lima ratus rupiah tujuh puluh lima sen");
    expect(t("-5")).toBe("minus lima");
    expect(t("Rp 12.000", { casing: "title", currency: true })).toBe("Dua Belas Ribu Rupiah");
    expect(t("abc")).toMatch(/Bukan angka/);
  });
  it("parses Indonesian and plain formats", () => {
    expect(parseNumber("1.500")).toEqual({ negative: false, int: "1500", frac: "" });
    expect(parseNumber("1.5")).toEqual({ negative: false, int: "1", frac: "5" });
    expect(parseNumber("1.500.000,25")).toEqual({ negative: false, int: "1500000", frac: "25" });
    expect(parseNumber("1.2.3")).toBeNull();
  });
  it("meterai above 5 juta", () => {
    expect(needsMeterai(5_000_000)).toBe(false);
    expect(needsMeterai(5_000_001)).toBe(true);
  });
});
