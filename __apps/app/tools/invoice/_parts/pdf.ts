/** Invoice A4 sebagai PDF. pdf-lib dimuat hanya saat tombol unduh ditekan. */
import { longDateId, rupiah, type InvoiceItem, type Totals } from "@/lib/invoice";

export interface InvoiceDoc {
  no: string;
  date: string;
  due: string;
  seller: { name: string; address: string; contact: string };
  buyer: { name: string; address: string };
  items: InvoiceItem[];
  discountLabel: string;
  taxRate: number;
  bank: string;
  notes: string;
  city: string;
  signer: string;
  logo: string; // data URL PNG/JPEG, boleh kosong
}

/** Font standar PDF hanya WinAnsi: ganti tanda baca tipografis, buang yang lain. */
const clean = (s: string) =>
  s
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u00a0\u202f]/g, " ")
    .replace(/[^\x20-\x7E\xA1-\xFF\n]/g, "?");

export async function invoicePdf(d: InvoiceDoc, t: Totals, words: string): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  doc.setTitle(clean(`Invoice ${d.no}`));
  doc.setCreator("cakraawala.github.io");
  const W = 595.28;
  const H = 841.89;
  const M = 42;
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ital = await doc.embedFont(StandardFonts.HelveticaOblique);
  const ink = rgb(0.1, 0.1, 0.1);
  const muted = rgb(0.42, 0.42, 0.42);
  const shade = rgb(0.94, 0.94, 0.92);
  type Font = typeof reg;

  let page = doc.addPage([W, H]);
  const text = (s: string, x: number, y: number, size = 10, font: Font = reg, color = ink) => page.drawText(clean(s), { x, y, size, font, color });
  const right = (s: string, xr: number, y: number, size = 10, font: Font = reg, color = ink) => text(s, xr - font.widthOfTextAtSize(clean(s), size), y, size, font, color);
  const wrap = (s: string, font: Font, size: number, width: number) => {
    const out: string[] = [];
    for (const para of clean(s).split("\n")) {
      let line = "";
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const next = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(next, size) > width && line) {
          out.push(line);
          line = word;
        } else line = next;
      }
      out.push(line);
    }
    return out;
  };
  const block = (s: string, x: number, y: number, width: number, size = 10, font: Font = reg, color = ink) => {
    const lines = s.trim() ? wrap(s, font, size, width) : [];
    lines.forEach((l, i) => text(l, x, y - i * (size + 3.5), size, font, color));
    return y - lines.length * (size + 3.5);
  };

  // ── Kepala ───────────────────────────────────────────────────────────
  let y = H - M;
  let leftY = y;
  if (d.logo) {
    try {
      const bytes = Uint8Array.from(atob(d.logo.split(",")[1] ?? ""), (c) => c.charCodeAt(0));
      const img = d.logo.startsWith("data:image/png") ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
      const s = Math.min(150 / img.width, 54 / img.height, 1);
      page.drawImage(img, { x: M, y: y - img.height * s, width: img.width * s, height: img.height * s });
      leftY = y - img.height * s - 12;
    } catch {
      /* logo rusak: lewati */
    }
  }
  right("INVOICE", W - M, y - 22, 26, bold);
  let ry = y - 44;
  const meta = (k: string, v: string) => {
    if (!v.trim()) return;
    right(v, W - M, ry, 10, bold);
    right(k, W - M - bold.widthOfTextAtSize(clean(v), 10) - 8, ry, 10, reg, muted);
    ry -= 15;
  };
  meta("No.", d.no);
  meta("Tanggal", longDateId(d.date));
  meta("Jatuh tempo", longDateId(d.due));

  leftY = block(d.seller.name, M, leftY - 4, 260, 12, bold);
  leftY = block(d.seller.address, M, leftY - 2, 260, 9.5, reg, muted);
  leftY = block(d.seller.contact, M, leftY, 260, 9.5, reg, muted);

  y = Math.min(leftY, ry) - 22;
  text("DITAGIHKAN KEPADA", M, y, 8.5, bold, muted);
  y = block(d.buyer.name || "-", M, y - 15, 300, 11.5, bold);
  y = block(d.buyer.address, M, y - 1, 300, 9.5, reg, muted);
  y -= 18;

  // ── Tabel item ───────────────────────────────────────────────────────
  const cNo = M + 6;
  const cDesc = M + 30;
  const cQtyR = W - M - 200;
  const cPriceR = W - M - 100;
  const cAmtR = W - M - 6;
  const descW = cQtyR - 34 - cDesc;
  const header = () => {
    page.drawRectangle({ x: M, y: y - 6, width: W - 2 * M, height: 22, color: shade });
    text("No", cNo, y + 1, 9, bold);
    text("Deskripsi", cDesc, y + 1, 9, bold);
    right("Qty", cQtyR, y + 1, 9, bold);
    right("Harga", cPriceR, y + 1, 9, bold);
    right("Jumlah", cAmtR, y + 1, 9, bold);
    y -= 24;
  };
  const newPage = () => {
    page = doc.addPage([W, H]);
    y = H - M;
  };
  header();
  d.items.forEach((it, i) => {
    const lines = wrap(it.desc || "-", reg, 10, descW);
    const h = lines.length * 13.5 + 8;
    if (y - h < M + 40) {
      newPage();
      header();
    }
    text(String(i + 1), cNo, y, 10, reg, muted);
    lines.forEach((l, k) => text(l, cDesc, y - k * 13.5, 10));
    right(String(it.qty).replace(".", ","), cQtyR, y, 10);
    right(rupiah(it.price), cPriceR, y, 10);
    right(rupiah(t.lines[i] ?? 0), cAmtR, y, 10);
    y -= h;
    page.drawLine({ start: { x: M, y: y + 9 }, end: { x: W - M, y: y + 9 }, thickness: 0.4, color: shade });
  });

  // ── Total ────────────────────────────────────────────────────────────
  const rows: [string, string, boolean?][] = [["Subtotal", rupiah(t.subtotal)]];
  if (t.discount) rows.push([`Diskon${d.discountLabel ? ` (${d.discountLabel})` : ""}`, `-${rupiah(t.discount)}`]);
  if (t.tax) {
    if (t.discount) rows.push(["Dasar pengenaan pajak", rupiah(t.base)]);
    rows.push([`PPN ${String(d.taxRate).replace(".", ",")}%`, rupiah(t.tax)]);
  }
  if (t.other) rows.push(["Biaya lain", rupiah(t.other)]);
  rows.push(["Total", rupiah(t.total), true]);
  if (t.paid) {
    rows.push(["Sudah dibayar", `-${rupiah(t.paid)}`]);
    rows.push(["Sisa tagihan", rupiah(t.due), true]);
  }
  if (y - rows.length * 18 - 110 < M) newPage();
  y -= 6;
  const tx = W - M - 230;
  for (const [k, v, strong] of rows) {
    if (strong) page.drawRectangle({ x: tx - 8, y: y - 6, width: W - M - tx + 8, height: 21, color: shade });
    text(k, tx, y, 10, strong ? bold : reg, strong ? ink : muted);
    right(v, cAmtR, y, strong ? 11 : 10, strong ? bold : reg);
    y -= strong ? 24 : 17;
  }

  y -= 6;
  y = block(`Terbilang: ${words}`, M, y, W - 2 * M, 9.5, ital) - 14;

  // ── Pembayaran, catatan, tanda tangan ────────────────────────────────
  if (y < M + 130) newPage();
  const colW = (W - 2 * M) / 2 - 16;
  let by = y;
  if (d.bank.trim()) {
    text("PEMBAYARAN", M, by, 8.5, bold, muted);
    by = block(d.bank, M, by - 14, colW, 10) - 10;
  }
  if (d.notes.trim()) {
    text("CATATAN", M, by, 8.5, bold, muted);
    by = block(d.notes, M, by - 14, colW, 9.5, reg, muted) - 10;
  }
  const sx = W - M - 180;
  let sy = y;
  text(clean([d.city.trim(), longDateId(d.date)].filter(Boolean).join(", ")), sx, sy, 10);
  sy -= 15;
  text("Hormat kami,", sx, sy, 10, reg, muted);
  sy -= 62;
  page.drawLine({ start: { x: sx, y: sy + 12 }, end: { x: W - M, y: sy + 12 }, thickness: 0.6, color: ink });
  text(d.signer.trim() || d.seller.name, sx, sy, 10, bold);

  // nomor halaman
  const pages = doc.getPages();
  if (pages.length > 1)
    pages.forEach((p, i) => {
      const s = `Halaman ${i + 1} dari ${pages.length}`;
      p.drawText(s, { x: W - M - reg.widthOfTextAtSize(s, 8), y: M / 2, size: 8, font: reg, color: muted });
    });
  return doc.save();
}
