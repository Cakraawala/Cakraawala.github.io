"use client";

import { useMemo } from "react";
import ToolLayout from "@/components/ToolLayout";
import { fmtIDR } from "@/lib/format";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { DEFAULT_INPUT, computeSalary, n, type Input } from "@/lib/pph21";
import { Info } from "lucide-react";

export default function GajiBersihPage() {
  const [v, setV] = useLocalStorage<Input>("gaji-bersih", DEFAULT_INPUT);
  const set = (patch: Partial<Input>) => setV((x) => ({ ...x, ...patch }));

  const r = useMemo(() => computeSalary(v), [v]);

  const status = `${v.married ? "K" : "TK"}/${Math.min(3, v.dependents)}`;
  const inputCls = "w-full rounded-lg border border-line bg-bg px-3 py-2.5 focus:border-ink focus:outline-none";

  return (
    <ToolLayout title="Kalkulator Gaji Bersih">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
        <div className="space-y-4 rounded-xl border border-line bg-surface p-5">
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Gaji pokok per bulan</span>
            <input inputMode="numeric" className={inputCls} value={v.salary} onChange={(e) => set({ salary: e.target.value.replace(/\D/g, "") })} />
            <span className="text-xs text-muted">{fmtIDR(n(v.salary))}</span>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Tunjangan tetap per bulan</span>
            <input inputMode="numeric" className={inputCls} value={v.allowance} onChange={(e) => set({ allowance: e.target.value.replace(/\D/g, "") })} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-muted">THR + bonus setahun</span>
            <input inputMode="numeric" className={inputCls} value={v.bonusYear} onChange={(e) => set({ bonusYear: e.target.value.replace(/\D/g, "") })} />
          </label>

          <div>
            <span className="mb-1 block text-sm text-muted">Status (PTKP {status})</span>
            <div className="flex flex-wrap gap-2">
              {[false, true].map((m) => (
                <button key={String(m)} onClick={() => set({ married: m })} className={`rounded-md border px-3 py-1.5 text-sm ${v.married === m ? "border-ink bg-ink text-bg" : "border-line hover:border-ink"}`}>
                  {m ? "Menikah" : "Belum menikah"}
                </button>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted">Tanggungan:</span>
              {[0, 1, 2, 3].map((d) => (
                <button key={d} onClick={() => set({ dependents: d })} className={`h-8 w-8 rounded-md border ${v.dependents === d ? "border-ink bg-ink text-bg" : "border-line hover:border-ink"}`}>
                  {d}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={v.bpjsOn} onChange={(e) => set({ bpjsOn: e.target.checked })} className="accent-ink" />
            Ikut BPJS Kesehatan & Ketenagakerjaan
          </label>

          {v.bpjsOn && (
            <details className="rounded-lg border border-line p-3 text-sm">
              <summary className="cursor-pointer text-muted">Pengaturan BPJS (lanjutan)</summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <label>
                  <span className="mb-1 block text-xs text-muted">JKK (%)</span>
                  <input className={inputCls} value={v.jkkRate} onChange={(e) => set({ jkkRate: e.target.value.replace(/[^\d.]/g, "") })} />
                </label>
                <label>
                  <span className="mb-1 block text-xs text-muted">Batas upah BPJS Kes</span>
                  <input className={inputCls} value={v.kesCap} onChange={(e) => set({ kesCap: e.target.value.replace(/\D/g, "") })} />
                </label>
                <label>
                  <span className="mb-1 block text-xs text-muted">Batas upah JP</span>
                  <input className={inputCls} value={v.jpCap} onChange={(e) => set({ jpCap: e.target.value.replace(/\D/g, "") })} />
                </label>
              </div>
              <p className="mt-2 text-xs text-muted">JKK 0,24% untuk risiko kerja sangat rendah (kantor). Batas upah JP naik tiap tahun; cek angka terbaru dari BPJS Ketenagakerjaan.</p>
            </details>
          )}
          <button onClick={() => setV(DEFAULT_INPUT)} className="text-xs text-muted hover:text-maroon">Reset ke contoh</button>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border-2 border-ink bg-surface p-5">
            <p className="text-sm text-muted">Gaji bersih per bulan (rata-rata)</p>
            <p className="text-4xl font-bold tabular-nums">{fmtIDR(r.takeHome)}</p>
            <p className="mt-1 text-sm text-muted">
              PPh 21 setahun {fmtIDR(r.tax)} · tarif efektif {r.effective.toFixed(2)}%
            </p>
          </div>

          <div className="rounded-xl border border-line bg-surface p-5 text-sm">
            <p className="mb-2 font-semibold">Rincian per bulan</p>
            {(
              [
                ["Gaji + tunjangan", r.fixed, false],
                ["BPJS Kesehatan (1%)", -r.kesEmp, true],
                ["JHT (2%)", -r.jhtEmp, true],
                ["Jaminan Pensiun (1%)", -r.jpEmp, true],
                ["PPh 21 (rata-rata)", -r.taxMonth, true],
              ] as const
            ).map(([k, val, cut]) => (
              <div key={k} className="flex justify-between border-b border-line/70 py-1.5 last:border-0">
                <span className="text-muted">{k}</span>
                <span className={`tabular-nums ${cut ? "text-maroon" : ""}`}>{fmtIDR(val)}</span>
              </div>
            ))}
            <div className="flex justify-between pt-2 font-semibold">
              <span>Diterima</span>
              <span className="tabular-nums">{fmtIDR(r.takeHome)}</span>
            </div>
          </div>

          <details className="rounded-xl border border-line bg-surface p-5 text-sm" open>
            <summary className="cursor-pointer font-semibold">Hitungan PPh 21 setahun</summary>
            <div className="mt-3 space-y-1">
              {(
                [
                  ["Penghasilan bruto setahun", r.grossYear],
                  ["Biaya jabatan (5%, maks 6 jt)", -r.positionCost],
                  ["Iuran JHT + JP pegawai", -r.pensionDeduction],
                  ["Penghasilan neto", r.netYear],
                  [`PTKP ${status}`, -r.ptkp],
                  ["PKP (dibulatkan ribuan)", r.pkp],
                ] as const
              ).map(([k, val]) => (
                <div key={k} className="flex justify-between">
                  <span className="text-muted">{k}</span>
                  <span className="tabular-nums">{fmtIDR(val)}</span>
                </div>
              ))}
            </div>
            {r.rows.length > 0 && (
              <table className="mt-3 w-full text-xs tabular-nums">
                <thead>
                  <tr className="text-muted">
                    <th className="py-1 text-left font-normal">Lapisan</th>
                    <th className="py-1 text-right font-normal">Tarif</th>
                    <th className="py-1 text-right font-normal">Pajak</th>
                  </tr>
                </thead>
                <tbody>
                  {r.rows.map((row) => (
                    <tr key={row.range} className="border-t border-line/70">
                      <td className="py-1">{row.range}</td>
                      <td className="py-1 text-right">{row.rate * 100}%</td>
                      <td className="py-1 text-right">{fmtIDR(row.tax)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {v.bpjsOn && (
              <p className="mt-3 text-xs text-muted">
                Bruto sudah termasuk premi JKK, JKM, dan BPJS Kesehatan 4% yang dibayar kantor ({fmtIDR(r.jkk + r.jkm + r.kesEr)}/bulan), karena menurut aturan itu dihitung sebagai penghasilan.
              </p>
            )}
          </details>

          {v.bpjsOn && (
            <div className="rounded-xl border border-line bg-surface p-5 text-sm">
              <p className="font-semibold">Biaya kantor untuk kamu per bulan</p>
              <p className="text-2xl font-bold tabular-nums">{fmtIDR(r.employerCost)}</p>
              <p className="text-xs text-muted">Gaji + tunjangan + BPJS bagian kantor (Kes 4%, JHT 3,7%, JP 2%, JKK, JKM 0,3%).</p>
            </div>
          )}

          <p className="flex gap-2 text-xs text-muted">
            <Info size={14} className="mt-0.5 flex-shrink-0" />
            Potongan PPh 21 di slip gaji Januari-November pakai tarif TER sehingga bisa beda tiap bulan, lalu dikoreksi di Desember. Total setahunnya sama dengan hitungan ini. Hasil ini perkiraan, bukan nasihat pajak.
          </p>
        </div>
      </div>
    </ToolLayout>
  );
}
