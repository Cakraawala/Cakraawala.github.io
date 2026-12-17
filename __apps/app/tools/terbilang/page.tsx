"use client";
import { useEffect, useState } from "react";
import { Download, LoaderCircle, ReceiptText, SpellCheck } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ToolTabs from "@/components/ToolTabs";
import CopyButton from "@/components/CopyButton";
import NumberField from "@/components/NumberField";
import { Panel, Warn, pill } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { downloadBlob, fmtIDR } from "@/lib/format";
import { num } from "@/lib/jualan";
import { isoDate, parseDate } from "@/lib/thr";
import { METERAI_THRESHOLD, needsMeterai, parseNumber, terbilang, type Casing } from "@/lib/terbilang";
import { kuitansiPdf } from "./_parts/pdf";

const TABS = [
  { key: "terbilang", label: "Terbilang", icon: SpellCheck },
  { key: "kuitansi", label: "Kuitansi", icon: ReceiptText },
] as const;
type Tab = (typeof TABS)[number]["key"];

const CASINGS: [Casing, string][] = [
  ["sentence", "Awal kalimat"],
  ["title", "Tiap Kata"],
  ["upper", "HURUF BESAR"],
  ["lower", "huruf kecil"],
];

const DEFAULT = {
  value: "1.500.000",
  currency: true,
  decimals: "koma" as "koma" | "sen",
  casing: "title" as Casing,
  no: "001/KW/XII/2026",
  from: "PT Contoh Sejahtera",
  amount: "1500000",
  purpose: "Pembayaran jasa desain logo dan kartu nama",
  city: "Bandung",
  receiver: "",
};
type State = typeof DEFAULT;
type P = { s: State; set: (p: Partial<State>) => void };

const fmtLongDate = (d: Date) => new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(d);

export default function TerbilangPage() {
  const [tab, setTab] = useState<Tab>("terbilang");
  const [v, setV] = useLocalStorage<State>("terbilang", DEFAULT);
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
    <ToolLayout title="Terbilang & Kuitansi">
      <div className="space-y-6">
        <ToolTabs tabs={[...TABS]} value={tab} onChange={pick} label="Pilih alat" />
        {tab === "terbilang" ? <Terbilang s={s} set={set} /> : <KuitansiTab s={s} set={set} />}
      </div>
    </ToolLayout>
  );
}

function Terbilang({ s, set }: P) {
  const r = terbilang(s.value, { currency: s.currency, decimals: s.decimals, casing: s.casing });
  const p = parseNumber(s.value);
  const shown = p ? `${p.negative ? "-" : ""}${BigInt(p.int).toLocaleString("id-ID")}${p.frac ? "," + p.frac : ""}` : "";
  return (
    <div className="space-y-4">
      <Panel>
        <label className="block">
          <span className="mb-1 block text-sm text-muted">Angka</span>
          <input
            value={s.value}
            onChange={(e) => set({ value: e.target.value })}
            inputMode="decimal"
            placeholder="1.500.000"
            className="w-full rounded-lg border border-line bg-bg px-3 py-3 text-xl tabular-nums focus:border-ink focus:outline-none"
          />
          <span className="mt-1 block text-xs text-muted">Pakai titik untuk ribuan dan koma untuk desimal, misalnya 2.500,75. Sampai ratusan kuintiliun.</span>
        </label>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button className={pill(s.currency)} onClick={() => set({ currency: !s.currency })}>
            {s.currency ? "Pakai rupiah" : "Tanpa rupiah"}
          </button>
          <span className="mx-1 h-5 border-l border-line" />
          <span className="text-muted">Desimal:</span>
          <button className={pill(s.decimals === "koma")} onClick={() => set({ decimals: "koma" })}>
            koma satu per satu
          </button>
          <button className={pill(s.decimals === "sen")} onClick={() => set({ decimals: "sen", currency: true })}>
            sen
          </button>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          {CASINGS.map(([k, label]) => (
            <button key={k} className={pill(s.casing === k)} onClick={() => set({ casing: k })}>
              {label}
            </button>
          ))}
        </div>
      </Panel>
      {"error" in r ? (
        s.value.trim() && <Warn>{r.error}</Warn>
      ) : (
        <div className="space-y-2 rounded-xl border-2 border-ink bg-surface p-5">
          <p className="text-sm text-muted">{shown}</p>
          <p className="text-xl font-semibold leading-relaxed sm:text-2xl">{r.text}</p>
          <CopyButton text={r.text} label="Salin" />
        </div>
      )}
    </div>
  );
}

