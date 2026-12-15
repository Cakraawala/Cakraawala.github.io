/** CSV parsing, number/type detection and column stats (no DOM). */

export type ColType = "number" | "date" | "boolean" | "text";

/* ── Parsing ─────────────────────────────────────────────────────────── */

export function detectDelimiter(text: string) {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const candidates = [",", ";", "\t", "|"];
  return candidates.reduce((best, d) => (firstLine.split(d).length > firstLine.split(best).length ? d : best), ",");
}

/** RFC 4180-ish parser: quoted fields, escaped quotes, newlines inside quotes. */
export function parseCSV(text: string, delim: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/** "1.234.567,89" (id-ID) or "1,234,567.89" (en) or "12.5" -> number */
export function toNumber(s: string): number | null {
  const t = s.trim().replace(/^Rp\s?/i, "").replace(/%$/, "");
  if (!t || !/^-?[\d.,]+$/.test(t)) return null;
  let norm = t;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) norm = t.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) norm = t.replace(/,/g, "");
  else if (/^-?\d+,\d+$/.test(t)) norm = t.replace(",", ".");
  const v = Number(norm);
  return isFinite(v) ? v : null;
}

export function inferType(values: (string | null)[]): ColType {
  const filled = values.filter((v): v is string => v !== null).slice(0, 500);
  if (!filled.length) return "text";
  const ratio = (f: (v: string) => boolean) => filled.filter(f).length / filled.length;
  if (ratio((v) => toNumber(v) !== null) >= 0.9) return "number";
  if (ratio((v) => /^(true|false|ya|tidak|yes|no|0|1)$/i.test(v.trim())) === 1) return "boolean";
  if (ratio((v) => /^\d{4}-\d{2}-\d{2}/.test(v) || /^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/.test(v)) >= 0.9) return "date";
  return "text";
}

/* ── Stats helpers ───────────────────────────────────────────────────── */

export function numStats(nums: number[]) {
  const s = [...nums].sort((a, b) => a - b);
  const n = s.length;
  const sum = s.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const median = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  const sd = Math.sqrt(s.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, n - 1));
  return { min: s[0], max: s[n - 1], sum, mean, median, sd };
}
