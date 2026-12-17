/** Kuitansi as an A5 landscape PDF. pdf-lib is loaded only when the user downloads. */

export interface Kuitansi {
  no: string;
  date: string;
  from: string;
  amount: number;
  words: string;
  purpose: string;
  city: string;
  receiver: string;
  meterai: boolean;
}

/** Standard fonts only cover WinAnsi; swap typographic marks and drop anything else. */
const clean = (s: string) =>
  s
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u00a0/g, " ")
    .replace(/[^\x20-\x7E\xA1-\xFF\n]/g, "?");

export async function kuitansiPdf(k: Kuitansi, fmtAmount: string, fmtDate: string): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  doc.setTitle(`Kuitansi ${clean(k.no)}`.trim());
  doc.setCreator("cakraawala.github.io");
  const W = 595.28;
  const H = 419.53;
  const page = doc.addPage([W, H]);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ital = await doc.embedFont(StandardFonts.HelveticaOblique);
  const ink = rgb(0.1, 0.1, 0.1);
  const muted = rgb(0.4, 0.4, 0.4);

  const wrap = (text: string, font: typeof reg, size: number, width: number) => {
    const lines: string[] = [];
    for (const para of clean(text).split("\n")) {
      let line = "";
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const next = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(next, size) > width && line) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      lines.push(line);
    }
    return lines;
  };

  const M = 30;
  page.drawRectangle({ x: M, y: M, width: W - 2 * M, height: H - 2 * M, borderColor: ink, borderWidth: 1.2 });
  page.drawText("KUITANSI", { x: M + 20, y: H - M - 38, size: 22, font: bold, color: ink });
  if (k.no.trim()) {
    const t = `No. ${clean(k.no)}`;
    page.drawText(t, { x: W - M - 20 - reg.widthOfTextAtSize(t, 11), y: H - M - 34, size: 11, font: reg, color: ink });
  }
  page.drawLine({ start: { x: M + 20, y: H - M - 50 }, end: { x: W - M - 20, y: H - M - 50 }, thickness: 0.8, color: ink });

  const labelX = M + 20;
  const valueX = M + 150;
  const valueW = W - M - 20 - valueX;
  let y = H - M - 78;
  const row = (label: string, text: string, font = reg, size = 11, box = false) => {
    page.drawText(label, { x: labelX, y, size: 10.5, font: reg, color: muted });
    page.drawText(":", { x: valueX - 10, y, size: 10.5, font: reg, color: muted });
    const lines = wrap(text || "-", font, size, valueW - (box ? 12 : 0));
    if (box) {
      const h = lines.length * (size + 4) + 8;
      page.drawRectangle({ x: valueX - 4, y: y - h + size + 4, width: valueW + 4, height: h, color: rgb(0.94, 0.94, 0.92) });
    }
    lines.forEach((l, i) => page.drawText(l, { x: valueX + (box ? 4 : 0), y: y - i * (size + 4), size, font, color: ink }));
    y -= lines.length * (size + 4) + 14;
  };
  row("Sudah terima dari", k.from, bold);
  row("Uang sejumlah", k.words, ital, 11, true);
  row("Untuk pembayaran", k.purpose);

  // amount box, bottom left
  const amt = clean(fmtAmount);
  const amtW = bold.widthOfTextAtSize(amt, 16) + 28;
  page.drawRectangle({ x: labelX, y: M + 40, width: amtW, height: 34, borderColor: ink, borderWidth: 1.5 });
  page.drawText(amt, { x: labelX + 14, y: M + 51, size: 16, font: bold, color: ink });

  // place, date, signature, bottom right
  const sigX = W - M - 190;
  const place = clean([k.city.trim(), fmtDate].filter(Boolean).join(", "));
  page.drawText(place, { x: sigX, y: M + 120, size: 10.5, font: reg, color: ink });
  page.drawText("Penerima,", { x: sigX, y: M + 104, size: 10.5, font: reg, color: muted });
  if (k.meterai) {
    page.drawRectangle({ x: sigX, y: M + 42, width: 62, height: 50, borderColor: muted, borderWidth: 0.8, borderDashArray: [3, 2] });
    page.drawText("Meterai", { x: sigX + 13, y: M + 70, size: 8, font: reg, color: muted });
    page.drawText("Rp10.000", { x: sigX + 11, y: M + 59, size: 8, font: reg, color: muted });
  }
  page.drawLine({ start: { x: sigX, y: M + 34 }, end: { x: W - M - 20, y: M + 34 }, thickness: 0.6, color: ink });
  page.drawText(clean(k.receiver.trim() || " "), { x: sigX, y: M + 20, size: 10.5, font: bold, color: ink });

  return doc.save();
}
