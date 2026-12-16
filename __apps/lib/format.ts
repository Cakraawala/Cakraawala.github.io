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

/** 1536 -> "1,5 KB" (base 1024, short label for file lists) */
export function fmtBytes(n: number) {
  if (n < 1024) return `${n} B`;
  const units = ["KB", "MB", "GB"];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${fmtNum(v, v < 10 ? 1 : 0)} ${units[i]}`;
}

/** Trigger a download of a Blob (or bytes) under `filename`. */
export function downloadBlob(filename: string, data: Blob | Uint8Array, mime = "application/octet-stream") {
  const blob = data instanceof Blob ? data : new Blob([data as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
