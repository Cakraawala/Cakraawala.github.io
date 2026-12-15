import { describe, expect, it } from "vitest";
import { annuityPayment, computeLoan, effectiveRate } from "@/lib/loan";
import { computeSalary, DEFAULT_INPUT, pasal17 } from "@/lib/pph21";
import { computeBill, DEFAULT as BILL_DEFAULT, type BillState } from "@/lib/splitBill";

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
