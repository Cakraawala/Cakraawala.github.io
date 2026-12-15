"use client";

import { useMemo, useState } from "react";
import ToolLayout from "@/components/ToolLayout";
import { ChevronDown, ChevronUp, Download } from "lucide-react";
import { downloadText, fmtIDR, toCSV } from "@/lib/format";
import { useLocalStorage } from "@/lib/useLocalStorage";

type LoanType = "anuitas" | "flat";

interface Scenario {
  name: string;
  principal: string;
  rate: string;
  months: string;
  type: LoanType;
  adminFee: string;
  extra: string; // extra principal paid each month (anuitas only)
}

interface Row {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  remaining: number;
}

const DEFAULTS: Scenario[] = [
  { name: "Bank A (anuitas)", principal: "10000000", rate: "12", months: "24", type: "anuitas", adminFee: "0", extra: "0" },
  { name: "Leasing B (flat)", principal: "10000000", rate: "8", months: "24", type: "flat", adminFee: "250000", extra: "0" },
];

const n = (s: string) => parseFloat(s.replace(/[^\d.]/g, "")) || 0;

function annuityPayment(P: number, r: number, months: number) {
  return r === 0 ? P / months : (P * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
}

/** Effective annual rate whose annuity payment equals `payment` (bisection). */
function effectiveRate(P: number, payment: number, months: number) {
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

function computeLoan(s: Scenario) {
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

const inputCls = "w-full bg-bg border border-line rounded-lg px-3 py-2 text-soft text-sm focus:outline-none focus:border-ink";

export default function LoanCalculatorPage() {
  const [scenarios, setScenarios] = useLocalStorage<Scenario[]>("loan-scenarios", DEFAULTS);
  const [active, setActive] = useState(0);
  const [compare, setCompare] = useState(true);
  const [showTable, setShowTable] = useState(false);

  const results = useMemo(() => scenarios.map(computeLoan), [scenarios]);
  const s = scenarios[active];
  const res = results[active];
  const baseNoExtra = useMemo(() => (s.type === "anuitas" && n(s.extra) > 0 ? computeLoan({ ...s, extra: "0" }) : null), [s]);

  const update = (patch: Partial<Scenario>) => setScenarios((list) => list.map((x, i) => (i === active ? { ...x, ...patch } : x)));

  const exportCSV = () => {
    if (!res) return;
    const rows = [["Bulan", "Angsuran", "Pokok", "Bunga", "Sisa"], ...res.schedule.map((r) => [r.month, Math.round(r.payment), Math.round(r.principal), Math.round(r.interest), Math.round(r.remaining)])];
    downloadText(`jadwal-angsuran-${s.name.replace(/\W+/g, "-").toLowerCase()}.csv`, toCSV(rows), "text/csv");
  };

  const cheaper = results[0] && results[1] ? (results[0].totalPayment + results[0].admin <= results[1].totalPayment + results[1].admin ? 0 : 1) : null;

  return (
    <ToolLayout title="Loan / Interest Calculator" description="Simulasi cicilan anuitas atau flat, bandingkan dua penawaran, dan lihat bunga efektif sebenarnya.">
      <div className="flex flex-wrap items-center gap-2 mb-5 text-xs">
        {scenarios.map((sc, i) => (
          <button key={i} onClick={() => setActive(i)} className={`px-3 py-1.5 border border-ink transition-colors ${active === i ? "bg-ink text-bg" : "hover:bg-ink hover:text-bg"}`}>
            {String.fromCharCode(65 + i)} · {sc.name || `Skenario ${i + 1}`}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 normal-case cursor-pointer">
          <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} className="accent-[#111]" />
          Bandingkan A vs B
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input */}
        <div className="bg-surface rounded-xl p-5 border border-line space-y-4">
          <label className="block">
            <span className="text-xs text-muted mb-1 block">Nama skenario</span>
            <input className={inputCls} value={s.name} onChange={(e) => update({ name: e.target.value })} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            {(["anuitas", "flat"] as const).map((t) => (
              <button key={t} onClick={() => update({ type: t })} className={`py-2 border text-sm transition-colors ${s.type === t ? "bg-ink text-bg border-ink" : "border-line text-muted hover:border-ink"}`}>
                {t === "anuitas" ? "Anuitas (bank/KPR)" : "Flat (leasing/KTA)"}
              </button>
            ))}
          </div>
          <label className="block">
            <span className="text-xs text-muted mb-1 block">Jumlah pinjaman (Rp)</span>
            <input inputMode="numeric" className={inputCls} value={s.principal} onChange={(e) => update({ principal: e.target.value.replace(/\D/g, "") })} />
            <span className="text-[11px] text-muted">{fmtIDR(n(s.principal))}</span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-muted mb-1 block">Bunga per tahun (%)</span>
              <input inputMode="decimal" className={inputCls} value={s.rate} onChange={(e) => update({ rate: e.target.value.replace(/[^\d.]/g, "") })} />
            </label>
            <label className="block">
              <span className="text-xs text-muted mb-1 block">Tenor (bulan)</span>
              <input inputMode="numeric" className={inputCls} value={s.months} onChange={(e) => update({ months: e.target.value.replace(/\D/g, "") })} />
            </label>
            <label className="block">
              <span className="text-xs text-muted mb-1 block">Biaya admin/provisi (Rp)</span>
              <input inputMode="numeric" className={inputCls} value={s.adminFee} onChange={(e) => update({ adminFee: e.target.value.replace(/\D/g, "") })} />
            </label>
            {s.type === "anuitas" && (
              <label className="block">
                <span className="text-xs text-muted mb-1 block">Bayar ekstra/bulan (Rp)</span>
                <input inputMode="numeric" className={inputCls} value={s.extra} onChange={(e) => update({ extra: e.target.value.replace(/\D/g, "") })} />
              </label>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[12, 24, 36, 60, 120, 180, 240].map((m) => (
              <button key={m} onClick={() => update({ months: String(m) })} className={`text-xs px-2.5 py-1 border transition-colors ${s.months === String(m) ? "bg-ink text-bg border-ink" : "border-line text-muted hover:border-ink"}`}>
                {m >= 12 && m % 12 === 0 ? `${m / 12} th` : `${m} bln`}
              </button>
            ))}
          </div>
          <button onClick={() => setScenarios(DEFAULTS)} className="text-[11px] text-muted hover:text-maroon">
            reset ke contoh
          </button>
        </div>

        {/* Result */}
        {res ? (
          <div className="space-y-4">
            <div className="bg-surface rounded-xl p-5 border border-line">
              <p className="text-xs text-muted mb-1">Angsuran per bulan</p>
              <p className="text-3xl font-bold text-soft tabular-nums">{fmtIDR(res.payment + (s.type === "anuitas" ? n(s.extra) : 0))}</p>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-muted">Total bayar</p>
                  <p className="font-semibold tabular-nums">{fmtIDR(res.totalPayment)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted">Total bunga</p>
                  <p className="font-semibold text-maroon tabular-nums">{fmtIDR(res.totalInterest)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted">Bunga efektif / tahun</p>
                  <p className="font-semibold tabular-nums">{res.effective.toFixed(2)}%</p>
                </div>
                <div>
                  <p className="text-xs text-muted">Lunas dalam</p>
                  <p className="font-semibold tabular-nums">{res.paidOffIn} bulan</p>
                </div>
              </div>
              <div className="mt-4 h-3 flex border border-ink">
                <div className="bg-ink" style={{ width: `${(res.P / res.totalPayment) * 100}%` }} title="Pokok" />
                <div className="bg-maroon flex-1" title="Bunga" />
              </div>
              <div className="mt-1 flex justify-between text-[11px] text-muted">
                <span>pokok {Math.round((res.P / res.totalPayment) * 100)}%</span>
                <span>bunga {Math.round((res.totalInterest / res.totalPayment) * 100)}%</span>
              </div>
            </div>

            {s.type === "flat" && n(s.rate) > 0 && (
              <div className="border border-maroon p-4 text-sm">
                <p className="font-semibold text-maroon">Bunga flat {s.rate}% ≈ efektif {res.effective.toFixed(1)}% per tahun</p>
                <p className="text-muted mt-1 text-xs">
                  Bunga flat selalu dihitung dari pinjaman awal, padahal utangmu berkurang tiap bulan. Makanya angka flat terlihat kecil, tapi biaya aslinya hampir dua kali lipat.
                  {res.admin > 0 && " Biaya admin ikut dihitung karena uang yang kamu terima jadi lebih kecil."}
                </p>
              </div>
            )}

            {baseNoExtra && (
              <div className="border border-term p-4 text-sm">
                <p className="font-semibold text-term">
                  Bayar ekstra {fmtIDR(n(s.extra))}/bulan: lunas {baseNoExtra.paidOffIn - res.paidOffIn} bulan lebih cepat
                </p>
                <p className="text-muted mt-1 text-xs">Hemat bunga {fmtIDR(baseNoExtra.totalInterest - res.totalInterest)}. Cek dulu apakah bankmu mengenakan penalti pelunasan.</p>
              </div>
            )}

            <div className="bg-surface rounded-xl border border-line overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3">
                <button onClick={() => setShowTable(!showTable)} className="flex items-center gap-2 text-sm font-semibold">
                  Jadwal angsuran {showTable ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>
                <button onClick={exportCSV} className="flex items-center gap-1.5 text-xs text-muted hover:text-maroon">
                  <Download size={13} /> CSV
                </button>
              </div>
              {showTable && (
                <div className="overflow-auto max-h-80 border-t border-line">
                  <table className="w-full text-xs tabular-nums">
                    <thead className="sticky top-0 bg-bg">
                      <tr className="text-muted">
                        {["Bln", "Angsuran", "Pokok", "Bunga", "Sisa"].map((h) => (
                          <th key={h} className="px-3 py-2 text-right first:text-left font-medium">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {res.schedule.map((r) => (
                        <tr key={r.month} className="border-t border-line/60">
                          <td className="px-3 py-1.5">{r.month}</td>
                          <td className="px-3 py-1.5 text-right">{fmtIDR(r.payment)}</td>
                          <td className="px-3 py-1.5 text-right">{fmtIDR(r.principal)}</td>
                          <td className="px-3 py-1.5 text-right text-maroon">{fmtIDR(r.interest)}</td>
                          <td className="px-3 py-1.5 text-right">{fmtIDR(r.remaining)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="border border-line p-8 text-center text-muted">Isi jumlah pinjaman dan tenor.</div>
        )}
      </div>

      {/* Comparison */}
      {compare && results[0] && results[1] && (
        <div className="mt-6 border border-ink">
          <p className="px-5 py-3 border-b border-ink text-xs">Perbandingan</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="text-xs text-muted">
                  <th className="px-5 py-2 text-left font-medium" />
                  {scenarios.map((sc, i) => (
                    <th key={i} className={`px-5 py-2 text-right font-medium ${cheaper === i ? "text-term" : ""}`}>
                      {String.fromCharCode(65 + i)} · {sc.name} {cheaper === i && "✓ lebih murah"}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ["Angsuran/bulan", (r: NonNullable<ReturnType<typeof computeLoan>>) => fmtIDR(r.payment)],
                    ["Total bunga", (r: NonNullable<ReturnType<typeof computeLoan>>) => fmtIDR(r.totalInterest)],
                    ["Biaya admin", (r: NonNullable<ReturnType<typeof computeLoan>>) => fmtIDR(r.admin)],
                    ["Total keluar uang", (r: NonNullable<ReturnType<typeof computeLoan>>) => fmtIDR(r.totalPayment + r.admin)],
                    ["Bunga efektif", (r: NonNullable<ReturnType<typeof computeLoan>>) => `${r.effective.toFixed(2)}%`],
                  ] as const
                ).map(([label, f]) => (
                  <tr key={label} className="border-t border-line">
                    <td className="px-5 py-2 text-muted text-xs">{label}</td>
                    {results.map((r, i) => (
                      <td key={i} className="px-5 py-2 text-right">{r ? f(r) : "-"}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {cheaper !== null && (
            <p className="px-5 py-3 border-t border-line text-xs">
              Selisih total: <b>{fmtIDR(Math.abs(results[0].totalPayment + results[0].admin - (results[1].totalPayment + results[1].admin)))}</b>
            </p>
          )}
        </div>
      )}
    </ToolLayout>
  );
}
