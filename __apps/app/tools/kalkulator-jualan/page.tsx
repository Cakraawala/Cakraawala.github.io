"use client";
import { useEffect, useState } from "react";
import { ArrowLeftRight, BadgePercent, Info, Plus, Scale, Tag, TrendingUp, X, Coins } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ToolTabs from "@/components/ToolTabs";
import NumberField from "@/components/NumberField";
import ShareResultButton from "@/components/ShareResultButton";
import { Big, CalcGrid as Grid, Panel, Rows, Warn, pill } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { fmtIDR, fmtNum } from "@/lib/format";
import {
  breakEven,
  compareMarkupMargin,
  discountPct,
  marginFromMarkup,
  markupFromMargin,
  num,
  profitAt,
  profitLoss,
  roi,
  sellingPrice,
  stackedDiscount,
} from "@/lib/jualan";

const TABS = [
  { key: "harga", label: "Harga jual", icon: Tag },
  { key: "diskon", label: "Diskon", icon: BadgePercent },
  { key: "markup", label: "Markup vs margin", icon: ArrowLeftRight },
  { key: "bep", label: "Titik impas (BEP)", icon: Scale },
  { key: "laba", label: "Untung rugi", icon: Coins },
  { key: "roi", label: "ROI", icon: TrendingUp },
] as const;
type Tab = (typeof TABS)[number]["key"];

const DEFAULT = {
  cost: "50000",
  target: "30",
  basis: "margin" as "margin" | "markup",
  feePct: "10",
  feeFixed: "1000",
  step: 500,
  price: "100000",
  discounts: ["50", "20"],
  before: "150000",
  after: "99000",
  mCost: "80000",
  mPrice: "100000",
  conv: "25",
  fixed: "6000000",
  bPrice: "25000",
  variable: "15000",
  revenue: "20000000",
  cogs: "12000000",
  expenses: "3000000",
  tax: "0,5",
  invest: "10000000",
  returned: "13000000",
  months: "12",
};
type State = typeof DEFAULT;

const pct = (n: number, d = 1) => (Number.isFinite(n) ? `${fmtNum(n, d)}%` : "-");
const PATH = "/tools/kalkulator-jualan";

export default function KalkulatorJualanPage() {
  const [tab, setTab] = useState<Tab>("harga");
  const [v, setV] = useLocalStorage<State>("kalkulator-jualan", DEFAULT);
  const set = (patch: Partial<State>) => setV((x) => ({ ...DEFAULT, ...x, ...patch }));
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
    <ToolLayout title="Kalkulator Jualan">
      <div className="space-y-6">
        <ToolTabs tabs={[...TABS]} value={tab} onChange={pick} label="Pilih hitungan" />
        {tab === "harga" && <Harga s={s} set={set} />}
        {tab === "diskon" && <Diskon s={s} set={set} />}
        {tab === "markup" && <Markup s={s} set={set} />}
        {tab === "bep" && <Bep s={s} set={set} />}
        {tab === "laba" && <Laba s={s} set={set} />}
        {tab === "roi" && <Roi s={s} set={set} />}
        <button onClick={() => setV(DEFAULT)} className="text-xs text-muted hover:text-maroon">
          Reset semua ke contoh
        </button>
      </div>
    </ToolLayout>
  );
}

type P = { s: State; set: (p: Partial<State>) => void };

