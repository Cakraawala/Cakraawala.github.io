/** Webhook payload helpers: parse, paths in several languages, flatten, recognise common senders. */

export type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
export type Seg = string | number;

/** JSON first; otherwise form-urlencoded (a=1&b=2, repeated keys become arrays). */
export function parsePayload(s: string): { value: Json; format: "json" | "form" } | { error: string } {
  const t = s.trim();
  if (!t) return { error: "Tempel payload dulu." };
  try {
    return { value: JSON.parse(t), format: "json" };
  } catch (e) {
    if (!/^[{[]/.test(t) && /^[^\s=&]+=[^\s]*(&[^\s=&]+=[^\s]*)*$/.test(t)) {
      const obj: Record<string, Json> = {};
      for (const [k, v] of new URLSearchParams(t)) {
        const prev = obj[k];
        obj[k] = prev === undefined ? v : Array.isArray(prev) ? [...prev, v] : [prev, v];
      }
      return { value: obj, format: "form" };
    }
    return { error: "Bukan JSON yang valid: " + (e as Error).message };
  }
}

export type PathStyle = "js" | "php" | "laravel" | "python" | "jsonpath";

export const PATH_STYLES: { key: PathStyle; label: string }[] = [
  { key: "js", label: "JavaScript" },
  { key: "php", label: "PHP" },
  { key: "laravel", label: "Laravel" },
  { key: "python", label: "Python" },
  { key: "jsonpath", label: "JSONPath" },
];

const ident = (k: string) => /^[A-Za-z_$][\w$]*$/.test(k);

/** Path to a field, written the way each language reads it. */
export function formatPath(segs: Seg[], style: PathStyle, root = "data"): string {
  switch (style) {
    case "js":
      return root + segs.map((s) => (typeof s === "number" ? `[${s}]` : ident(s) ? `.${s}` : `[${JSON.stringify(s)}]`)).join("");
    case "php":
      return `$${root}` + segs.map((s) => (typeof s === "number" ? `[${s}]` : `['${s.replace(/'/g, "\\'")}']`)).join("");
    case "laravel":
      return `$request->input('${segs.join(".").replace(/'/g, "\\'")}')`;
    case "python":
      return root + segs.map((s) => (typeof s === "number" ? `[${s}]` : `[${JSON.stringify(s)}]`)).join("");
    case "jsonpath":
      return "$" + segs.map((s) => (typeof s === "number" ? `[${s}]` : ident(s) ? `.${s}` : `['${s}']`)).join("");
  }
}

export function get(v: Json, segs: Seg[]): Json | undefined {
  let cur: Json | undefined = v;
  for (const s of segs) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = Array.isArray(cur) ? (typeof s === "number" ? cur[s] : undefined) : (cur as Record<string, Json>)[String(s)];
  }
  return cur;
}

export interface Leaf {
  segs: Seg[];
  type: "string" | "number" | "boolean" | "null" | "array" | "object";
  value: Json;
}

/** Every leaf (and empty container) with its path, depth-first in document order. */
export function flatten(v: Json, segs: Seg[] = [], out: Leaf[] = []): Leaf[] {
  if (v !== null && typeof v === "object") {
    const entries: [Seg, Json][] = Array.isArray(v) ? v.map((x, i) => [i, x]) : Object.entries(v);
    if (!entries.length) out.push({ segs, type: Array.isArray(v) ? "array" : "object", value: v });
    for (const [k, x] of entries) flatten(x, [...segs, k], out);
  } else out.push({ segs, type: v === null ? "null" : (typeof v as Leaf["type"]), value: v });
  return out;
}

/** Unix seconds (10 digits) or milliseconds (13 digits) between 2001 and 2100, as a Date. */
export function asTimestamp(v: Json): Date | null {
  const s = typeof v === "number" ? String(v) : typeof v === "string" ? v : "";
  if (!/^\d{10}(\d{3})?$/.test(s)) return null;
  const ms = s.length === 13 ? Number(s) : Number(s) * 1000;
  return ms > 978_307_200_000 && ms < 4_102_444_800_000 ? new Date(ms) : null;
}

export const fmtWib = (d: Date) =>
  new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "medium" }).format(d) + " WIB";

// ── Known senders ────────────────────────────────────────────────────────

export interface Detected {
  name: string;
  fields: { label: string; segs: Seg[] }[];
  note?: string;
}

const isObj = (v: Json | undefined): v is Record<string, Json> => !!v && typeof v === "object" && !Array.isArray(v);

