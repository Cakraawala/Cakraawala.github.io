import { fmtIDR } from "./format";

/*
 * Annual method (UU HPP, Pasal 17). Monthly payslips Jan-Nov use TER rates, then December
 * settles the year, so the YEARLY total equals this calculation; individual months can differ.
 */

export const BRACKETS = [
  { upTo: 60_000_000, rate: 0.05 },
  { upTo: 250_000_000, rate: 0.15 },
  { upTo: 500_000_000, rate: 0.25 },
  { upTo: 5_000_000_000, rate: 0.3 },
  { upTo: Infinity, rate: 0.35 },
];

export const PTKP_SELF = 54_000_000;
export const PTKP_MARRIED = 4_500_000;
export const PTKP_DEPENDENT = 4_500_000;
export const POSITION_COST_RATE = 0.05;
export const POSITION_COST_MAX = 6_000_000; // per year

export interface Input {
  salary: string;
  allowance: string;
  bonusYear: string; // THR + bonus per year
  married: boolean;
  dependents: number;
  bpjsOn: boolean;
  jkkRate: string; // %, depends on job risk (0.24 - 1.74)
  kesCap: string; // BPJS Kesehatan wage cap
  jpCap: string; // Jaminan Pensiun wage cap (changes every March)
}

export const DEFAULT_INPUT: Input = {
  salary: "8000000",
  allowance: "1000000",
  bonusYear: "8000000",
  married: false,
  dependents: 0,
  bpjsOn: true,
  jkkRate: "0.24",
  kesCap: "12000000",
  jpCap: "10547400",
};

export const n = (s: string) => parseFloat(String(s).replace(/[^\d.]/g, "")) || 0;

export function pasal17(pkp: number) {
  let tax = 0;
  let prev = 0;
  const rows: { range: string; rate: number; taxable: number; tax: number }[] = [];
  for (const b of BRACKETS) {
    if (pkp <= prev) break;
    const taxable = Math.min(pkp, b.upTo) - prev;
    const t = taxable * b.rate;
    rows.push({ range: b.upTo === Infinity ? `> ${fmtIDR(prev)}` : `${fmtIDR(prev)} - ${fmtIDR(b.upTo)}`, rate: b.rate, taxable, tax: t });
    tax += t;
    prev = b.upTo;
  }
  return { tax, rows };
}

/** Monthly take-home and yearly PPh 21 for one employee. */
export function computeSalary(v: Input) {
  const salary = n(v.salary);
  const allowance = n(v.allowance);
  const fixed = salary + allowance;
  const kesBase = Math.min(fixed, n(v.kesCap));
  const jpBase = Math.min(fixed, n(v.jpCap));

  // Employee contributions (cut from pay)
  const kesEmp = v.bpjsOn ? kesBase * 0.01 : 0;
  const jhtEmp = v.bpjsOn ? fixed * 0.02 : 0;
  const jpEmp = v.bpjsOn ? jpBase * 0.01 : 0;

  // Employer-paid premiums that count as taxable income (JKK, JKM, BPJS Kesehatan)
  const jkk = v.bpjsOn ? fixed * (n(v.jkkRate) / 100) : 0;
  const jkm = v.bpjsOn ? fixed * 0.003 : 0;
  const kesEr = v.bpjsOn ? kesBase * 0.04 : 0;
  // Employer JHT/JP: paid by the company, NOT taxable income
  const jhtEr = v.bpjsOn ? fixed * 0.037 : 0;
  const jpEr = v.bpjsOn ? jpBase * 0.02 : 0;

  const grossYear = (fixed + jkk + jkm + kesEr) * 12 + n(v.bonusYear);
  const positionCost = Math.min(grossYear * POSITION_COST_RATE, POSITION_COST_MAX);
  const pensionDeduction = (jhtEmp + jpEmp) * 12;
  const netYear = grossYear - positionCost - pensionDeduction;
  const ptkp = PTKP_SELF + (v.married ? PTKP_MARRIED : 0) + Math.min(3, v.dependents) * PTKP_DEPENDENT;
  const pkp = Math.max(0, Math.floor((netYear - ptkp) / 1000) * 1000);
  const { tax, rows } = pasal17(pkp);

  const taxMonth = tax / 12;
  const takeHome = fixed - kesEmp - jhtEmp - jpEmp - taxMonth;
  const cashYear = fixed * 12 + n(v.bonusYear);
  return {
    fixed, kesEmp, jhtEmp, jpEmp, jkk, jkm, kesEr, jhtEr, jpEr,
    grossYear, positionCost, pensionDeduction, netYear, ptkp, pkp, tax, rows, taxMonth, takeHome,
    effective: cashYear ? (tax / cashYear) * 100 : 0,
    employerCost: fixed + jkk + jkm + kesEr + jhtEr + jpEr,
  };
}
