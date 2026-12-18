/** Hitungan invoice. Rupiah dibulatkan per langkah supaya angka di PDF selalu cocok. */

export interface InvoiceItem {
  desc: string;
  qty: number;
  price: number;
}
export interface InvoiceMoney {
  discountType: "persen" | "nominal";
  discount: number;
  taxRate: number; // persen, 0 = tanpa PPN
  other: number; // ongkir / biaya lain, tidak kena pajak
  paid: number; // uang muka yang sudah dibayar
}
export interface Totals {
  lines: number[];
  subtotal: number;
  discount: number;
  base: number;
  tax: number;
  other: number;
  total: number;
  paid: number;
  due: number;
}

const num = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);

export function invoiceTotals(items: readonly InvoiceItem[], m: InvoiceMoney): Totals {
  const lines = items.map((i) => Math.round(num(i.qty) * num(i.price)));
  const subtotal = lines.reduce((s, x) => s + x, 0);
  const rawDisc = m.discountType === "persen" ? (subtotal * Math.min(100, num(m.discount))) / 100 : num(m.discount);
  const discount = Math.min(subtotal, Math.round(rawDisc));
  const base = subtotal - discount;
  const tax = Math.round((base * Math.min(100, num(m.taxRate))) / 100);
  const other = Math.round(num(m.other));
  const total = base + tax + other;
  const paid = Math.min(total, Math.round(num(m.paid)));
  return { lines, subtotal, discount, base, tax, other, total, paid, due: total - paid };
}

/** Naikkan angka terakhir di nomor invoice, nol di depan dipertahankan. INV/2026/009 -> INV/2026/010. */
export function nextInvoiceNo(prev: string): string {
  const m = prev.match(/^(.*?)(\d+)(\D*)$/);
  if (!m) return prev ? `${prev}-1` : "INV-001";
  const n = String(Number(m[2]) + 1).padStart(m[2].length, "0");
  return `${m[1]}${n}${m[3]}`;
}

/** Tanggal ISO (yyyy-mm-dd) ditambah n hari, tanpa geser zona waktu. */
export function addDays(iso: string, n: number): string {
  const [y, mo, d] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d + n));
  return t.toISOString().slice(0, 10);
}

export const longDateId = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return "";
  const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  return `${d} ${months[m - 1]} ${y}`;
};

/** Format Rupiah tanpa bergantung pada Intl (spasi tipis Intl tidak ada di font standar PDF). */
export const rupiah = (n: number) => `Rp${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