function Harga({ s, set }: P) {
  const r = sellingPrice({ cost: num(s.cost), target: num(s.target), basis: s.basis, feePct: num(s.feePct), feeFixed: num(s.feeFixed), step: s.step });
  return (
    <Grid>
      <Panel>
        <NumberField label="Modal per produk (HPP)" prefix="Rp" value={s.cost} onChange={(x) => set({ cost: x })} hint="Harga beli atau biaya bahan + kemasan per unit." />
        <div>
          <span className="mb-1 block text-sm text-muted">Target untung dihitung dari</span>
          <div className="flex gap-2">
            <button className={pill(s.basis === "margin")} onClick={() => set({ basis: "margin" })}>
              Harga jual (margin)
            </button>
            <button className={pill(s.basis === "markup")} onClick={() => set({ basis: "markup" })}>
              Modal (markup)
            </button>
          </div>
        </div>
        <NumberField label={s.basis === "margin" ? "Target margin" : "Target markup"} kind="decimal" suffix="%" value={s.target} onChange={(x) => set({ target: x })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <NumberField label="Potongan marketplace" kind="decimal" suffix="%" value={s.feePct} onChange={(x) => set({ feePct: x })} hint="Admin + layanan + payment. Isi 0 kalau jual langsung." />
          <NumberField label="Biaya per pesanan" prefix="Rp" value={s.feeFixed} onChange={(x) => set({ feeFixed: x })} hint="Packing, biaya proses, dll." />
        </div>
        <div>
          <span className="mb-1 block text-sm text-muted">Bulatkan harga ke atas</span>
          <div className="flex flex-wrap gap-2">
            {[0, 100, 500, 1000].map((st) => (
              <button key={st} className={pill(s.step === st)} onClick={() => set({ step: st })}>
                {st ? `Rp${fmtNum(st)}` : "Tidak"}
              </button>
            ))}
          </div>
        </div>
      </Panel>
      <div className="space-y-4">
        {"error" in r ? (
          <Warn>{r.error}</Warn>
        ) : (
          <>
            <Big label="Pasang harga jual" value={fmtIDR(r.price)} sub={<>Untung bersih {fmtIDR(r.profit)} per produk setelah potongan.</>} tone={r.profit < 0 ? "bad" : undefined} />
            <Rows
              rows={[
                ["Harga jual", fmtIDR(r.price)],
                ["Modal", fmtIDR(-num(s.cost)), true],
                ["Potongan marketplace + biaya", fmtIDR(-r.feeAmount), true],
                ["Untung bersih", fmtIDR(r.profit)],
                ["Margin bersih (dari harga jual)", pct(r.margin)],
                ["Markup bersih (dari modal)", pct(r.markup)],
              ]}
            />
            <p className="flex gap-2 text-xs text-muted">
              <Info size={14} className="mt-0.5 flex-shrink-0" />
              Potongan marketplace dihitung dari harga jual, jadi harga harus dinaikkan lebih dari sekadar modal + persen. Cek angka potongan terbaru di aplikasi marketplace kamu, karena sering berubah dan beda per kategori.
            </p>
            <ShareResultButton
              filename="harga-jual"
              card={{
                kicker: "Kalkulator Jualan",
                headline: fmtIDR(r.price),
                sub: `Harga jual untuk modal ${fmtIDR(num(s.cost))}`,
                rows: [
                  ["Untung bersih", fmtIDR(r.profit)],
                  ["Margin", pct(r.margin)],
                  ["Potongan", `${s.feePct}% + ${fmtIDR(num(s.feeFixed))}`],
                ],
                path: PATH,
              }}
            />
          </>
        )}
      </div>
    </Grid>
  );
}

function Diskon({ s, set }: P) {
  const list = s.discounts.length ? s.discounts : [""];
  const d = stackedDiscount(num(s.price), list.map(num));
  const off = discountPct(num(s.before), num(s.after));
  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <section className="space-y-4">
        <h2 className="font-semibold">Diskon bertingkat</h2>
        <Panel>
          <NumberField label="Harga awal" prefix="Rp" value={s.price} onChange={(x) => set({ price: x })} />
          {list.map((x, i) => (
            <div key={i} className="flex items-end gap-2">
              <div className="flex-1">
                <NumberField label={`Diskon ${i + 1}`} kind="decimal" suffix="%" value={x} onChange={(val) => set({ discounts: list.map((y, k) => (k === i ? val : y)) })} />
              </div>
              {list.length > 1 && (
                <button onClick={() => set({ discounts: list.filter((_, k) => k !== i) })} className="mb-2 p-1.5 text-muted hover:text-maroon" aria-label="Hapus diskon">
                  <X size={16} />
                </button>
              )}
            </div>
          ))}
          {list.length < 5 && (
            <button className="btn-tool" onClick={() => set({ discounts: [...list, ""] })}>
              <Plus size={15} /> Tambah diskon
            </button>
          )}
        </Panel>
        <Big label="Harga akhir" value={fmtIDR(d.final)} sub={<>Hemat {fmtIDR(d.saved)}, total diskon {pct(d.totalPct)}</>} />
        {d.steps.length > 1 && (
          <p className="text-sm text-muted">
            Diskon {d.steps.map((x) => `${x.pct}%`).join(" + ")} bukan {fmtNum(d.steps.reduce((a, x) => a + x.pct, 0))}%. Diskon kedua dihitung dari harga yang sudah dipotong, jadi totalnya {pct(d.totalPct)}.
          </p>
        )}
      </section>
      <section className="space-y-4">
        <h2 className="font-semibold">Cari persen dari harga coret</h2>
        <Panel>
          <NumberField label="Harga sebelum (dicoret)" prefix="Rp" value={s.before} onChange={(x) => set({ before: x })} />
          <NumberField label="Harga sesudah" prefix="Rp" value={s.after} onChange={(x) => set({ after: x })} />
        </Panel>
        <Big label="Diskonnya" value={pct(off)} sub={<>Potongan {fmtIDR(num(s.before) - num(s.after))}</>} tone={off < 0 ? "bad" : undefined} />
        {off < 0 && <p className="text-sm text-maroon">Harga sesudah lebih mahal dari harga coret.</p>}
      </section>
    </div>
  );
}

