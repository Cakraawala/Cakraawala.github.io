"use client";
import { useMemo, useRef, useState } from "react";
import { Download, FilePlus2, ImagePlus, LoaderCircle, Plus, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import NumberField from "@/components/NumberField";
import { pill } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { downloadBlob } from "@/lib/format";
import { num } from "@/lib/jualan";
import { terbilang } from "@/lib/terbilang";
import { addDays, invoiceTotals, nextInvoiceNo, rupiah } from "@/lib/invoice";
import { invoicePdf } from "./_parts/pdf";

interface Seller {
  name: string;
  address: string;
  contact: string;
  bank: string;
  city: string;
  signer: string;
  logo: string;
}
interface Row {
  desc: string;
  qty: string;
  price: string;
}
interface Draft {
  no: string;
  date: string;
  dueDays: number;
  buyerName: string;
  buyerAddress: string;
  rows: Row[];
  discountType: "persen" | "nominal";
  discount: string;
  taxRate: string;
  other: string;
  paid: string;
  notes: string;
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const SELLER: Seller = { name: "", address: "", contact: "", bank: "", city: "", signer: "", logo: "" };
const newDraft = (no = `INV/${new Date().getFullYear()}/001`): Draft => ({
  no,
  date: today(),
  dueDays: 14,
  buyerName: "",
  buyerAddress: "",
  rows: [{ desc: "", qty: "1", price: "" }],
  discountType: "persen",
  discount: "",
  taxRate: "0",
  other: "",
  paid: "",
  notes: "",
});
const input = "w-full rounded-lg border border-line bg-bg px-3 py-2 focus:border-ink focus:outline-none";

/** Kecilkan logo ke maks 400 px dan simpan sebagai PNG data URL. */
async function shrinkLogo(f: File): Promise<string> {
  const url = URL.createObjectURL(f);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const s = Math.min(1, 400 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * s));
    c.height = Math.max(1, Math.round(img.naturalHeight * s));
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm text-muted">{label}</span>
      {children}
    </label>
  );
}