function KuitansiTab({ s, set }: P) {
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => setDate(isoDate(new Date())), []);

  const amount = num(s.amount);
  const wordsR = terbilang(s.amount || "0", { currency: true, casing: "title" });
  const words = "text" in wordsR ? wordsR.text : "";
  const d = parseDate(date);
  const dateText = d ? fmtLongDate(d) : "";
  const meterai = needsMeterai(amount);

  const download = async () => {
    setBusy(true);
    setErr("");
    try {
      const bytes = await kuitansiPdf(
        { no: s.no, date, from: s.from, amount, words, purpose: s.purpose, city: s.city, receiver: s.receiver, meterai },
        fmtIDR(amount),
        dateText
      );
      const safe = s.no.replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "") || "kuitansi";
      downloadBlob(`kuitansi-${safe}.pdf`, bytes, "application/pdf");
    } catch (e) {
      setErr("Gagal membuat PDF: " + (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const field = (label: string, key: "no" | "from" | "city" | "receiver", placeholder = "", max = 80) => (
    <label className="block">
      <span className="mb-1 block text-sm text-muted">{label}</span>
      <input
        value={s[key]}
        maxLength={max}
        placeholder={placeholder}
        onChange={(e) => set({ [key]: e.target.value } as Partial<State>)}
        className="w-full rounded-lg border border-line bg-bg px-3 py-2.5 focus:border-ink focus:outline-none"
      />
    </label>
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-start">
      <Panel>
        <div className="grid gap-3 sm:grid-cols-2">
          {field("Nomor kuitansi", "no", "001/KW/XII/2026", 40)}
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Tanggal</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-lg border border-line bg-bg px-3 py-2.5 focus:border-ink focus:outline-none" />
          </label>
        </div>
        {field("Sudah terima dari", "from", "Nama orang atau perusahaan")}
        <NumberField label="Jumlah uang" prefix="Rp" value={s.amount} onChange={(x) => set({ amount: x })} />
        <label className="block">
          <span className="mb-1 block text-sm text-muted">Untuk pembayaran</span>
          <textarea
            value={s.purpose}
            maxLength={200}
            rows={3}
            onChange={(e) => set({ purpose: e.target.value })}
            className="w-full rounded-lg border border-line bg-bg p-3 focus:border-ink focus:outline-none"
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          {field("Kota", "city", "Bandung", 40)}
          {field("Nama penerima", "receiver", "Nama yang tanda tangan", 40)}
        </div>
      </Panel>

      <div className="space-y-4">
        <div className="rounded-xl border-2 border-ink bg-bg p-5 text-sm">
          <div className="flex items-baseline justify-between gap-3 border-b border-ink pb-2">
            <p className="text-xl font-bold tracking-wide">KUITANSI</p>
            {s.no && <p className="text-muted">No. {s.no}</p>}
          </div>
          <dl className="mt-3 grid grid-cols-[8.5rem_1fr] gap-x-2 gap-y-2.5">
            <dt className="text-muted">Sudah terima dari</dt>
            <dd className="font-semibold">{s.from || "-"}</dd>
            <dt className="text-muted">Uang sejumlah</dt>
            <dd className="rounded bg-surface px-2 py-1 italic">{words || "-"}</dd>
            <dt className="text-muted">Untuk pembayaran</dt>
            <dd className="whitespace-pre-wrap">{s.purpose || "-"}</dd>
          </dl>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
            <p className="rounded border-2 border-ink px-3 py-1.5 text-lg font-bold tabular-nums">{fmtIDR(amount)}</p>
            <div className="min-w-40 text-sm">
              <p>{[s.city, dateText].filter(Boolean).join(", ")}</p>
              <p className="text-muted">Penerima,</p>
              <div className="flex h-16 items-center">
                {meterai && <span className="rounded border border-dashed border-muted px-2 py-1 text-center text-[10px] leading-tight text-muted">Meterai Rp10.000</span>}
              </div>
              <p className="border-t border-ink pt-1 font-semibold">{s.receiver || "\u00a0"}</p>
            </div>
          </div>
        </div>
        {meterai && (
          <p className="text-sm text-muted">
            Kuitansi di atas {fmtIDR(METERAI_THRESHOLD)} kena bea meterai Rp10.000 (UU No. 10 Tahun 2020). Tempel meterai, lalu tanda tangan sebagian di atasnya.
          </p>
        )}
        {err && <Warn>{err}</Warn>}
        <button onClick={download} disabled={busy || amount <= 0} className="btn-tool-solid w-full py-3">
          {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Download size={16} />} Unduh PDF (A5)
        </button>
        <p className="text-xs text-muted">PDF dibuat di browser kamu. Isi formulir tersimpan di browser ini saja.</p>
      </div>
    </div>
  );
}
