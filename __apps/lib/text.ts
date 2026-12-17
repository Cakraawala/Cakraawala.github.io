/** Pure text helpers for Text Toolkit. */

// ── Counting ─────────────────────────────────────────────────────────────

export interface TextStats {
  chars: number;
  charsNoSpace: number;
  words: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  /** minutes at READ_WPM / SPEAK_WPM */
  readMin: number;
  speakMin: number;
}

export const READ_WPM = 200;
export const SPEAK_WPM = 130;

/** Characters as people count them: emoji and combined letters count once. */
export function graphemes(s: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    return Array.from(new Intl.Segmenter("id", { granularity: "grapheme" }).segment(s), (x) => x.segment);
  }
  return Array.from(s);
}

export function countWords(s: string): number {
  return s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

export function stats(s: string): TextStats {
  const words = countWords(s);
  const g = graphemes(s);
  const trimmed = s.trim();
  return {
    chars: g.length,
    charsNoSpace: g.filter((c) => !/\s/.test(c)).length,
    words,
    sentences: trimmed ? trimmed.split(/[.!?…]+(?:\s+|$)/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length : 0,
    paragraphs: trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length : 0,
    lines: s ? s.split("\n").length : 0,
    readMin: words / READ_WPM,
    speakMin: words / SPEAK_WPM,
  };
}

/** 0.4 -> "kurang dari 1 menit", 2.6 -> "3 menit" */
export function minutesLabel(m: number): string {
  if (m === 0) return "0 menit";
  if (m < 1) return "kurang dari 1 menit";
  return `${Math.round(m)} menit`;
}

/** Most used words (lowercase, length >= 3), for the stats panel. */
export function topWords(s: string, n = 8): [string, number][] {
  const m = new Map<string, number>();
  for (const w of s.toLowerCase().match(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu) ?? []) {
    if (w.length >= 3) m.set(w, (m.get(w) ?? 0) + 1);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n);
}

// ── Case ─────────────────────────────────────────────────────────────────

export type CaseKind = "upper" | "lower" | "title" | "sentence" | "toggle" | "camel" | "pascal" | "snake" | "kebab" | "constant" | "dot";

/** Indonesian connectives kept lowercase in title case (except first word). */
const SMALL = new Set(["dan", "di", "ke", "dari", "yang", "atau", "untuk", "pada", "dengan", "dalam", "oleh", "the", "of", "and", "a", "an", "in", "on", "to", "for"]);

/** Split identifiers and phrases into words: "helloWorld_foo-bar" -> hello World foo bar */
export function splitWords(s: string): string[] {
  return s
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, "$1 $2")
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, "$1 $2")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

export function toCase(s: string, kind: CaseKind): string {
  switch (kind) {
    case "upper":
      return s.toUpperCase();
    case "lower":
      return s.toLowerCase();
    case "toggle":
      return Array.from(s, (c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join("");
    case "title":
      return s.replace(/[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu, (w, off: number) => {
        const lower = w.toLowerCase();
        const first = s.slice(0, off).trim() === "" || /[.!?:\n]\s*$/.test(s.slice(0, off));
        return !first && SMALL.has(lower) ? lower : cap(w);
      });
    case "sentence":
      return s.toLowerCase().replace(/(^\s*|[.!?]\s+|\n\s*)(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
  }
  // identifier styles work per line so a list of names converts in one go
  return s
    .split("\n")
    .map((line) => {
      const w = splitWords(line);
      if (!w.length) return line;
      switch (kind) {
        case "camel":
          return w.map((x, i) => (i ? cap(x) : x.toLowerCase())).join("");
        case "pascal":
          return w.map(cap).join("");
        case "snake":
          return w.map((x) => x.toLowerCase()).join("_");
        case "kebab":
          return w.map((x) => x.toLowerCase()).join("-");
        case "constant":
          return w.map((x) => x.toUpperCase()).join("_");
        case "dot":
          return w.map((x) => x.toLowerCase()).join(".");
      }
    })
    .join("\n");
}

/** URL slug: "Harga Kopi Susu Rp15.000!" -> "harga-kopi-susu-rp15000" */
export function slugify(s: string, sep = "-"): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, sep)
    .replace(new RegExp(`^\\${sep}+|\\${sep}+$`, "g"), "");
}

// ── Lines ────────────────────────────────────────────────────────────────

export type LineOp = "sortAsc" | "sortDesc" | "sortNum" | "sortLen" | "unique" | "uniqueCi" | "removeEmpty" | "reverse" | "shuffle" | "trim" | "number" | "dupesOnly";

const collator = new Intl.Collator("id", { numeric: true, sensitivity: "base" });

export function lineOp(s: string, op: LineOp, rand: () => number = Math.random): string {
  const lines = s.split("\n");
  switch (op) {
    case "sortAsc":
      return [...lines].sort(collator.compare).join("\n");
    case "sortDesc":
      return [...lines].sort((a, b) => collator.compare(b, a)).join("\n");
    case "sortNum": {
      const n = (x: string) => {
        const m = x.match(/-?\d+(?:[.,]\d+)?/);
        return m ? parseFloat(m[0].replace(",", ".")) : Infinity;
      };
      return [...lines].sort((a, b) => n(a) - n(b) || collator.compare(a, b)).join("\n");
    }
    case "sortLen":
      return [...lines].sort((a, b) => a.length - b.length || collator.compare(a, b)).join("\n");
    case "unique":
    case "uniqueCi": {
      const seen = new Set<string>();
      return lines
        .filter((l) => {
          const k = op === "uniqueCi" ? l.trim().toLowerCase() : l;
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        })
        .join("\n");
    }
    case "dupesOnly": {
      const c = new Map<string, number>();
      for (const l of lines) c.set(l, (c.get(l) ?? 0) + 1);
      return [...c.entries()]
        .filter(([l, n]) => n > 1 && l.trim())
        .map(([l, n]) => `${l} (${n}x)`)
        .join("\n");
    }
    case "removeEmpty":
      return lines.filter((l) => l.trim()).join("\n");
    case "reverse":
      return [...lines].reverse().join("\n");
    case "shuffle": {
      const a = [...lines];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a.join("\n");
    }
    case "trim":
      return lines.map((l) => l.trim()).join("\n");
    case "number": {
      const w = String(lines.length).length;
      return lines.map((l, i) => `${String(i + 1).padStart(w, " ")}. ${l}`).join("\n");
    }
  }
}

// ── Tidy ─────────────────────────────────────────────────────────────────

export type TidyOp = "spaces" | "joinLines" | "stripHtml" | "quotes" | "invisible" | "tabs";

export function tidy(s: string, op: TidyOp): string {
  switch (op) {
    case "spaces":
      return s
        .split("\n")
        .map((l) => l.replace(/[ \t\u00a0]+/g, " ").trim())
        .join("\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    case "joinLines":
      // keep paragraph breaks, join wrapped lines (common after copying from PDF)
      return s
        .split(/\n\s*\n/)
        .map((p) => p.replace(/-\n(?=\p{Ll})/gu, "").replace(/\s*\n\s*/g, " ").trim())
        .filter(Boolean)
        .join("\n\n");
    case "stripHtml":
      return s
        .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
        .replace(/<[^>]+>/g, "")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    case "quotes":
      return s.replace(/[“”„]/g, '"').replace(/[‘’‚]/g, "'").replace(/[\u2013\u2014]/g, "-").replace(/…/g, "...");
    case "invisible":
      return s.replace(INVISIBLE_RE, "");
    case "tabs":
      return s.replace(/\t/g, "  ");
  }
}

/** Reverse by grapheme so emoji and accented letters stay intact. */
export const reverseText = (s: string) => graphemes(s).reverse().join("");

// ── Lorem ipsum ──────────────────────────────────────────────────────────

const LOREM =
  "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt in culpa qui officia deserunt mollit anim id est laborum".split(
    " "
  );

/** Deterministic for a given rand. First paragraph starts with "Lorem ipsum dolor sit amet". */
export function lorem(paragraphs: number, sentencesPer = 5, rand: () => number = Math.random): string {
  const out: string[] = [];
  for (let p = 0; p < paragraphs; p++) {
    const sents: string[] = [];
    for (let s = 0; s < sentencesPer; s++) {
      const len = 6 + Math.floor(rand() * 9);
      const w = Array.from({ length: len }, () => LOREM[Math.floor(rand() * LOREM.length)]);
      if (p === 0 && s === 0) w.splice(0, 5, ...LOREM.slice(0, 5));
      if (len > 9 && rand() < 0.5) w[Math.floor(len / 2)] += ",";
      sents.push(cap(w.join(" ")) + ".");
    }
    out.push(sents.join(" "));
  }
  return out.join("\n\n");
}

// ── Email ────────────────────────────────────────────────────────────────

/** Practical format check (not full RFC 5322): one @, dotted domain, TLD of 2+ letters. */
export function emailProblem(e: string): string | null {
  const s = e.trim();
  if (!s) return "Kosong";
  if ((s.match(/@/g) ?? []).length !== 1) return "Harus ada tepat satu @";
  const [local, domain] = s.split("@");
  if (!local) return "Bagian sebelum @ kosong";
  if (local.length > 64) return "Bagian sebelum @ lebih dari 64 karakter";
  if (/^\.|\.$|\.\./.test(local)) return "Titik di awal, akhir, atau dobel sebelum @";
  if (!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)) return "Ada karakter yang tidak boleh sebelum @";
  if (!domain || !domain.includes(".")) return "Domain harus punya titik, misalnya gmail.com";
  if (!/^[A-Za-z0-9.-]+$/.test(domain)) return "Domain berisi karakter yang tidak boleh";
  if (domain.split(".").some((p) => !p || p.startsWith("-") || p.endsWith("-"))) return "Bagian domain kosong atau diawali/diakhiri tanda hubung";
  if (!/^[A-Za-z]{2,}$/.test(domain.split(".").pop()!)) return "Akhiran domain minimal 2 huruf";
  return null;
}

/** Common typos of popular Indonesian mail domains. */
const DOMAIN_FIX: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "yahoo.co": "yahoo.com",
  "yaho.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "hotmail.co": "hotmail.com",
  "outlok.com": "outlook.com",
};

export function emailSuggestion(e: string): string | null {
  const [local, domain] = e.trim().toLowerCase().split("@");
  return domain && DOMAIN_FIX[domain] ? `${local}@${DOMAIN_FIX[domain]}` : null;
}

/** Pull every email-looking string out of free text, deduplicated (case-insensitive). */
export function extractEmails(s: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of s.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) ?? []) {
    const k = m.toLowerCase();
    if (!seen.has(k)) {
      seen.add(k);
      out.push(m);
    }
  }
  return out;
}

// ── Character inspector ──────────────────────────────────────────────────

export const INVISIBLE_RE = /[\u200b-\u200d\u2060\ufeff\u00ad\u180e\u202a-\u202e\u2066-\u2069]/g;

const NAMED: Record<number, string> = {
  0x09: "Tab",
  0x0a: "Baris baru (LF)",
  0x0d: "Carriage return (CR)",
  0x20: "Spasi",
  0xa0: "Spasi tidak putus (NBSP)",
  0xad: "Soft hyphen (tak terlihat)",
  0x200b: "Zero width space (tak terlihat)",
  0x200c: "Zero width non-joiner (tak terlihat)",
  0x200d: "Zero width joiner (tak terlihat)",
  0x2060: "Word joiner (tak terlihat)",
  0xfeff: "BOM / zero width no-break (tak terlihat)",
  0x2013: "En dash",
  0x2014: "Em dash",
  0x2018: "Kutip tunggal pembuka",
  0x2019: "Kutip tunggal penutup",
  0x201c: "Kutip ganda pembuka",
  0x201d: "Kutip ganda penutup",
  0x2026: "Elipsis",
  0x202e: "Pembalik arah teks (RLO)",
};

export interface CharInfo {
  char: string;
  code: string;
  utf8: string;
  note: string;
  flag: "invisible" | "space" | "ascii" | "other";
}

export function inspectChars(s: string, limit = 500): CharInfo[] {
  return Array.from(s)
    .slice(0, limit)
    .map((char) => {
      const cp = char.codePointAt(0)!;
      const bytes = Array.from(new TextEncoder().encode(char), (b) => b.toString(16).toUpperCase().padStart(2, "0")).join(" ");
      INVISIBLE_RE.lastIndex = 0;
      const invisible = INVISIBLE_RE.test(char);
      INVISIBLE_RE.lastIndex = 0;
      const flag: CharInfo["flag"] = invisible ? "invisible" : /\s/.test(char) ? "space" : cp < 128 ? "ascii" : "other";
      return {
        char,
        code: "U+" + cp.toString(16).toUpperCase().padStart(4, "0"),
        utf8: bytes,
        note: NAMED[cp] ?? (cp < 32 ? "Karakter kontrol" : /\p{Extended_Pictographic}/u.test(char) ? "Emoji" : ""),
        flag,
      };
    });
}

/** Count of zero-width / direction-control characters (often pasted by accident). */
export const invisibleCount = (s: string) => (s.match(INVISIBLE_RE) ?? []).length;
