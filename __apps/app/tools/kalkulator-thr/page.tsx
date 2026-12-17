"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Plus, User, Users, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ToolTabs from "@/components/ToolTabs";
import NumberField from "@/components/NumberField";
import ShareResultButton from "@/components/ShareResultButton";
import { Big, CalcGrid as Grid, Panel, Rows, Warn, pill } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { downloadText, fmtIDR, fmtNum, toCSV } from "@/lib/format";
import { num } from "@/lib/jualan";
import { parsePrices } from "@/lib/tabungan";
import { WORKER_TYPES, averageWage, isoDate, parseDate, payBy, serviceLength, thr, type WorkerType } from "@/lib/thr";

const TABS = [
  { key: "satu", label: "Satu karyawan", icon: User },
  { key: "banyak", label: "Banyak karyawan", icon: Users },
] as const;
type Tab = (typeof TABS)[number]["key"];

interface Employee {
  name: string;
  start: string;
  wage: string;
}

const DEFAULT = {
  type: "tetap" as WorkerType,
  start: "2026-04-01",
  pokok: "4500000",
  tunjangan: "500000",
  wages: "3200000\n2900000\n3400000",
  team: [
    { name: "Andi", start: "2023-02-01", wage: "5000000" },
    { name: "Sari", start: "2026-06-15", wage: "4200000" },
    { name: "Dodi", start: "2026-12-01", wage: "3800000" },
  ] as Employee[],
};
type State = typeof DEFAULT;
type P = { s: State; set: (p: Partial<State>) => void; holiday: string };

const fmtDate = (d: Date) => new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(d);
const PATH = "/tools/kalkulator-thr";

export default function KalkulatorThrPage() {
  const [tab, setTab] = useState<Tab>("satu");
  const [v, setV] = useLocalStorage<State>("kalkulator-thr", DEFAULT);
  const set = (patch: Partial<State>) => setV((x) => ({ ...DEFAULT, ...x, ...patch }));
  const s = { ...DEFAULT, ...v };
  // not saved: a stale holiday date from last year would silently give wrong results
  const [holiday, setHoliday] = useState("");

  useEffect(() => {
    setHoliday(isoDate(new Date()));
    const h = window.location.hash.slice(1);
    if (TABS.some((t) => t.key === h)) setTab(h as Tab);
  }, []);
  const pick = (k: Tab) => {
    setTab(k);
    history.replaceState(null, "", `#${k}`);
  };

  return (
    <ToolLayout title="Kalkulator THR">
      <div className="space-y-6">
        <ToolTabs tabs={[...TABS]} value={tab} onChange={pick} label="Pilih mode" />
        <label className="block max-w-sm">
          <span className="mb-1 block text-sm text-muted">Tanggal hari raya</span>
          <input type="date" value={holiday} onChange={(e) => setHoliday(e.target.value)} className="w-full rounded-lg border border-line bg-bg px-3 py-2.5 focus:border-ink focus:outline-none" />
          <span className="mt-1 block text-xs text-muted">Masa kerja dihitung sampai tanggal ini. Isi sesuai hari raya keagamaan pekerja.</span>
        </label>
        {tab === "satu" ? <Satu s={s} set={set} holiday={holiday} /> : <Banyak s={s} set={set} holiday={holiday} />}
        <div className="space-y-1 rounded-xl border border-line bg-surface p-4 text-xs text-muted">
          <p className="font-semibold text-ink">Dasar hitungan: Permenaker No. 6 Tahun 2016</p>
          <p>Berhak setelah masa kerja 1 bulan terus-menerus, termasuk pekerja kontrak (PKWT). Masa kerja 12 bulan atau lebih: 1 bulan upah. Kurang dari 12 bulan: dibagi 12 sesuai bulan kerja.</p>
          <p>Kalau perjanjian kerja atau peraturan perusahaan memberi THR lebih besar, yang berlaku yang lebih besar. THR wajib dibayar paling lambat 7 hari sebelum hari raya.</p>
          <p>
            THR termasuk penghasilan yang kena PPh 21. Angka di sini sebelum pajak. Lihat juga{" "}
            <Link href="/tools/gaji-bersih" className="underline hover:text-maroon">
              Kalkulator Gaji Bersih
            </Link>
            . Untuk kasus khusus, cek ke HRD atau Disnaker setempat.
          </p>
        </div>
      </div>
    </ToolLayout>
  );
}