/** Recognise a few common webhooks and point at the fields people usually need. */
export function detect(v: Json): Detected | null {
  if (!isObj(v)) return null;

  if (v.object === "whatsapp_business_account") {
    const base: Seg[] = ["entry", 0, "changes", 0, "value"];
    const val = get(v, base);
    if (isObj(val) && Array.isArray(val.messages)) {
      const m: Seg[] = [...base, "messages", 0];
      const type = get(v, [...m, "type"]);
      const fields = [
        { label: "Nomor pengirim", segs: [...m, "from"] },
        { label: "Nama profil", segs: [...base, "contacts", 0, "profile", "name"] },
        { label: "Jenis pesan", segs: [...m, "type"] },
        { label: "ID pesan (wamid)", segs: [...m, "id"] },
        { label: "Waktu", segs: [...m, "timestamp"] },
        { label: "Nomor bisnis (phone_number_id)", segs: [...base, "metadata", "phone_number_id"] },
      ];
      if (type === "text") fields.splice(2, 0, { label: "Isi pesan", segs: [...m, "text", "body"] });
      if (type === "interactive") {
        const it = get(v, [...m, "interactive", "type"]);
        if (it === "button_reply" || it === "list_reply")
          fields.splice(2, 0, { label: "ID tombol / pilihan", segs: [...m, "interactive", String(it), "id"] }, { label: "Teks tombol / pilihan", segs: [...m, "interactive", String(it), "title"] });
      }
      if (type === "button") fields.splice(2, 0, { label: "Payload tombol template", segs: [...m, "button", "payload"] }, { label: "Teks tombol", segs: [...m, "button", "text"] });
      if (type === "image" || type === "document" || type === "audio" || type === "video") fields.splice(2, 0, { label: "ID media", segs: [...m, String(type), "id"] });
      return { name: "WhatsApp Cloud API: pesan masuk", fields, note: "Balas dalam 24 jam sejak pesan terakhir pelanggan supaya bisa kirim pesan bebas (bukan template)." };
    }
    if (isObj(val) && Array.isArray(val.statuses)) {
      const st: Seg[] = [...base, "statuses", 0];
      return {
        name: "WhatsApp Cloud API: status pesan",
        fields: [
          { label: "Status", segs: [...st, "status"] },
          { label: "ID pesan (wamid)", segs: [...st, "id"] },
          { label: "Nomor tujuan", segs: [...st, "recipient_id"] },
          { label: "Waktu", segs: [...st, "timestamp"] },
          { label: "Kode error", segs: [...st, "errors", 0, "code"] },
        ],
        note: "Urutan status: sent, delivered, read. Status failed membawa daftar errors.",
      };
    }
  }

  if (v.object === "page" && get(v, ["entry", 0, "changes", 0, "field"]) === "leadgen") {
    const val: Seg[] = ["entry", 0, "changes", 0, "value"];
    return {
      name: "Meta Lead Ads (leadgen)",
      fields: [
        { label: "Lead ID", segs: [...val, "leadgen_id"] },
        { label: "Form ID", segs: [...val, "form_id"] },
        { label: "Ad ID", segs: [...val, "ad_id"] },
        { label: "Page ID", segs: [...val, "page_id"] },
        { label: "Waktu dibuat", segs: [...val, "created_time"] },
      ],
      note: "Webhook ini cuma berisi ID. Isi form (nama, nomor) diambil lewat Graph API memakai leadgen_id.",
    };
  }

  if (typeof v.transaction_status === "string" && typeof v.order_id === "string") {
    return {
      name: "Notifikasi pembayaran (format Midtrans)",
      fields: [
        { label: "Order ID", segs: ["order_id"] },
        { label: "Status transaksi", segs: ["transaction_status"] },
        { label: "Jumlah", segs: ["gross_amount"] },
        { label: "Metode bayar", segs: ["payment_type"] },
        { label: "Status fraud", segs: ["fraud_status"] },
        { label: "Signature", segs: ["signature_key"] },
      ],
      note: "Cek signature_key di server sebelum menandai pesanan lunas. settlement dan capture (fraud accept) berarti uang masuk.",
    };
  }

  if (typeof v.ref === "string" && Array.isArray(v.commits) && isObj(v.repository)) {
    return {
      name: "GitHub: push",
      fields: [
        { label: "Repository", segs: ["repository", "full_name"] },
        { label: "Branch / ref", segs: ["ref"] },
        { label: "Di-push oleh", segs: ["pusher", "name"] },
        { label: "Commit terakhir", segs: ["head_commit", "message"] },
        { label: "SHA sesudah", segs: ["after"] },
      ],
    };
  }
  return null;
}
