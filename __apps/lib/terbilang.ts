/** Angka ke kata Bahasa Indonesia ("terbilang"). Works on digit strings so big numbers stay exact. */

const ONES = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan"];
const DIGIT = ["nol", ...ONES.slice(1)];
const SCALES = ["", "ribu", "juta", "miliar", "triliun", "kuadriliun", "kuintiliun"];
export const MAX_DIGITS = SCALES.length * 3;

/** 0-999 -> words ("" for 0). */
function three(n: number): string {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  const out: string[] = [];
  if (h === 1) out.push("seratus");
  else if (h > 1) out.push(ONES[h], "ratus");
  if (rest === 10) out.push("sepuluh");
  else if (rest === 11) out.push("sebelas");
  else if (rest > 11 && rest < 20) out.push(ONES[rest - 10], "belas");
  else {
    const t = Math.floor(rest / 10);
    const o = rest % 10;
    if (t > 1) out.push(ONES[t], "puluh");
    if (o) out.push(ONES[o]);
  }
  return out.join(" ");
}

/** Integer digit string -> words. "1000" -> "seribu", "0" -> "nol". */
export function integerWords(digits: string): string {
  const d = digits.replace(/^0+/, "");
  if (!d) return "nol";
  if (d.length > MAX_DIGITS) throw new Error(`Maksimal ${MAX_DIGITS} digit`);
  const groups: number[] = [];
  for (let end = d.length; end > 0; end -= 3) groups.unshift(Number(d.slice(Math.max(0, end - 3), end)));
  const out: string[] = [];
  groups.forEach((g, i) => {
    if (!g) return;
    const scale = SCALES[groups.length - 1 - i];
    if (g === 1 && scale === "ribu") out.push("seribu");
    else out.push([three(g), scale].filter(Boolean).join(" "));
  });
  return out.join(" ");
}

export interface ParsedNumber {
  negative: boolean;
  int: string;
  frac: string;
}

/**
 * Accepts Indonesian ("1.500.000,25") and plain ("1500000.25") formats.
 * A single dot followed by exactly 3 digits is read as a thousands separator.
 */
export function parseNumber(input: string): ParsedNumber | null {
  let s = input.trim().replace(/^rp\.?\s*/i, "").replace(/\s/g, "");
  if (!s) return null;
  const negative = s.startsWith("-");
  if (negative) s = s.slice(1);
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
  let int = s;
  let frac = "";
  if (s.includes(",")) {
    const parts = s.split(",");
    if (parts.length !== 2) return null;
    [int, frac] = parts;
    int = int.replace(/\./g, "");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) int = s.replace(/\./g, "");
  else if ((s.match(/\./g) ?? []).length === 1) [int, frac] = s.split(".");
  else if (s.includes(".")) return null;
  if (!/^\d*$/.test(int) || !/^\d*$/.test(frac)) return null;
  return { negative, int: int || "0", frac };
}

export type Casing = "sentence" | "title" | "upper" | "lower";

export function applyCase(s: string, c: Casing): string {
  if (c === "upper") return s.toUpperCase();
  if (c === "lower") return s.toLowerCase();
  if (c === "title") return s.replace(/\b\p{L}/gu, (x) => x.toUpperCase());
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export interface TerbilangOpts {
  /** append "rupiah" */
  currency?: boolean;
  /** "koma": digits after the comma read one by one. "sen": two digits read as a number of sen. */
  decimals?: "koma" | "sen";
  casing?: Casing;
}

/** "1.500.000" -> "Satu juta lima ratus ribu rupiah" */
export function terbilang(input: string, opts: TerbilangOpts = {}): { text: string } | { error: string } {
  const p = parseNumber(input);
  if (!p) return { error: "Bukan angka. Contoh: 1.500.000 atau 2500,75" };
  if (p.int.replace(/^0+/, "").length > MAX_DIGITS) return { error: `Angka terlalu besar (maksimal ${MAX_DIGITS} digit sebelum koma)` };
  const { currency = false, decimals = "koma", casing = "sentence" } = opts;
  const parts: string[] = [];
  if (p.negative && /[1-9]/.test(p.int + p.frac)) parts.push("minus");
  parts.push(integerWords(p.int));
  const frac = p.frac.replace(/0+$/, "");
  if (decimals === "sen" && currency) {
    if (currency) parts.push("rupiah");
    const sen = Number((p.frac + "00").slice(0, 2));
    if (sen) parts.push(integerWords(String(sen)), "sen");
  } else {
    if (frac) parts.push("koma", ...[...frac].map((x) => DIGIT[Number(x)]));
    if (currency) parts.push("rupiah");
  }
  return { text: applyCase(parts.join(" "), casing) };
}

/** Bea meterai Rp10.000 applies to receipts above Rp5.000.000 (UU No. 10 Tahun 2020). */
export const METERAI_THRESHOLD = 5_000_000;
export const needsMeterai = (amount: number) => amount > METERAI_THRESHOLD;
