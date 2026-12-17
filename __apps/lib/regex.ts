/** Regex Tester helpers: explain a JavaScript pattern in plain Indonesian, and list matches. */

export interface Part {
  token: string;
  desc: string;
  depth: number;
}

const BS = "\\";

const ESCAPES: Record<string, string> = {
  d: "satu digit 0-9",
  D: "satu karakter selain digit",
  w: "satu huruf, angka, atau garis bawah (A-Z, a-z, 0-9, _)",
  W: "satu karakter selain huruf, angka, dan garis bawah",
  s: "satu spasi atau whitespace lain (tab, baris baru)",
  S: "satu karakter yang bukan whitespace",
  b: "batas kata (awal atau akhir kata)",
  B: "bukan batas kata",
  n: "baris baru",
  r: "carriage return",
  t: "tab",
  f: "form feed",
  v: "vertical tab",
  "0": "karakter null",
};

function quantDesc(q: string): string {
  const lazy = q.length > 1 && q.endsWith("?") && q !== "?";
  const base = lazy ? q.slice(0, -1) : q;
  let d: string;
  if (base === "*") d = "nol kali atau lebih";
  else if (base === "+") d = "satu kali atau lebih";
  else if (base === "?") d = "opsional (nol atau satu kali)";
  else {
    const m = /^\{(\d+)(,?)(\d*)\}$/.exec(base)!;
    if (!m[2]) d = `tepat ${m[1]} kali`;
    else if (!m[3]) d = `minimal ${m[1]} kali`;
    else d = `${m[1]} sampai ${m[3]} kali`;
  }
  return lazy ? `${d}, sesedikit mungkin (lazy)` : d;
}

function describeEscape(e: string): string {
  const c = e[1];
  if (c in ESCAPES) return ESCAPES[c];
  if (/[1-9]/.test(c)) return `ulangi teks yang sama dengan grup ${e.slice(1)}`;
  if (c === "k") return `ulangi teks grup bernama "${e.slice(3, -1)}"`;
  if (c === "p" || c === "P") return `${c === "P" ? "bukan " : ""}karakter dengan properti Unicode ${e.slice(3, -1)}`;
  if (c === "x" || c === "u") return `karakter dengan kode ${e.slice(2).replace(/[{}]/g, "")} (heksadesimal)`;
  if (c === "c") return `karakter kontrol Ctrl+${e[2]}`;
  return `karakter "${c}" apa adanya`;
}

function readEscape(src: string, i: number): string {
  const c = src[i + 1];
  if (c === undefined) return BS;
  if (c === "k" && src[i + 2] === "<") {
    const end = src.indexOf(">", i);
    return end > 0 ? src.slice(i, end + 1) : src.slice(i, i + 2);
  }
  if ((c === "p" || c === "P") && src[i + 2] === "{") {
    const end = src.indexOf("}", i);
    return end > 0 ? src.slice(i, end + 1) : src.slice(i, i + 2);
  }
  if (c === "x") return src.slice(i, i + 4);
  if (c === "u") return src[i + 2] === "{" ? src.slice(i, src.indexOf("}", i) + 1) : src.slice(i, i + 6);
  if (c === "c") return src.slice(i, i + 3);
  if (/[1-9]/.test(c)) {
    const m = /^\d+/.exec(src.slice(i + 1))!;
    return BS + m[0];
  }
  return src.slice(i, i + 2);
}

function describeClass(body: string): string {
  const neg = body.startsWith("^");
  const inner = neg ? body.slice(1) : body;
  const items: string[] = [];
  for (let i = 0; i < inner.length; ) {
    let a: string;
    if (inner[i] === BS) {
      const e = readEscape(inner, i);
      a = e;
      i += e.length;
    } else {
      a = inner[i];
      i++;
    }
    if (inner[i] === "-" && i + 1 < inner.length) {
      let b: string;
      if (inner[i + 1] === BS) {
        b = readEscape(inner, i + 1);
        i += 1 + b.length;
      } else {
        b = inner[i + 1];
        i += 2;
      }
      items.push(`${a} sampai ${b}`);
    } else items.push(a.length > 1 && a[0] === BS ? describeEscape(a) : `"${a}"`);
  }
  return `${neg ? "satu karakter SELAIN" : "satu karakter dari"}: ${items.join(", ")}`;
}

