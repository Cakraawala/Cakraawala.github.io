/** QR payload builders, scan result parsing, and barcode validation. No DOM, testable. */
import { normalizePhone } from "./phone";

// ── Payloads ────────────────────────────────────────────────────────────

/** WiFi QR fields escape \ ; , : " with a backslash. */
export const escapeWifi = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");

export type WifiAuth = "WPA" | "WEP" | "nopass";

/** Standard WIFI: payload understood by Android and iOS camera apps. */
export function wifiPayload(w: { ssid: string; password: string; auth: WifiAuth; hidden: boolean }) {
  const parts = [`T:${w.auth}`, `S:${escapeWifi(w.ssid)}`];
  if (w.auth !== "nopass") parts.push(`P:${escapeWifi(w.password)}`);
  if (w.hidden) parts.push("H:true");
  return `WIFI:${parts.join(";")};;`;
}

const escVcard = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");

export interface Contact {
  name: string;
  phone: string;
  email: string;
  org: string;
  title: string;
  url: string;
}

/** vCard 3.0 (CRLF line endings, as the spec asks). Empty fields are left out. */
export function vcardPayload(c: Contact) {
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `FN:${escVcard(c.name.trim())}`, `N:${escVcard(c.name.trim())};;;;`];
  if (c.phone.trim()) lines.push(`TEL;TYPE=CELL:${c.phone.trim().startsWith("+") ? c.phone.trim() : "+" + normalizePhone(c.phone)}`);
  if (c.email.trim()) lines.push(`EMAIL:${c.email.trim()}`);
  if (c.org.trim()) lines.push(`ORG:${escVcard(c.org.trim())}`);
  if (c.title.trim()) lines.push(`TITLE:${escVcard(c.title.trim())}`);
  if (c.url.trim()) lines.push(`URL:${c.url.trim()}`);
  lines.push("END:VCARD");
  return lines.join("\r\n");
}

/** https://wa.me/62812...?text=... */
export function waPayload(phone: string, text: string) {
  const n = normalizePhone(phone);
  return `https://wa.me/${n}${text.trim() ? `?text=${encodeURIComponent(text.trim())}` : ""}`;
}

/** Add https:// when someone types "tokoku.com". */
export function normalizeUrl(s: string) {
  const t = s.trim();
  if (!t) return "";
  return /^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`;
}

// ── Scan results ────────────────────────────────────────────────────────

export type Scan =
  | { kind: "url"; url: string }
  | { kind: "wa"; url: string; phone: string; text: string }
  | { kind: "wifi"; ssid: string; password: string; auth: string; hidden: boolean }
  | { kind: "vcard"; name: string; phone: string; email: string }
  | { kind: "tel"; phone: string }
  | { kind: "email"; email: string }
  | { kind: "text"; text: string };

/** Split on `;` but not on `\;`, then unescape. */
function wifiFields(body: string) {
  const out: Record<string, string> = {};
  let cur = "";
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === "\\" && i + 1 < body.length) {
      cur += body[++i];
    } else if (ch === ";") {
      const k = cur.indexOf(":");
      if (k > 0) out[cur.slice(0, k).toUpperCase()] = cur.slice(k + 1);
      cur = "";
    } else cur += ch;
  }
  if (cur) {
    const k = cur.indexOf(":");
    if (k > 0) out[cur.slice(0, k).toUpperCase()] = cur.slice(k + 1);
  }
  return out;
}

/** Recognise what a scanned QR contains, so the page can offer the right action. */
export function parseScan(raw: string): Scan {
  const t = raw.trim();
  if (/^WIFI:/i.test(t)) {
    const f = wifiFields(t.slice(5));
    return { kind: "wifi", ssid: f.S ?? "", password: f.P ?? "", auth: f.T || "nopass", hidden: /^true$/i.test(f.H ?? "") };
  }
  if (/^BEGIN:VCARD/i.test(t)) {
    const get = (k: string) => t.match(new RegExp(`^${k}[^:\\n]*:(.*)$`, "im"))?.[1]?.trim().replace(/\\([,;\\])/g, "$1") ?? "";
    return { kind: "vcard", name: get("FN"), phone: get("TEL"), email: get("EMAIL") };
  }
  const wa = t.match(/^https?:\/\/(?:wa\.me|api\.whatsapp\.com\/send)\/?(\d*)(?:\/?\?(.*))?$/i);
  if (wa) {
    const q = new URLSearchParams(wa[2] ?? "");
    return { kind: "wa", url: t, phone: wa[1] || q.get("phone") || "", text: q.get("text") ?? "" };
  }
  if (/^https?:\/\/\S+$/i.test(t)) return { kind: "url", url: t };
  if (/^tel:/i.test(t)) return { kind: "tel", phone: t.slice(4) };
  if (/^mailto:/i.test(t)) return { kind: "email", email: t.slice(7).split("?")[0] };
  return { kind: "text", text: t };
}

// ── Barcodes ────────────────────────────────────────────────────────────

export type BarFormat = "CODE128" | "EAN13" | "EAN8" | "UPC";

/** GS1 check digit for the given digits (without the check digit). */
export function gs1Check(digits: string) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    const d = Number(digits[digits.length - 1 - i]);
    sum += i % 2 === 0 ? d * 3 : d;
  }
  return (10 - (sum % 10)) % 10;
}

const LEN: Record<Exclude<BarFormat, "CODE128">, number> = { EAN13: 13, EAN8: 8, UPC: 12 };

/**
 * Validate a barcode value. For EAN/UPC a missing check digit is added;
 * a wrong one is reported with the correct digit.
 */
export function checkBarcode(format: BarFormat, input: string): { value: string; added?: boolean } | { error: string } {
  const v = input.trim();
  if (!v) return { error: "Isi dulu angkanya." };
  if (format === "CODE128") {
    if (!/^[\x20-\x7e]+$/.test(v)) return { error: "CODE128 hanya untuk huruf, angka, dan simbol biasa (tanpa emoji atau huruf beraksen)." };
    if (v.length > 80) return { error: "Terlalu panjang untuk satu barcode. Maksimal 80 karakter." };
    return { value: v };
  }
  const n = LEN[format];
  if (!/^\d+$/.test(v)) return { error: "Hanya boleh angka." };
  if (v.length === n - 1) return { value: v + gs1Check(v), added: true };
  if (v.length !== n) return { error: `${format === "UPC" ? "UPC-A" : format.replace("EAN", "EAN-")} butuh ${n - 1} atau ${n} digit, ini ${v.length} digit.` };
  const want = gs1Check(v.slice(0, -1));
  if (Number(v[n - 1]) !== want) return { error: `Digit terakhir (cek) seharusnya ${want}, bukan ${v[n - 1]}.` };
  return { value: v };
}

/** WCAG contrast ratio of two #rrggbb colours (QR needs a dark code on a light background). */
export function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const m = hex.replace("#", "").match(/^([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
    if (!m) return 0;
    const [r, g, bl] = m.slice(1).map((x) => {
      const c = parseInt(x, 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Relative luminance check: is `fg` darker than `bg`? (inverted QR codes fail on many scanners) */
export const darkOnLight = (fg: string, bg: string) => {
  const l = (h: string) => parseInt(h.slice(1, 3), 16) * 0.299 + parseInt(h.slice(3, 5), 16) * 0.587 + parseInt(h.slice(5, 7), 16) * 0.114;
  return l(fg) < l(bg);
};
