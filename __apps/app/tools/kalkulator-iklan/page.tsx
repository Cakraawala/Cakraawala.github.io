"use client";
import { useEffect, useState } from "react";
import { ChartColumn, Info, ShieldAlert, Target, TrendingUp } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ToolTabs from "@/components/ToolTabs";
import NumberField from "@/components/NumberField";
import ShareResultButton from "@/components/ShareResultButton";
import { Big, CalcGrid, Panel, Rows, Warn } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { fmtIDR, fmtNum } from "@/lib/format";
import { num } from "@/lib/jualan";
import { adMetrics, breakEvenRoas, budgetPlan, maxCpa, scaleTable } from "@/lib/ads";

const TABS = [
  { key: "hasil", label: "Baca hasil iklan", icon: ChartColumn },
  { key: "budget", label: "Rencana budget", icon: Target },
  { key: "impas", label: "Batas aman", icon: ShieldAlert },
  { key: "skala", label: "Simulasi naik budget", icon: TrendingUp },
] as const;
type Tab = (typeof TABS)[number]["key"];

const DEFAULT = {
  spend: "1500000",
  impressions: "85000",
  reach: "40000",
  clicks: "1400",
  results: "28",
  revenue: "4200000",
  target: "100",
  price: "150000",
  cvr: "2,5",
  ctr: "1,5",
  cpm: "18000",
  days: "30",
  tax: "11",
  margin: "40",
  budget: "3000000",
  cpa: "50000",
  rise: "20",
};
type State = typeof DEFAULT;
type P = { s: State; set: (p: Partial<State>) => void };

const PATH = "/tools/kalkulator-iklan";
const ok = (n: number) => Number.isFinite(n);
const rp = (n: number) => (ok(n) ? fmtIDR(n) : "-");
const pct = (n: number, d = 2) => (ok(n) ? `${fmtNum(n, d)}%` : "-");
const x = (n: number) => (ok(n) ? `${fmtNum(n, 2)}x` : "-");

export default function KalkulatorIklanPage() {
  const [tab, setTab] = useState<Tab>("hasil");
  const [v, setV] = useLocalStorage<State>("kalkulator-iklan", DEFAULT);
  const set = (patch: Partial<State>) => setV((y) => ({ ...DEFAULT, ...y, ...patch }));
  const s = { ...DEFAULT, ...v };

  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (TABS.some((t) => t.key === h)) setTab(h as Tab);
  }, []);
  const pick = (k: Tab) => {
    setTab(k);
    history.replaceState(null, "", `#${k}`);
  };

  return (
    <ToolLayout title="Kalkulator Iklan Meta">
      <div className="space-y-6">
        <ToolTabs tabs={[...TABS]} value={tab} onChange={pick} label="Pilih hitungan" />
        {tab === "hasil" && <Hasil s={s} set={set} />}
        {tab === "budget" && <Budget s={s} set={set} />}
        {tab === "impas" && <Impas s={s} set={set} />}
        {tab === "skala" && <Skala s={s} set={set} />}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted">Angka contoh hanya ilustrasi. Pakai angka dari Ads Manager kamu sendiri.</p>
          <button onClick={() => setV(DEFAULT)} className="text-xs text-muted hover:text-maroon">
            Reset semua ke contoh
          </button>
        </div>
      </div>
    </ToolLayout>
  );
}

