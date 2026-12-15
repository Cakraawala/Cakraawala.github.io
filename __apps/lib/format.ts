/** Shared number/currency formatting (id-ID). */

const idr = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const num = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

/** Rp1.234.567 */
export const fmtIDR = (n: number) => idr.format(Math.round(n));

/** 1.234,56 */
export const fmtNum = (n: number, maxFrac = 2) =>
  maxFrac === 2 ? num.format(n) : new Intl.NumberFormat("id-ID", { maximumFractionDigits: maxFrac }).format(n);

/** Rp1,2 jt / Rp350 rb - compact label for charts */
export const fmtIDRShort = (n: number) => {
  const a = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (a >= 1e9) return `${sign}Rp${fmtNum(a / 1e9, 1)} M`;
  if (a >= 1e6) return `${sign}Rp${fmtNum(a / 1e6, 1)} jt`;
  if (a >= 1e3) return `${sign}Rp${fmtNum(a / 1e3, 0)} rb`;
  return `${sign}Rp${fmtNum(a, 0)}`;
};

/** Trigger a client-side file download. */
export function downloadText(filename: string, text: string, mime = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Rows to CSV (quotes cells that need it). */
export function toCSV(rows: (string | number)[][]) {
  return rows
    .map((r) => r.map((c) => (/[",\n;]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : String(c))).join(","))
    .join("\n");
}
