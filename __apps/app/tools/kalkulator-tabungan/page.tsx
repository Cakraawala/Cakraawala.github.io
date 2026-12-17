"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { LifeBuoy, PiggyBank, Repeat, Target, TrendingDown, TrendingUp } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ToolTabs from "@/components/ToolTabs";
import NumberField from "@/components/NumberField";
import ShareResultButton from "@/components/ShareResultButton";
import { Big, CalcGrid as Grid, Panel, Rows, Warn, pill } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { fmtIDR, fmtNum } from "@/lib/format";
import { num } from "@/lib/jualan";
import {
  EMERGENCY_MONTHS,
  cagr,
  compound,
  dca,
  doublingYears,
  emergencyFund,
  inflation,
  monthlyForTarget,
  monthsToTarget,
  parsePrices,
  realReturn,
  type YearRow,
} from "@/lib/tabungan";

const TABS = [
  { key: "majemuk", label: "Bunga majemuk", icon: PiggyBank },
  { key: "target", label: "Target tabungan", icon: Target },
  { key: "darurat", label: "Dana darurat", icon: LifeBuoy },
  { key: "inflasi", label: "Inflasi", icon: TrendingDown },
  { key: "dca", label: "DCA", icon: Repeat },
  { key: "cagr", label: "Imbal hasil", icon: TrendingUp },
] as const;
type Tab = (typeof TABS)[number]["key"];

const DEFAULT = {
  initial: "5000000",
  monthly: "1000000",
  rate: "6",
  years: "10",
  timing: "end" as "start" | "end",
  target: "100000000",
  tYears: "5",
  tRate: "5",
  tInitial: "10000000",
  tMonthly: "1500000",
  expense: "5000000",
  months: "6",
  saved: "10000000",
  saving: "1500000",
  infAmount: "1000000",
  infRate: "3",
  infYears: "10",
  infReturn: "6",
  dcaAmount: "500000",
  prices: "1000\n950\n900\n1020\n1100\n980\n1050\n1150\n1120\n1200\n1180\n1250",
  cStart: "10000000",
  cEnd: "16000000",
  cYears: "5",
};
type State = typeof DEFAULT;
type P = { s: State; set: (p: Partial<State>) => void };

const pct = (n: number, d = 2) => (Number.isFinite(n) ? `${fmtNum(n, d)}%` : "-");
const PATH = "/tools/kalkulator-tabungan";

export default function KalkulatorTabunganPage() {
  const [tab, setTab] = useState<Tab>("majemuk");
  const [v, setV] = useLocalStorage<State>("kalkulator-tabungan", DEFAULT);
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
    <ToolLayout title="Kalkulator Tabungan & Investasi">
      <div className="space-y-6">
        <ToolTabs tabs={[...TABS]} value={tab} onChange={pick} label="Pilih hitungan" />
        {tab === "majemuk" && <Majemuk s={s} set={set} />}
        {tab === "target" && <TargetTab s={s} set={set} />}
        {tab === "darurat" && <Darurat s={s} set={set} />}
        {tab === "inflasi" && <Inflasi s={s} set={set} />}
        {tab === "dca" && <Dca s={s} set={set} />}
        {tab === "cagr" && <Cagr s={s} set={set} />}
        <p className="text-xs text-muted">
          Ini simulasi dengan imbal hasil tetap. Hasil investasi asli naik turun dan tidak dijamin. Belum menghitung pajak bunga dan biaya.{" "}
          <button onClick={() => setV(DEFAULT)} className="underline hover:text-maroon">
            Reset ke contoh
          </button>
        </p>
      </div>
    </ToolLayout>
  );
}