/** Break a pattern into readable parts. Unbalanced input still returns something sensible. */
export function explain(src: string): Part[] {
  const out: Part[] = [];
  let depth = 0;
  let i = 0;
  const push = (token: string, desc: string, d = depth) => out.push({ token, desc, depth: d });
  while (i < src.length) {
    const c = src[i];
    // quantifier attaches to the previous part
    const q = /^(\*|\+|\?|\{\d+,?\d*\})\??/.exec(src.slice(i));
    if (q && out.length && !["|", "("].includes(out[out.length - 1].token.slice(-1))) {
      const prev = out[out.length - 1];
      prev.token += q[0];
      prev.desc += `, ${quantDesc(q[0])}`;
      i += q[0].length;
      continue;
    }
    if (c === BS) {
      const e = readEscape(src, i);
      push(e, describeEscape(e));
      i += e.length;
    } else if (c === "[") {
      let j = i + 1;
      if (src[j] === "^") j++;
      if (src[j] === "]") j++;
      while (j < src.length && src[j] !== "]") j += src[j] === BS ? 2 : 1;
      const body = src.slice(i + 1, j);
      push(src.slice(i, j + 1), describeClass(body));
      i = j + 1;
    } else if (c === "(") {
      const rest = src.slice(i);
      const m = /^\((\?:|\?=|\?!|\?<=|\?<!|\?<([A-Za-z_$][\w$]*)>)?/.exec(rest)!;
      const kind = m[1];
      const desc =
        !kind ? "mulai grup tangkap"
        : kind === "?:" ? "mulai grup (tidak ditangkap)"
        : kind === "?=" ? "lihat ke depan: harus diikuti oleh"
        : kind === "?!" ? "lihat ke depan: tidak boleh diikuti oleh"
        : kind === "?<=" ? "lihat ke belakang: harus didahului oleh"
        : kind === "?<!" ? "lihat ke belakang: tidak boleh didahului oleh"
        : `mulai grup tangkap bernama "${m[2]}"`;
      push(m[0], desc);
      depth++;
      i += m[0].length;
    } else if (c === ")") {
      depth = Math.max(0, depth - 1);
      push(")", "tutup grup");
      i++;
    } else if (c === "|") {
      push("|", "ATAU");
      i++;
    } else if (c === "^") {
      push("^", "awal teks (atau awal baris dengan flag m)");
      i++;
    } else if (c === "$") {
      push("$", "akhir teks (atau akhir baris dengan flag m)");
      i++;
    } else if (c === ".") {
      push(".", "satu karakter apa saja (kecuali baris baru, kecuali pakai flag s)");
      i++;
    } else {
      // run of plain characters; a following quantifier applies to the last one only
      let j = i;
      while (j < src.length && !/[\\[\]().|^$*+?{]/.test(src[j])) j++;
      if (j === i) j = i + 1;
      let text = src.slice(i, j);
      if (j < src.length && /[*+?{]/.test(src[j]) && text.length > 1 && /^(\*|\+|\?|\{\d+,?\d*\})/.test(src.slice(j))) {
        text = text.slice(0, -1);
        j--;
      }
      push(text, text.length === 1 ? `karakter "${text}"` : `teks "${text}"`);
      i = j;
    }
  }
  return out;
}

export const FLAGS = [
  { f: "g", label: "global", desc: "cari semua kecocokan, bukan cuma yang pertama" },
  { f: "i", label: "abaikan besar kecil", desc: "A dan a dianggap sama" },
  { f: "m", label: "multibaris", desc: "^ dan $ berlaku per baris" },
  { f: "s", label: "dotAll", desc: "titik juga cocok dengan baris baru" },
  { f: "u", label: "unicode", desc: "dukungan penuh Unicode dan \\p{...}" },
  { f: "y", label: "sticky", desc: "cocok hanya tepat di posisi lastIndex" },
] as const;

export interface Match {
  index: number;
  text: string;
  groups: (string | undefined)[];
  named: Record<string, string | undefined>;
}

/** All matches (or the first one without g). Zero-length matches advance one character so the loop ends. */
export function findMatches(pattern: string, flags: string, text: string, limit = 1000): Match[] {
  const re = new RegExp(pattern, flags.includes("g") ? flags : flags + "g");
  const out: Match[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) && out.length < limit) {
    out.push({ index: m.index, text: m[0], groups: m.slice(1), named: { ...(m.groups ?? {}) } });
    if (m[0] === "") re.lastIndex++;
    if (!flags.includes("g")) break;
  }
  return out;
}

/** Common patterns to start from. */
export const PRESETS: { label: string; pattern: string; flags: string; sample: string }[] = [
  { label: "Email", pattern: String.raw`[\w.+-]+@[\w-]+(\.[\w-]+)+`, flags: "gi", sample: "Kirim ke budi.santoso@contoh.co.id atau admin@toko-online.com ya." },
  { label: "Nomor HP Indonesia", pattern: String.raw`(\+62|62|0)8[1-9]\d{6,10}`, flags: "g", sample: "Hubungi 081234567890 atau +6285712345678, bukan 021345678." },
  { label: "URL", pattern: String.raw`https?:\/\/[^\s/$.?#].[^\s]*`, flags: "gi", sample: "Buka https://cakraawala.github.io/tools/ dan http://contoh.id/a?b=1" },
  { label: "Tanggal dd/mm/yyyy", pattern: String.raw`\b(0?[1-9]|[12]\d|3[01])\/(0?[1-9]|1[0-2])\/(\d{4})\b`, flags: "g", sample: "Lahir 17/08/1995, berlaku sampai 1/2/2030." },
  { label: "Rupiah", pattern: String.raw`Rp\s?\d{1,3}(\.\d{3})*(,\d{2})?`, flags: "g", sample: "Harga Rp150.000, ongkir Rp 12.500, total Rp162.500,00" },
  { label: "Kode pos", pattern: String.raw`\b\d{5}\b`, flags: "g", sample: "Jl. Merdeka No. 10, Bandung 40111" },
  { label: "Grup bernama", pattern: String.raw`(?<jam>\d{2}):(?<menit>\d{2})`, flags: "g", sample: "Rapat jam 09:30, makan siang 12:00." },
  { label: "Kata berulang", pattern: String.raw`\b(\w+)\s+\1\b`, flags: "gi", sample: "Ini adalah adalah contoh kalimat yang yang salah." },
];
