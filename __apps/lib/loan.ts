/** Loan math (annuity / flat, effective rate). Used by the loan calculator page and tests. */

export type LoanType = "anuitas" | "flat";

export interface Scenario {
  name: string;
  principal: string;
  rate: string;
  months: string;
  type: LoanType;
  adminFee: string;
  extra: string; // extra principal paid each month (anuitas only)
}

export interface Row {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  remaining: number;
}

export const DEFAULTS: Scenario[] = [
  { name: "Bank A (anuitas)", principal: "10000000", rate: "12", months: "24", type: "anuitas", adminFee: "0", extra: "0" },
  { name: "Leasing B (flat)", principal: "10000000", rate: "8", months: "24", type: "flat", adminFee: "250000", extra: "0" },
];

export const n = (s: string) => parseFloat(s.replace(/[^\d.]/g, "")) || 0;

export function annuityPayment(P: number, r: number, months: number) {
  return r === 0 ? P / months : (P * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
}

/** Effective annual rate whose annuity payment equals `payment` (bisection). */
export function effectiveRate(P: number, payment: number, months: number) {
  if (payment * months <= P) return 0;
  let lo = 0;
  let hi = 1; // 100% per month upper bound
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (annuityPayment(P, mid, months) > payment) hi = mid;
    else lo = mid;
  }
  return lo * 12 * 100;
}

export function computeLoan(s: Scenario) {
  const P = n(s.principal);
  const rAnnual = n(s.rate);
  const months = Math.round(n(s.months));
  if (P <= 0 || months <= 0) return null;
  const r = rAnnual / 100 / 12;
  const schedule: Row[] = [];
  let payment: number;

  if (s.type === "anuitas") {
    payment = annuityPayment(P, r, months);
    const extra = n(s.extra);
    let balance = P;
    for (let m = 1; m <= months && balance > 0.5; m++) {
      const interest = balance * r;
      const principal = Math.min(balance, payment - interest + extra);
      balance -= principal;
      schedule.push({ month: m, payment: principal + interest, principal, interest, remaining: Math.max(0, balance) });
    }
  } else {
    const interest = (P * rAnnual) / 100 / 12; // flat: always on the original principal
    const principal = P / months;
    payment = principal + interest;
    let balance = P;
    for (let m = 1; m <= months; m++) {
      balance -= principal;
      schedule.push({ month: m, payment, principal, interest, remaining: Math.max(0, balance) });
    }
  }

  const totalPayment = schedule.reduce((a, x) => a + x.payment, 0);
  const totalInterest = totalPayment - P;
  const admin = n(s.adminFee);
  // true cost: what you receive is P - admin, what you pay is the schedule
  const effective = effectiveRate(P - admin, payment, months);
  return { P, payment, months, totalPayment, totalInterest, admin, effective, schedule, paidOffIn: schedule.length };
}