function Markup({ s, set }: P) {
  const c = compareMarkupMargin(num(s.mCost), num(s.mPrice));
  const conv = num(s.conv);
  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <section className="space-y-4">
        <h2 className="font-semibold">Dari modal dan harga jual</h2>
        <Panel>
          <NumberField label="Modal" prefix="Rp" value={s.mCost} onChange={(x) => set({ mCost: x })} />
          <NumberField label="Harga jual" prefix="Rp" value={s.mPrice} onChange={(x) => set({ mPrice: x })} />
        </Panel>
        <div className="grid grid-cols-2 gap-3">
          <Big label="Markup" value={pct(c.markup)} sub="untung / modal" />
          <Big label="Margin" value={pct(c.margin)} sub="untung / harga jual" />
        </div>
        <p className="text-sm text-muted">Untung {fmtIDR(c.profit)}. Angka yang sama bisa disebut markup {pct(c.markup, 0)} atau margin {pct(c.margin, 0)}. Pastikan kamu dan supplier membicarakan yang sama.</p>
      </section>
      <section className="space-y-4">
        <h2 className="font-semibold">Ubah markup ke margin</h2>
        <Panel>
          <NumberField label="Persen" kind="decimal" suffix="%" value={s.conv} onChange={(x) => set({ conv: x })} />
          <p className="text-sm">
            Markup {pct(conv)} = margin <b>{pct(marginFromMarkup(conv))}</b>
            <br />
            Margin {pct(conv)} = markup <b>{conv >= 100 ? "tidak mungkin" : pct(markupFromMargin(conv))}</b>
          </p>
        </Panel>
        <table className="w-full rounded-xl border border-line bg-surface text-sm tabular-nums">
          <thead>
            <tr className="text-muted">
              <th className="px-4 py-2 text-left font-normal">Markup</th>
              <th className="px-4 py-2 text-right font-normal">Margin</th>
            </tr>
          </thead>
          <tbody>
            {[10, 20, 25, 30, 50, 75, 100, 150, 200].map((m) => (
              <tr key={m} className="border-t border-line/70">
                <td className="px-4 py-1.5">{m}%</td>
                <td className="px-4 py-1.5 text-right">{pct(marginFromMarkup(m))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Bep({ s, set }: P) {
  const fixed = num(s.fixed);
  const price = num(s.bPrice);
  const variable = num(s.variable);
  const b = breakEven(fixed, price, variable);
  return (
    <Grid>
      <Panel>
        <NumberField label="Biaya tetap per bulan" prefix="Rp" value={s.fixed} onChange={(x) => set({ fixed: x })} hint="Sewa, gaji, listrik, internet, cicilan alat. Tetap dibayar walau sepi." />
        <NumberField label="Harga jual per unit" prefix="Rp" value={s.bPrice} onChange={(x) => set({ bPrice: x })} />
        <NumberField label="Biaya per unit" prefix="Rp" value={s.variable} onChange={(x) => set({ variable: x })} hint="Bahan, kemasan, ongkir yang ditanggung, potongan per transaksi." />
      </Panel>
      <div className="space-y-4">
        {"error" in b ? (
          <Warn>{b.error}</Warn>
        ) : (
          <>
            <Big label="Balik modal setelah terjual" value={`${fmtNum(b.units, 0)} unit`} sub={<>Omzet {fmtIDR(b.revenue)} per bulan, sekitar {fmtNum(Math.ceil(b.units / 30), 0)} unit per hari.</>} />
            <Rows
              rows={[
                ["Sisa untuk tutup biaya tetap per unit", fmtIDR(b.contribution)],
                ["Persentase dari harga jual", pct(b.contributionPct)],
              ]}
            />
            <table className="w-full rounded-xl border border-line bg-surface text-sm tabular-nums">
              <thead>
                <tr className="text-muted">
                  <th className="px-4 py-2 text-left font-normal">Kalau terjual</th>
                  <th className="px-4 py-2 text-right font-normal">Untung / rugi</th>
                </tr>
              </thead>
              <tbody>
                {[0.5, 0.75, 1, 1.25, 1.5, 2].map((f) => {
                  const u = Math.round(b.units * f);
                  const p = profitAt(u, fixed, price, variable);
                  return (
                    <tr key={f} className={`border-t border-line/70 ${f === 1 ? "font-semibold" : ""}`}>
                      <td className="px-4 py-1.5">{fmtNum(u, 0)} unit</td>
                      <td className={`px-4 py-1.5 text-right ${p < 0 ? "text-maroon" : p > 0 ? "text-term" : ""}`}>{fmtIDR(p)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <ShareResultButton
              filename="titik-impas"
              card={{
                kicker: "Titik impas (BEP)",
                headline: `${fmtNum(b.units, 0)} unit`,
                sub: `Jumlah terjual per bulan supaya balik modal`,
                rows: [
                  ["Biaya tetap", fmtIDR(fixed)],
                  ["Harga jual", fmtIDR(price)],
                  ["Biaya per unit", fmtIDR(variable)],
                  ["Omzet impas", fmtIDR(b.revenue)],
                ],
                path: PATH,
              }}
            />
          </>
        )}
      </div>
    </Grid>
  );
}

function Laba({ s, set }: P) {
  const revenue = num(s.revenue);
  const p = profitLoss(revenue, num(s.cogs), num(s.expenses), num(s.tax));
  const loss = p.net < 0;
  return (
    <Grid>
      <Panel>
        <NumberField label="Omzet (total penjualan)" prefix="Rp" value={s.revenue} onChange={(x) => set({ revenue: x })} />
        <NumberField label="Modal barang terjual (HPP)" prefix="Rp" value={s.cogs} onChange={(x) => set({ cogs: x })} />
        <NumberField label="Biaya operasional" prefix="Rp" value={s.expenses} onChange={(x) => set({ expenses: x })} hint="Sewa, gaji, iklan, listrik, ongkir yang ditanggung." />
        <NumberField label="Pajak dari omzet" kind="decimal" suffix="%" value={s.tax} onChange={(x) => set({ tax: x })} hint="UMKM yang memakai PPh final: 0,5% dari omzet (PP 55/2022). Isi 0 kalau tidak dipakai." />
      </Panel>
      <div className="space-y-4">
        <Big label={loss ? "Rugi bersih" : "Laba bersih"} value={fmtIDR(p.net)} sub={<>Margin bersih {pct(p.netMargin)}</>} tone={loss ? "bad" : "good"} />
        <Rows
          rows={[
            ["Omzet", fmtIDR(revenue)],
            ["Modal barang (HPP)", fmtIDR(-num(s.cogs)), true],
            ["Laba kotor", `${fmtIDR(p.gross)} (${pct(p.grossMargin)})`],
            ["Biaya operasional", fmtIDR(-num(s.expenses)), true],
            ["Pajak", fmtIDR(-p.tax), true],
            ["Laba bersih", fmtIDR(p.net)],
          ]}
        />
        <ShareResultButton
          filename="untung-rugi"
          card={{
            kicker: "Laporan untung rugi",
            headline: fmtIDR(p.net),
            sub: `${loss ? "Rugi" : "Laba"} bersih, margin ${pct(p.netMargin)}`,
            tone: loss ? "maroon" : "term",
            rows: [
              ["Omzet", fmtIDR(revenue)],
              ["Laba kotor", fmtIDR(p.gross)],
              ["Biaya operasional", fmtIDR(num(s.expenses))],
              ["Pajak", fmtIDR(p.tax)],
            ],
            path: PATH,
          }}
        />
      </div>
    </Grid>
  );
}

function Roi({ s, set }: P) {
  const r = roi(num(s.invest), num(s.returned), num(s.months));
  return (
    <Grid>
      <Panel>
        <NumberField label="Modal yang dikeluarkan" prefix="Rp" value={s.invest} onChange={(x) => set({ invest: x })} hint="Misalnya beli mesin, stok awal, atau biaya iklan." />
        <NumberField label="Total uang yang kembali" prefix="Rp" value={s.returned} onChange={(x) => set({ returned: x })} hint="Termasuk modalnya. Contoh: modal 10 jt, kembali 13 jt." />
        <NumberField label="Dalam berapa bulan" kind="int" suffix="bulan" value={s.months} onChange={(x) => set({ months: x })} />
      </Panel>
      <div className="space-y-4">
        {"error" in r ? (
          <Warn>{r.error}</Warn>
        ) : (
          <>
            <Big label="ROI" value={pct(r.pct)} sub={<>{r.gain >= 0 ? "Untung" : "Rugi"} {fmtIDR(Math.abs(r.gain))}</>} tone={r.gain < 0 ? "bad" : "good"} />
            <Rows
              rows={[
                ["Setara per tahun", Number.isFinite(r.annual) ? pct(r.annual) : "-"],
                ["Modal kembali dalam", Number.isFinite(r.paybackMonths) ? `${fmtNum(r.paybackMonths, 1)} bulan` : "-"],
              ]}
            />
            <p className="flex gap-2 text-xs text-muted">
              <Info size={14} className="mt-0.5 flex-shrink-0" />
              &quot;Setara per tahun&quot; memakai bunga majemuk, jadi bisa dibandingkan dengan bunga deposito atau imbal hasil reksa dana. Modal kembali dihitung dengan anggapan uang masuk rata tiap bulan.
            </p>
          </>
        )}
      </div>
    </Grid>
  );
}