function Satu({ s, set, holiday }: P) {
  const start = parseDate(s.start);
  const end = parseDate(holiday);
  const len = start && end ? serviceLength(start, end) : null;
  const avg = averageWage(parsePrices(s.wages));
  const base = s.type === "tetap" ? num(s.pokok) + num(s.tunjangan) : avg;
  const r = len ? thr(base, len.months) : null;
  const typeInfo = WORKER_TYPES.find((t) => t.key === s.type)!;

  return (
    <Grid>
      <Panel>
        <div>
          <span className="mb-1 block text-sm text-muted">Jenis pekerja</span>
          <div className="flex flex-wrap gap-2">
            {WORKER_TYPES.map((t) => (
              <button key={t.key} className={pill(s.type === t.key)} onClick={() => set({ type: t.key })}>
                {t.label}
              </button>
            ))}
          </div>
          <span className="mt-1 block text-xs text-muted">{typeInfo.hint}</span>
        </div>
        <label className="block">
          <span className="mb-1 block text-sm text-muted">Mulai bekerja</span>
          <input type="date" value={s.start} onChange={(e) => set({ start: e.target.value })} className="w-full rounded-lg border border-line bg-bg px-3 py-2.5 focus:border-ink focus:outline-none" />
        </label>
        {s.type === "tetap" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <NumberField label="Upah pokok per bulan" prefix="Rp" value={s.pokok} onChange={(x) => set({ pokok: x })} />
            <NumberField label="Tunjangan tetap per bulan" prefix="Rp" value={s.tunjangan} onChange={(x) => set({ tunjangan: x })} hint="Yang dibayar tetap tiap bulan. Uang makan/transport harian tidak dihitung." />
          </div>
        ) : (
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Upah tiap bulan (satu per baris)</span>
            <textarea value={s.wages} onChange={(e) => set({ wages: e.target.value })} rows={5} className="w-full rounded-lg border border-line bg-bg p-3 font-mono text-sm focus:border-ink focus:outline-none" />
            <span className="mt-1 block text-xs text-muted">
              Maksimal 12 bulan terakhir. Rata-rata: <b>{fmtIDR(avg)}</b>
            </span>
          </label>
        )}
      </Panel>
      <div className="space-y-4">
        {!len || !r ? (
          <Warn>Isi tanggal mulai kerja dan tanggal hari raya.</Warn>
        ) : len.before ? (
          <Warn>Tanggal mulai kerja setelah hari raya.</Warn>
        ) : !r.eligible ? (
          <Warn>{r.reason}</Warn>
        ) : (
          <>
            <Big label="THR" value={fmtIDR(r.amount)} sub={r.reason} tone="good" />
            <Rows
              rows={[
                ["Masa kerja", `${len.months} bulan ${len.days} hari`],
                ["Upah 1 bulan", fmtIDR(base)],
                ["Proporsi", r.factor === 1 ? "Penuh" : `${len.months}/12 (${fmtNum(r.factor * 100, 1)}%)`],
                ...(end ? [["Bayar paling lambat", fmtDate(payBy(end))] as [string, string]] : []),
              ]}
            />
            <ShareResultButton
              filename="hitungan-thr"
              card={{
                kicker: "Kalkulator THR",
                headline: fmtIDR(r.amount),
                sub: r.reason,
                rows: [
                  ["Masa kerja", `${len.months} bulan`],
                  ["Upah 1 bulan", fmtIDR(base)],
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

function Banyak({ s, set, holiday }: P) {
  const end = parseDate(holiday);
  const team = s.team;
  const rows = team.map((e) => {
    const st = parseDate(e.start);
    const len = st && end ? serviceLength(st, end) : null;
    const r = len && !len.before ? thr(num(e.wage), len.months) : null;
    return { e, len, r };
  });
  const total = rows.reduce((a, x) => a + (x.r?.amount ?? 0), 0);
  const edit = (i: number, patch: Partial<Employee>) => set({ team: team.map((x, j) => (j === i ? { ...x, ...patch } : x)) });

  const exportCsv = () =>
    downloadText(
      "thr-karyawan.csv",
      toCSV([
        ["Nama", "Mulai kerja", "Upah 1 bulan", "Masa kerja (bulan)", "THR"],
        ...rows.map(({ e, len, r }) => [e.name, e.start, num(e.wage), len?.months ?? "", Math.round(r?.amount ?? 0)]),
        ["Total", "", "", "", Math.round(total)],
      ]),
      "text/csv"
    );

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Untuk pekerja bulanan. Upah = upah pokok + tunjangan tetap. Data tersimpan di browser ini saja.</p>
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-surface text-left text-xs text-muted">
            <tr>
              <th className="px-3 py-2">Nama</th>
              <th className="px-3 py-2">Mulai kerja</th>
              <th className="px-3 py-2">Upah 1 bulan</th>
              <th className="px-3 py-2">Masa kerja</th>
              <th className="px-3 py-2 text-right">THR</th>
              <th className="px-1 py-2" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ e, len, r }, i) => (
              <tr key={i} className="border-t border-line">
                <td className="px-2 py-1.5">
                  <input value={e.name} onChange={(x) => edit(i, { name: x.target.value })} placeholder="Nama" className="w-full rounded-md border border-line bg-bg px-2 py-1.5 focus:border-ink focus:outline-none" />
                </td>
                <td className="px-2 py-1.5">
                  <input type="date" value={e.start} onChange={(x) => edit(i, { start: x.target.value })} className="w-full rounded-md border border-line bg-bg px-2 py-1.5 focus:border-ink focus:outline-none" />
                </td>
                <td className="px-2 py-1.5">
                  <input
                    inputMode="numeric"
                    value={e.wage ? Number(e.wage).toLocaleString("id-ID") : ""}
                    onChange={(x) => edit(i, { wage: x.target.value.replace(/\D/g, "").slice(0, 12) })}
                    placeholder="0"
                    className="w-full rounded-md border border-line bg-bg px-2 py-1.5 tabular-nums focus:border-ink focus:outline-none"
                  />
                </td>
                <td className="px-3 py-1.5 text-muted">{len ? (len.before ? "Belum mulai" : `${len.months} bln`) : "-"}</td>
                <td className={`px-3 py-1.5 text-right tabular-nums ${r && !r.eligible ? "text-muted" : ""}`}>{r ? (r.eligible ? fmtIDR(r.amount) : "Belum berhak") : "-"}</td>
                <td className="px-1 py-1.5">
                  <button onClick={() => set({ team: team.filter((_, j) => j !== i) })} className="p-1 text-muted hover:text-maroon" aria-label={`Hapus ${e.name || "baris"}`}>
                    <X size={15} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-ink font-semibold">
              <td className="px-3 py-2" colSpan={4}>
                Total THR ({rows.filter((x) => x.r?.eligible).length} dari {rows.length} karyawan berhak)
              </td>
              <td className="px-3 py-2 text-right tabular-nums">{fmtIDR(total)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
      <Big label="Total THR yang perlu disiapkan" value={fmtIDR(total)} sub={`${rows.filter((x) => x.r?.eligible).length} dari ${rows.length} karyawan berhak.`} />
      <div className="flex flex-wrap gap-2">
        <button onClick={() => team.length < 200 && set({ team: [...team, { name: "", start: "", wage: "" }] })} className="btn-tool">
          <Plus size={15} /> Tambah karyawan
        </button>
        <button onClick={exportCsv} disabled={!rows.length} className="btn-tool">
          <Download size={15} /> Unduh CSV
        </button>
        {end && <span className="self-center text-sm text-muted">Bayar paling lambat {fmtDate(payBy(end))}.</span>}
      </div>
    </div>
  );
}