export default function InvoicePage() {
  const [seller, setSeller] = useLocalStorage<Seller>("invoice-seller", SELLER);
  const [d, setD] = useLocalStorage<Draft>("invoice-draft", newDraft());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const logoRef = useRef<HTMLInputElement>(null);
  const S = (p: Partial<Seller>) => setSeller((x) => ({ ...x, ...p }));
  const D = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const setRow = (i: number, p: Partial<Row>) => setD((x) => ({ ...x, rows: x.rows.map((r, j) => (j === i ? { ...r, ...p } : r)) }));

  const items = useMemo(() => d.rows.filter((r) => r.desc.trim() || num(r.price)).map((r) => ({ desc: r.desc.trim(), qty: num(r.qty), price: num(r.price) })), [d.rows]);
  const t = useMemo(
    () => invoiceTotals(items, { discountType: d.discountType, discount: num(d.discount), taxRate: num(d.taxRate), other: num(d.other), paid: num(d.paid) }),
    [items, d.discountType, d.discount, d.taxRate, d.other, d.paid],
  );
  const due = addDays(d.date || today(), d.dueDays);
  const amountForWords = t.paid ? t.due : t.total;
  const words = (() => {
    const r = terbilang(String(amountForWords), { currency: true });
    return "text" in r ? r.text : "";
  })();
  const missing = [!seller.name.trim() && "nama penjual", !d.buyerName.trim() && "nama pembeli", !items.length && "minimal satu item"].filter(Boolean) as string[];

  const download = async () => {
    setBusy(true);
    setErr("");
    try {
      const bytes = await invoicePdf(
        {
          no: d.no,
          date: d.date,
          due,
          seller: { name: seller.name, address: seller.address, contact: seller.contact },
          buyer: { name: d.buyerName, address: d.buyerAddress },
          items,
          discountLabel: d.discountType === "persen" && num(d.discount) ? `${d.discount}%` : "",
          taxRate: num(d.taxRate),
          bank: seller.bank,
          notes: d.notes,
          city: seller.city,
          signer: seller.signer,
          logo: seller.logo,
        },
        t,
        words,
      );
      downloadBlob(`${d.no.replace(/[\\/:*?"<>|]+/g, "-") || "invoice"}.pdf`, bytes, "application/pdf");
    } catch (e) {
      setErr("Gagal membuat PDF: " + (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolLayout title="Invoice">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="min-w-0 space-y-5">
          <section className="space-y-3 rounded-xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Dari (usahamu)</h2>
              <span className="text-xs text-muted">diingat untuk invoice berikutnya</span>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => logoRef.current?.click()} className="flex h-16 w-28 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg border border-dashed border-line bg-bg text-muted hover:border-ink" aria-label="Pilih logo">
                {seller.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={seller.logo} alt="Logo" className="max-h-full max-w-full object-contain" />
                ) : (
                  <ImagePlus size={20} />
                )}
              </button>
              <div className="text-sm text-muted">
                Logo (opsional, PNG/JPG).
                {seller.logo && (
                  <button onClick={() => S({ logo: "" })} className="ml-2 underline hover:text-ink">
                    Hapus
                  </button>
                )}
              </div>
              <input
                ref={logoRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) S({ logo: await shrinkLogo(f) });
                }}
              />
            </div>
            <Field label="Nama usaha / nama kamu">
              <input value={seller.name} onChange={(e) => S({ name: e.target.value })} className={input} />
            </Field>
            <Field label="Alamat">
              <textarea value={seller.address} onChange={(e) => S({ address: e.target.value })} rows={2} className={input} />
            </Field>
            <Field label="Kontak (telepon, email)">
              <input value={seller.contact} onChange={(e) => S({ contact: e.target.value })} className={input} />
            </Field>
            <Field label="Info pembayaran">
              <textarea value={seller.bank} onChange={(e) => S({ bank: e.target.value })} rows={2} placeholder={"Bank ABC 1234567890\na.n. Nama Pemilik"} className={input} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Kota (untuk tanda tangan)">
                <input value={seller.city} onChange={(e) => S({ city: e.target.value })} className={input} />
              </Field>
              <Field label="Nama penanda tangan">
                <input value={seller.signer} onChange={(e) => S({ signer: e.target.value })} className={input} />
              </Field>
            </div>
          </section>

          <section className="space-y-3 rounded-xl border border-line bg-surface p-5">
            <h2 className="font-semibold">Untuk (pembeli)</h2>
            <Field label="Nama">
              <input value={d.buyerName} onChange={(e) => D({ buyerName: e.target.value })} className={input} />
            </Field>
            <Field label="Alamat (opsional)">
              <textarea value={d.buyerAddress} onChange={(e) => D({ buyerAddress: e.target.value })} rows={2} className={input} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Nomor invoice">
                <input value={d.no} onChange={(e) => D({ no: e.target.value })} className={input} />
              </Field>
              <Field label="Tanggal">
                <input type="date" value={d.date} onChange={(e) => D({ date: e.target.value })} className={input} />
              </Field>
              <Field label="Jatuh tempo">
                <select value={d.dueDays} onChange={(e) => D({ dueDays: Number(e.target.value) })} className={input}>
                  {[0, 3, 7, 14, 30].map((n) => (
                    <option key={n} value={n}>
                      {n ? `${n} hari` : "Hari ini"}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </section>

          <section className="space-y-3 rounded-xl border border-line bg-surface p-5">
            <h2 className="font-semibold">Item</h2>
            {d.rows.map((r, i) => (
              <div key={i} className="grid grid-cols-[minmax(0,1fr)_4.5rem_7.5rem_auto] items-end gap-2 max-sm:grid-cols-[minmax(0,1fr)_4rem_auto] max-sm:[&>*:first-child]:col-span-3">
                <Field label={i === 0 ? "Deskripsi" : ""}>
                  <input value={r.desc} onChange={(e) => setRow(i, { desc: e.target.value })} placeholder="Jasa desain logo" className={input} />
                </Field>
                <Field label={i === 0 ? "Qty" : ""}>
                  <input inputMode="decimal" value={r.qty} onChange={(e) => setRow(i, { qty: e.target.value.replace(/[^\d.,]/g, "").replace(",", ".") })} className={`${input} text-right`} />
                </Field>
                <Field label={i === 0 ? "Harga satuan" : ""}>
                  <input inputMode="numeric" value={r.price ? Number(r.price).toLocaleString("id-ID") : ""} onChange={(e) => setRow(i, { price: e.target.value.replace(/\D/g, "").slice(0, 13) })} placeholder="0" className={`${input} text-right tabular-nums`} />
                </Field>
                <button onClick={() => setD((x) => ({ ...x, rows: x.rows.length > 1 ? x.rows.filter((_, j) => j !== i) : [{ desc: "", qty: "1", price: "" }] }))} className="mb-2 p-1 text-muted hover:text-maroon" aria-label="Hapus item">
                  <X size={16} />
                </button>
              </div>
            ))}
            <button onClick={() => setD((x) => ({ ...x, rows: [...x.rows, { desc: "", qty: "1", price: "" }] }))} disabled={d.rows.length >= 50} className="btn-tool">
              <Plus size={15} /> Tambah item
            </button>
          </section>

          <section className="space-y-4 rounded-xl border border-line bg-surface p-5">
            <h2 className="font-semibold">Diskon, pajak, pembayaran</h2>
            <div className="space-y-2">
              <div className="flex gap-2">
                <button onClick={() => D({ discountType: "persen" })} className={pill(d.discountType === "persen")}>
                  Diskon %
                </button>
                <button onClick={() => D({ discountType: "nominal" })} className={pill(d.discountType === "nominal")}>
                  Diskon Rp
                </button>
              </div>
              <NumberField label="Diskon" kind={d.discountType === "persen" ? "decimal" : "money"} prefix={d.discountType === "nominal" ? "Rp" : undefined} suffix={d.discountType === "persen" ? "%" : undefined} value={d.discount} onChange={(v) => D({ discount: v })} />
            </div>
            <div className="space-y-2">
              <p className="text-sm text-muted">PPN</p>
              <div className="flex flex-wrap gap-2">
                {["0", "11", "12"].map((r) => (
                  <button key={r} onClick={() => D({ taxRate: r })} className={pill(d.taxRate === r)}>
                    {r === "0" ? "Tanpa PPN" : `${r}%`}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted">Hanya isi PPN kalau usahamu sudah PKP. Tarifnya ikuti arahan pajak yang berlaku untuk barang atau jasamu.</p>
            </div>
            <NumberField label="Ongkir / biaya lain" prefix="Rp" value={d.other} onChange={(v) => D({ other: v })} />
            <NumberField label="Uang muka sudah dibayar" prefix="Rp" value={d.paid} onChange={(v) => D({ paid: v })} />
            <Field label="Catatan (opsional)">
              <textarea value={d.notes} onChange={(e) => D({ notes: e.target.value })} rows={2} placeholder="Terima kasih atas kepercayaannya." className={input} />
            </Field>
          </section>
        </div>

        <aside className="space-y-3 lg:sticky lg:top-20">
          <div className="space-y-2 rounded-xl border-2 border-ink bg-surface p-5 text-sm">
            {[
              ["Subtotal", rupiah(t.subtotal)],
              t.discount ? ["Diskon", `-${rupiah(t.discount)}`] : null,
              t.tax ? [`PPN ${d.taxRate}%`, rupiah(t.tax)] : null,
              t.other ? ["Biaya lain", rupiah(t.other)] : null,
            ]
              .filter((x): x is string[] => !!x)
              .map(([k, v]) => (
                <p key={k} className="flex justify-between">
                  <span className="text-muted">{k}</span>
                  <span className="tabular-nums">{v}</span>
                </p>
              ))}
            <p className="flex justify-between border-t border-line pt-2 text-lg font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{rupiah(t.total)}</span>
            </p>
            {t.paid > 0 && (
              <>
                <p className="flex justify-between">
                  <span className="text-muted">Sudah dibayar</span>
                  <span className="tabular-nums">-{rupiah(t.paid)}</span>
                </p>
                <p className="flex justify-between font-semibold">
                  <span>Sisa tagihan</span>
                  <span className="tabular-nums">{rupiah(t.due)}</span>
                </p>
              </>
            )}
            {words && <p className="pt-1 text-xs italic text-muted">{words}</p>}
          </div>
          {missing.length > 0 && <p className="text-sm text-muted">Belum diisi: {missing.join(", ")}.</p>}
          <button onClick={download} disabled={busy || missing.length > 0} className="btn-tool-solid w-full py-3.5">
            {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Download size={16} />} Unduh PDF
          </button>
          {err && <p className="text-sm text-maroon">{err}</p>}
          <button
            onClick={() => {
              if (confirm("Mulai invoice baru? Data pembeli dan item akan dikosongkan.")) setD(newDraft(nextInvoiceNo(d.no)));
            }}
            className="btn-tool w-full"
          >
            <FilePlus2 size={15} /> Invoice baru ({nextInvoiceNo(d.no)})
          </button>
          <p className="text-xs text-muted">Semua isian tersimpan di browser ini dan PDF dibuat di perangkatmu, tidak dikirim ke server.</p>
        </aside>
      </div>
    </ToolLayout>
  );
}