function Hasil({ s, set }: P) {
  const m = adMetrics({ spend: num(s.spend), impressions: num(s.impressions), reach: num(s.reach), clicks: num(s.clicks), results: num(s.results), revenue: num(s.revenue) });
  const margin = num(s.margin);
  const beRoas = breakEvenRoas(margin);
  const safe = ok(m.roas) && m.roas >= beRoas;
  return (
    <CalcGrid>
      <Panel>
        <p className="text-sm">Salin angka dari kolom Ads Manager untuk satu kampanye atau periode.</p>
        <NumberField label="Jumlah dibelanjakan (Amount spent)" prefix="Rp" value={s.spend} onChange={(v) => set({ spend: v })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <NumberField label="Impresi" kind="int" value={s.impressions} onChange={(v) => set({ impressions: v })} />
          <NumberField label="Jangkauan (Reach)" kind="int" value={s.reach} onChange={(v) => set({ reach: v })} />
          <NumberField label="Klik tautan" kind="int" value={s.clicks} onChange={(v) => set({ clicks: v })} />
          <NumberField label="Hasil (pembelian / chat)" kind="int" value={s.results} onChange={(v) => set({ results: v })} />
        </div>
        <NumberField label="Omzet dari iklan" prefix="Rp" value={s.revenue} onChange={(v) => set({ revenue: v })} hint="Kalau hasilnya chat WhatsApp, isi omzet dari chat yang jadi beli." />
        <NumberField label="Margin produk (setelah modal)" kind="decimal" suffix="%" value={s.margin} onChange={(v) => set({ margin: v })} hint="Dipakai untuk cek apakah iklan ini untung." />
      </Panel>
      <div className="space-y-4">
        <Big label="ROAS" value={x(m.roas)} sub={ok(m.roas) ? <>Tiap Rp1 iklan menghasilkan omzet Rp{fmtNum(m.roas, 2)}. Impas di {x(beRoas)}.</> : "Isi biaya dan omzet."} tone={ok(m.roas) ? (safe ? "good" : "bad") : undefined} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {(
            [
              ["CPM", rp(m.cpm), "biaya per 1.000 tayangan"],
              ["CTR", pct(m.ctr), "yang klik dari yang lihat"],
              ["CPC", rp(m.cpc), "biaya per klik"],
              ["Konversi", pct(m.cvr), "yang jadi hasil dari klik"],
              ["CPA", rp(m.cpa), "biaya per hasil"],
              ["Frekuensi", ok(m.frequency) ? fmtNum(m.frequency, 2) : "-", "rata-rata dilihat per orang"],
            ] as const
          ).map(([k, val, hint]) => (
            <div key={k} className="rounded-xl border border-line bg-surface p-3">
              <p className="text-xs text-muted">{k}</p>
              <p className="text-lg font-bold tabular-nums">{val}</p>
              <p className="text-xs text-muted">{hint}</p>
            </div>
          ))}
        </div>
        <Rows
          rows={[
            ["Nilai rata-rata per hasil", rp(m.aov)],
            ["Untung setelah modal produk dan iklan", rp((num(s.revenue) * margin) / 100 - num(s.spend))],
          ]}
        />
        {ok(m.frequency) && m.frequency > 3.5 && <p className="text-sm text-maroon">Frekuensi di atas 3,5: orang yang sama sudah sering melihat iklan ini. Biasanya CTR mulai turun, coba ganti materi iklan atau perluas audiens.</p>}
        <ShareResultButton
          filename="hasil-iklan"
          card={{
            kicker: "Kalkulator Iklan Meta",
            headline: `ROAS ${x(m.roas)}`,
            sub: `Belanja iklan ${rp(num(s.spend))}, omzet ${rp(num(s.revenue))}`,
            tone: safe ? "term" : "maroon",
            rows: [
              ["CPM", rp(m.cpm)],
              ["CTR", pct(m.ctr)],
              ["CPC", rp(m.cpc)],
              ["CPA", rp(m.cpa)],
              ["ROAS impas", x(beRoas)],
            ],
            path: PATH,
          }}
        />
      </div>
    </CalcGrid>
  );
}

function Budget({ s, set }: P) {
  const p = budgetPlan({ targetSales: num(s.target), price: num(s.price), cvr: num(s.cvr), ctr: num(s.ctr), cpm: num(s.cpm), days: num(s.days), taxPct: num(s.tax), marginPct: num(s.margin) });
  return (
    <CalcGrid>
      <Panel>
        <div className="grid gap-3 sm:grid-cols-2">
          <NumberField label="Target terjual" kind="int" suffix="order" value={s.target} onChange={(v) => set({ target: v })} />
          <NumberField label="Dalam" kind="int" suffix="hari" value={s.days} onChange={(v) => set({ days: v })} />
        </div>
        <NumberField label="Harga jual rata-rata" prefix="Rp" value={s.price} onChange={(v) => set({ price: v })} />
        <div className="grid gap-3 sm:grid-cols-3">
          <NumberField label="CPM" prefix="Rp" value={s.cpm} onChange={(v) => set({ cpm: v })} />
          <NumberField label="CTR" kind="decimal" suffix="%" value={s.ctr} onChange={(v) => set({ ctr: v })} />
          <NumberField label="Konversi" kind="decimal" suffix="%" value={s.cvr} onChange={(v) => set({ cvr: v })} />
        </div>
        <p className="text-xs text-muted">Pakai angka dari kampanye kamu sebelumnya (tab Baca hasil iklan). Kalau belum pernah beriklan, mulai dengan budget kecil dulu untuk dapat angka aslinya.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <NumberField label="PPN atas iklan" kind="decimal" suffix="%" value={s.tax} onChange={(v) => set({ tax: v })} hint="Meta menambahkan PPN di tagihan. Cek persennya di invoice kamu." />
          <NumberField label="Margin produk" kind="decimal" suffix="%" value={s.margin} onChange={(v) => set({ margin: v })} />
        </div>
      </Panel>
      <div className="space-y-4">
        {"error" in p ? (
          <Warn>{p.error}</Warn>
        ) : (
          <>
            <Big label="Budget yang dibutuhkan" value={rp(p.total)} sub={<>Sekitar {rp(p.daily)} per hari, sudah termasuk PPN {rp(p.tax)}.</>} />
            <Rows
              rows={[
                ["Impresi yang dibutuhkan", fmtNum(p.impressions, 0)],
                ["Klik yang dibutuhkan", fmtNum(p.clicks, 0)],
                ["Perkiraan CPC", rp(p.cpc)],
                ["Biaya per order (CPA)", rp(p.cpa)],
                ["Omzet", rp(p.revenue)],
                ["ROAS", x(p.roas)],
                [p.profit >= 0 ? "Untung setelah modal + iklan" : "Rugi setelah modal + iklan", rp(p.profit), p.profit < 0],
              ]}
            />
            {p.profit < 0 && <Warn>Dengan angka ini iklannya rugi. Naikkan harga atau margin, perbaiki konversi halaman jualan, atau cari materi iklan dengan CTR lebih tinggi.</Warn>}
            <ShareResultButton
              filename="rencana-budget-iklan"
              card={{
                kicker: "Rencana budget iklan",
                headline: rp(p.total),
                sub: `untuk ${fmtNum(num(s.target), 0)} order dalam ${s.days} hari`,
                rows: [
                  ["Per hari", rp(p.daily)],
                  ["CPA", rp(p.cpa)],
                  ["Omzet", rp(p.revenue)],
                  ["ROAS", x(p.roas)],
                ],
                path: PATH,
              }}
            />
          </>
        )}
      </div>
    </CalcGrid>
  );
}

function Impas({ s, set }: P) {
  const margin = num(s.margin);
  const price = num(s.price);
  const be = breakEvenRoas(margin);
  return (
    <CalcGrid>
      <Panel>
        <NumberField label="Harga jual" prefix="Rp" value={s.price} onChange={(v) => set({ price: v })} />
        <NumberField label="Margin setelah modal produk" kind="decimal" suffix="%" value={s.margin} onChange={(v) => set({ margin: v })} hint="Harga jual dikurangi modal, ongkir yang ditanggung, dan potongan lain, dibagi harga jual." />
        <p className="flex gap-2 text-xs text-muted">
          <Info size={14} className="mt-0.5 flex-shrink-0" />
          Belum tahu margin? Hitung dulu di Kalkulator Jualan tab Harga jual.
        </p>
      </Panel>
      <div className="space-y-4">
        <Big label="ROAS minimal supaya tidak rugi" value={x(be)} sub={<>Di bawah angka ini, setiap order dari iklan menggerus modal.</>} />
        <Rows
          rows={[
            ["Biaya iklan maksimal per order (CPA)", rp(maxCpa(price, margin))],
            ["CPA kalau mau sisa setengah untungnya", rp(maxCpa(price, margin) / 2)],
            ["Target ROAS kalau mau sisa setengah untungnya", x(be * 2)],
          ]}
        />
        <table className="w-full rounded-xl border border-line bg-surface text-sm tabular-nums">
          <thead>
            <tr className="text-muted">
              <th className="px-4 py-2 text-left font-normal">Margin</th>
              <th className="px-4 py-2 text-right font-normal">ROAS impas</th>
            </tr>
          </thead>
          <tbody>
            {[20, 30, 40, 50, 60, 70].map((mg) => (
              <tr key={mg} className={`border-t border-line/70 ${mg === margin ? "font-semibold" : ""}`}>
                <td className="px-4 py-1.5">{mg}%</td>
                <td className="px-4 py-1.5 text-right">{x(breakEvenRoas(mg))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </CalcGrid>
  );
}

function Skala({ s, set }: P) {
  const rows = scaleTable(num(s.budget), num(s.cpa), num(s.price), num(s.margin), num(s.rise));
  return (
    <div className="space-y-4">
      <Panel>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <NumberField label="Budget sekarang" prefix="Rp" value={s.budget} onChange={(v) => set({ budget: v })} />
          <NumberField label="CPA sekarang" prefix="Rp" value={s.cpa} onChange={(v) => set({ cpa: v })} />
          <NumberField label="Harga jual" prefix="Rp" value={s.price} onChange={(v) => set({ price: v })} />
          <NumberField label="Margin" kind="decimal" suffix="%" value={s.margin} onChange={(v) => set({ margin: v })} />
          <NumberField label="CPA naik tiap budget 2x" kind="decimal" suffix="%" value={s.rise} onChange={(v) => set({ rise: v })} />
        </div>
      </Panel>
      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full min-w-[640px] text-sm tabular-nums">
          <thead>
            <tr className="text-muted">
              {["Budget", "CPA", "Order", "Omzet", "ROAS", "Untung"].map((h, i) => (
                <th key={h} className={`px-4 py-2 font-normal ${i ? "text-right" : "text-left"}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.factor} className={`border-t border-line/70 ${r.factor === 1 ? "font-semibold" : ""}`}>
                <td className="px-4 py-2">
                  {rp(r.budget)} <span className="text-xs font-normal text-muted">({fmtNum(r.factor, 1)}x)</span>
                </td>
                <td className="px-4 py-2 text-right">{rp(r.cpa)}</td>
                <td className="px-4 py-2 text-right">{fmtNum(r.sales, 0)}</td>
                <td className="px-4 py-2 text-right">{rp(r.revenue)}</td>
                <td className="px-4 py-2 text-right">{x(r.roas)}</td>
                <td className={`px-4 py-2 text-right ${r.profit < 0 ? "text-maroon" : "text-term"}`}>{rp(r.profit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="flex gap-2 text-xs text-muted">
        <Info size={14} className="mt-0.5 flex-shrink-0" />
        Ini simulasi, bukan ramalan. Saat budget dinaikkan, iklan menjangkau orang yang kurang tertarik sehingga biaya per order biasanya naik. Persen kenaikannya bisa kamu sesuaikan dari pengalaman kampanye sendiri. Naikkan budget bertahap, sekitar 20% tiap beberapa hari.
      </p>
    </div>
  );
}