function YearBars({ rows }: { rows: YearRow[] }) {
  const max = Math.max(...rows.map((r) => r.balance), 1);
  const step = Math.ceil(rows.length / 15);
  const shown = rows.filter((_, i) => i % step === step - 1 || i === rows.length - 1);
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="mb-2 flex gap-4 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-ink/70" /> Setoran
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-term" /> Bunga
        </span>
      </div>
      <div className="flex h-40 items-end gap-1">
        {shown.map((r) => (
          <div key={r.year} className="flex h-full min-w-0 flex-1 flex-col justify-end" title={`Tahun ${r.year}: ${fmtIDR(r.balance)}`}>
            <div className="w-full rounded-t-sm bg-term" style={{ height: `${(Math.max(0, r.interest) / max) * 100}%` }} />
            <div className="w-full bg-ink/70" style={{ height: `${(Math.min(r.deposits, r.balance) / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1 text-center text-[10px] text-muted">
        {shown.map((r) => (
          <span key={r.year} className="min-w-0 flex-1 truncate">
            {r.year}
          </span>
        ))}
      </div>
    </div>
  );
}

function Majemuk({ s, set }: P) {
  const r = compound({ initial: num(s.initial), monthly: num(s.monthly), ratePct: num(s.rate), years: Math.min(60, num(s.years)), timing: s.timing });
  const dbl = doublingYears(num(s.rate));
  return (
    <Grid>
      <Panel>
        <NumberField label="Uang awal" prefix="Rp" value={s.initial} onChange={(x) => set({ initial: x })} />
        <NumberField label="Setoran per bulan" prefix="Rp" value={s.monthly} onChange={(x) => set({ monthly: x })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <NumberField label="Imbal hasil per tahun" kind="decimal" suffix="%" value={s.rate} onChange={(x) => set({ rate: x })} hint="Isi sesuai produkmu (bunga deposito, perkiraan imbal reksa dana, dll)." />
          <NumberField label="Lama menabung" kind="decimal" suffix="tahun" value={s.years} onChange={(x) => set({ years: x })} hint="Maksimal 60 tahun." />
        </div>
        <div>
          <span className="mb-1 block text-sm text-muted">Setor di</span>
          <div className="flex gap-2">
            <button className={pill(s.timing === "start")} onClick={() => set({ timing: "start" })}>
              Awal bulan
            </button>
            <button className={pill(s.timing === "end")} onClick={() => set({ timing: "end" })}>
              Akhir bulan
            </button>
          </div>
        </div>
      </Panel>
      <div className="space-y-4">
        <Big label={`Uang setelah ${fmtNum(num(s.years), 1)} tahun`} value={fmtIDR(r.final)} sub={<>Dari bunga {fmtIDR(r.interest)}, sisanya setoranmu sendiri.</>} tone="good" />
        <Rows
          rows={[
            ["Total setoran", fmtIDR(r.deposits)],
            ["Total bunga", fmtIDR(r.interest)],
            ["Bunga dibanding setoran", pct(r.deposits > 0 ? (r.interest / r.deposits) * 100 : NaN, 1)],
            ["Uang jadi 2x dalam", Number.isFinite(dbl.exact) ? `${fmtNum(dbl.exact, 1)} tahun` : "-"],
          ]}
        />
        {r.rows.length > 1 && <YearBars rows={r.rows} />}
        <p className="text-sm text-muted">
          Bandingkan dengan uang yang sama kalau dipakai judi online di{" "}
          <Link href="/tools/money-drain" className="underline hover:text-maroon">
            Money Drain
          </Link>
          .
        </p>
        <ShareResultButton
          filename="bunga-majemuk"
          card={{
            kicker: "Bunga majemuk",
            headline: fmtIDR(r.final),
            sub: `Setor ${fmtIDR(num(s.monthly))}/bulan selama ${fmtNum(num(s.years), 1)} tahun, imbal hasil ${s.rate}% per tahun`,
            rows: [
              ["Total setoran", fmtIDR(r.deposits)],
              ["Total bunga", fmtIDR(r.interest)],
            ],
            path: PATH,
          }}
        />
      </div>
    </Grid>
  );
}

function TargetTab({ s, set }: P) {
  const target = num(s.target);
  const need = monthlyForTarget(target, num(s.tInitial), num(s.tRate), num(s.tYears));
  const m = monthsToTarget(target, num(s.tInitial), num(s.tMonthly), num(s.tRate));
  return (
    <Grid>
      <Panel>
        <NumberField label="Target uang" prefix="Rp" value={s.target} onChange={(x) => set({ target: x })} hint="Misalnya DP rumah, biaya nikah, atau dana pendidikan." />
        <NumberField label="Sudah punya" prefix="Rp" value={s.tInitial} onChange={(x) => set({ tInitial: x })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <NumberField label="Ingin tercapai dalam" kind="decimal" suffix="tahun" value={s.tYears} onChange={(x) => set({ tYears: x })} />
          <NumberField label="Imbal hasil per tahun" kind="decimal" suffix="%" value={s.tRate} onChange={(x) => set({ tRate: x })} />
        </div>
        <NumberField label="Atau: sanggup setor per bulan" prefix="Rp" value={s.tMonthly} onChange={(x) => set({ tMonthly: x })} hint="Untuk menghitung berapa lama sampai target." />
      </Panel>
      <div className="space-y-4">
        <Big label="Perlu setor per bulan" value={fmtIDR(need)} sub={need === 0 ? "Uang yang sudah ada cukup, tinggal didiamkan." : `Selama ${fmtNum(num(s.tYears), 1)} tahun untuk sampai ${fmtIDR(target)}.`} />
        <Rows
          rows={[
            ["Kalau setor " + fmtIDR(num(s.tMonthly)) + "/bulan", m === null ? "Tidak tercapai dalam 100 tahun" : `${Math.floor(m / 12)} tahun ${m % 12} bulan`],
            ["Total setoran (sesuai target waktu)", fmtIDR(num(s.tInitial) + need * Math.round(num(s.tYears) * 12))],
          ]}
        />
      </div>
    </Grid>
  );
}

function Darurat({ s, set }: P) {
  const r = emergencyFund(num(s.expense), num(s.months), num(s.saved), num(s.saving));
  return (
    <Grid>
      <Panel>
        <NumberField label="Pengeluaran wajib per bulan" prefix="Rp" value={s.expense} onChange={(x) => set({ expense: x })} hint="Makan, sewa, cicilan, listrik, transport. Bukan gaya hidup." />
        <div>
          <span className="mb-1 block text-sm text-muted">Patokan umum</span>
          <div className="flex flex-wrap gap-2">
            {EMERGENCY_MONTHS.map((e) => (
              <button key={e.key} className={pill(num(s.months) === e.months)} onClick={() => set({ months: String(e.months) })}>
                {e.label} ({e.months} bulan)
              </button>
            ))}
          </div>
        </div>
        <NumberField label="Jumlah bulan" kind="int" suffix="bulan" value={s.months} onChange={(x) => set({ months: x })} hint="Pekerja lepas atau penghasilan tidak tetap sebaiknya lebih banyak." />
        <div className="grid gap-3 sm:grid-cols-2">
          <NumberField label="Dana darurat sekarang" prefix="Rp" value={s.saved} onChange={(x) => set({ saved: x })} />
          <NumberField label="Bisa sisihkan per bulan" prefix="Rp" value={s.saving} onChange={(x) => set({ saving: x })} />
        </div>
      </Panel>
      <div className="space-y-4">
        <Big label="Dana darurat ideal" value={fmtIDR(r.need)} sub={r.gap === 0 ? "Sudah terpenuhi." : `Kurang ${fmtIDR(r.gap)}.`} tone={r.gap === 0 ? "good" : undefined} />
        <div className="rounded-xl border border-line bg-surface p-4">
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-muted">Terkumpul</span>
            <span className="tabular-nums">{fmtNum(r.progress * 100, 0)}%</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-term" style={{ width: `${r.progress * 100}%` }} />
          </div>
        </div>
        <Rows rows={[["Waktu sampai terpenuhi", r.monthsToGo === null ? "Isi jumlah yang bisa disisihkan" : r.monthsToGo === 0 ? "Sudah" : `${r.monthsToGo} bulan`]]} />
        <p className="text-sm text-muted">Simpan di tempat yang aman dan bisa dicairkan cepat, misalnya tabungan terpisah atau reksa dana pasar uang.</p>
      </div>
    </Grid>
  );
}

function Inflasi({ s, set }: P) {
  const r = inflation(num(s.infAmount), num(s.infRate), num(s.infYears));
  const real = realReturn(num(s.infReturn), num(s.infRate));
  return (
    <Grid>
      <Panel>
        <NumberField label="Harga barang atau jumlah uang hari ini" prefix="Rp" value={s.infAmount} onChange={(x) => set({ infAmount: x })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <NumberField label="Inflasi per tahun" kind="decimal" suffix="%" value={s.infRate} onChange={(x) => set({ infRate: x })} hint="Cek angka terbaru di situs BPS atau BI." />
          <NumberField label="Dalam berapa tahun" kind="decimal" suffix="tahun" value={s.infYears} onChange={(x) => set({ infYears: x })} />
        </div>
        <NumberField label="Imbal hasil tabungan/investasimu" kind="decimal" suffix="%" value={s.infReturn} onChange={(x) => set({ infReturn: x })} hint="Untuk melihat apakah uangmu menang dari inflasi." />
      </Panel>
      <div className="space-y-4">
        <Big label={`Harga yang sama ${fmtNum(num(s.infYears), 1)} tahun lagi`} value={fmtIDR(r.futureCost)} sub={`Uang ${fmtIDR(num(s.infAmount))} nanti hanya senilai ${fmtIDR(r.buyingPower)} hari ini.`} tone="bad" />
        <Rows
          rows={[
            ["Daya beli hilang", pct(r.lossPct, 1), true],
            ["Imbal hasil riil (setelah inflasi)", pct(real)],
          ]}
        />
        {real < 0 && <Warn>Imbal hasilmu di bawah inflasi. Uangnya bertambah, tapi yang bisa dibeli makin sedikit.</Warn>}
      </div>
    </Grid>
  );
}

function Dca({ s, set }: P) {
  const prices = parsePrices(s.prices);
  const r = dca(prices, num(s.dcaAmount));
  return (
    <Grid>
      <Panel>
        <NumberField label="Beli tiap periode" prefix="Rp" value={s.dcaAmount} onChange={(x) => set({ dcaAmount: x })} hint="DCA: beli rutin dengan jumlah sama, berapa pun harganya." />
        <label className="block">
          <span className="mb-1 block text-sm text-muted">Harga per unit tiap periode (satu per baris)</span>
          <textarea
            value={s.prices}
            onChange={(e) => set({ prices: e.target.value })}
            rows={8}
            className="w-full rounded-lg border border-line bg-bg p-3 font-mono text-sm focus:border-ink focus:outline-none"
          />
          <span className="mt-1 block text-xs text-muted">Misalnya NAB reksa dana atau harga saham tiap bulan. Contoh di atas cuma angka karangan.</span>
        </label>
      </Panel>
      <div className="space-y-4">
        {prices.length < 2 ? (
          <Warn>Isi minimal 2 harga.</Warn>
        ) : (
          <>
            <Big label="Nilai sekarang" value={fmtIDR(r.value)} sub={`Modal ${fmtIDR(r.invested)}, ${r.profit >= 0 ? "untung" : "rugi"} ${fmtIDR(Math.abs(r.profit))} (${pct(r.profitPct, 1)}).`} tone={r.profit >= 0 ? "good" : "bad"} />
            <Rows
              rows={[
                ["Jumlah periode", String(prices.length)],
                ["Unit terkumpul", fmtNum(r.units, 4)],
                ["Harga rata-rata per unit", fmtIDR(r.avgPrice)],
                ["Harga terakhir", fmtIDR(prices[prices.length - 1])],
                ["Kalau sekaligus di periode 1", fmtIDR(r.lumpValue)],
              ]}
            />
            <p className="text-sm text-muted">
              {r.value >= r.lumpValue
                ? "Di harga contoh ini DCA lebih untung daripada beli sekaligus di awal."
                : "Di harga contoh ini beli sekaligus di awal lebih untung, karena harganya cenderung naik. Kelebihan DCA: risiko salah waktu beli jadi lebih kecil."}
            </p>
          </>
        )}
      </div>
    </Grid>
  );
}

function Cagr({ s, set }: P) {
  const r = cagr(num(s.cStart), num(s.cEnd), num(s.cYears));
  return (
    <Grid>
      <Panel>
        <NumberField label="Nilai awal" prefix="Rp" value={s.cStart} onChange={(x) => set({ cStart: x })} />
        <NumberField label="Nilai akhir" prefix="Rp" value={s.cEnd} onChange={(x) => set({ cEnd: x })} />
        <NumberField label="Lama" kind="decimal" suffix="tahun" value={s.cYears} onChange={(x) => set({ cYears: x })} />
      </Panel>
      <div className="space-y-4">
        <Big label="Imbal hasil per tahun (CAGR)" value={pct(r.yearly)} sub="Rata-rata pertumbuhan tahunan kalau hasilnya diputar terus." tone={r.yearly < 0 ? "bad" : "good"} />
        <Rows
          rows={[
            ["Total imbal hasil", pct(r.total)],
            ["Untung / rugi", fmtIDR(r.profit), r.profit < 0],
            ["Kalau pakai rata-rata biasa", pct(num(s.cYears) > 0 ? r.total / num(s.cYears) : NaN)],
          ]}
        />
        <p className="text-sm text-muted">
          Rata-rata biasa ({pct(r.total / Math.max(num(s.cYears), 1))} per tahun) terlihat lebih besar karena tidak memperhitungkan bunga berbunga. CAGR yang dipakai untuk membandingkan
          investasi.
        </p>
      </div>
    </Grid>
  );
}
