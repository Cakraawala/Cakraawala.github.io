/** Konverter Data: CSV <-> JSON, Markdown -> HTML, HTML -> Markdown, Markdown tables. */
import { detectDelimiter, parseCSV } from "@/lib/csv";

/* ---------- CSV <-> JSON ---------- */

export interface CsvToJsonOpts {
  delimiter?: string;
  header?: boolean;
  types?: boolean;
}

/** Rows to an array of objects (header) or arrays. With `types`, numbers, booleans and empty cells become real JSON values. */
export function csvToJson(text: string, opts: CsvToJsonOpts = {}): unknown[] {
  const delim = opts.delimiter || detectDelimiter(text);
  const rows = parseCSV(text.replace(/^\uFEFF/, ""), delim).filter((r) => r.some((c) => c.trim() !== ""));
  const cast = (v: string): unknown => {
    if (!opts.types) return v;
    const t = v.trim();
    if (t === "") return null;
    if (/^(true|false)$/i.test(t)) return t.toLowerCase() === "true";
    // keep leading zeros (phone numbers, zip codes) as text
    if (/^0\d/.test(t)) return v;
    if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
    return v;
  };
  if (opts.header === false) return rows.map((r) => r.map(cast));
  const [head = [], ...body] = rows;
  const keys = head.map((h, i) => h.trim() || `kolom_${i + 1}`);
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, cast(r[i] ?? "")])));
}

const csvCell = (v: unknown, delim: string): string => {
  if (v === null || v === undefined) return "";
  const s = typeof v === "object" ? JSON.stringify(v) : String(v);
  return /["\r\n]/.test(s) || s.includes(delim) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Flatten nested objects into dotted keys: {a:{b:1}} -> {"a.b":1}. Arrays stay as JSON text. */
export function flattenRow(obj: Record<string, unknown>, prefix = ""): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) Object.assign(out, flattenRow(v as Record<string, unknown>, key));
    else out[key] = v;
  }
  return out;
}

/** JSON (array of objects, array of arrays, or one object) to CSV. Columns are the union of all keys in first-seen order. */
export function jsonToCsv(input: unknown, delim = ","): string {
  const arr = Array.isArray(input) ? input : [input];
  if (arr.length && arr.every((r) => Array.isArray(r))) return (arr as unknown[][]).map((r) => r.map((c) => csvCell(c, delim)).join(delim)).join("\n");
  const rows: Record<string, unknown>[] = arr.map((r) => (r && typeof r === "object" ? flattenRow(r as Record<string, unknown>) : { value: r }));
  const cols: string[] = [];
  for (const r of rows) for (const k of Object.keys(r)) if (!cols.includes(k)) cols.push(k);
  return [cols.map((c) => csvCell(c, delim)).join(delim), ...rows.map((r) => cols.map((c) => csvCell(r[c], delim)).join(delim))].join("\n");
}

/* ---------- Markdown -> HTML ---------- */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const safeUrl = (u: string) => (/^\s*(javascript|vbscript|data):/i.test(u) ? "#" : u);

/** Inline Markdown: code, images, links, bold, italic, strikethrough. Input is escaped first, so raw HTML stays text. */
export function inlineMd(src: string): string {
  const codes: string[] = [];
  let s = src.replace(/`([^`]+)`/g, (_, c) => `\u0000${codes.push(`<code>${esc(c)}</code>`) - 1}\u0000`);
  s = esc(s);
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (_, alt, url, title) => `<img src="${safeUrl(url)}" alt="${alt}"${title ? ` title="${title}"` : ""} />`);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, url) => `<a href="${safeUrl(url)}">${text}</a>`);
  s = s.replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, "<strong>$2</strong>");
  s = s.replace(/(^|[^*\w])([*_])(?=\S)([\s\S]*?\S)\2(?![*\w])/g, "$1<em>$3</em>");
  s = s.replace(/~~(?=\S)([\s\S]*?\S)~~/g, "<del>$1</del>");
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)]);
}

// GFM: at least one dash per column, and a pipe somewhere so "---" alone stays a horizontal rule
const isTableSep = (l: string) => l.includes("|") && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(l);
const splitRow = (l: string) =>
  l
    .trim()
    .replace(/^\||\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replace(/\\\|/g, "|"));

/** Block-level Markdown (CommonMark subset): headings, paragraphs, lists, quotes, code fences, rules, tables. */
export function mdToHtml(md: string): string {
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const fence = /^\s*(```|~~~)\s*([\w+-]*)/.exec(line);
    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence[1])) body.push(lines[i++]);
      i++;
      out.push(`<pre><code${fence[2] ? ` class="language-${fence[2]}"` : ""}>${esc(body.join("\n"))}</code></pre>`);
      continue;
    }
    const h = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (h) {
      out.push(`<h${h[1].length}>${inlineMd(h[2])}</h${h[1].length}>`);
      i++;
      continue;
    }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      out.push("<hr />");
      i++;
      continue;
    }
    if (line.includes("|") && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      const head = splitRow(line);
      const aligns = splitRow(lines[i + 1]).map((c) => (c.startsWith(":") && c.endsWith(":") ? "center" : c.endsWith(":") ? "right" : c.startsWith(":") ? "left" : ""));
      const al = (k: number) => (aligns[k] ? ` style="text-align:${aligns[k]}"` : "");
      i += 2;
      const body: string[][] = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) body.push(splitRow(lines[i++]));
      out.push(
        `<table>\n<thead>\n<tr>${head.map((c, k) => `<th${al(k)}>${inlineMd(c)}</th>`).join("")}</tr>\n</thead>\n<tbody>\n` +
          body.map((r) => `<tr>${head.map((_, k) => `<td${al(k)}>${inlineMd(r[k] ?? "")}</td>`).join("")}</tr>`).join("\n") +
          `\n</tbody>\n</table>`
      );
      continue;
    }
    if (/^\s*>/.test(line)) {
      const body: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) body.push(lines[i++].replace(/^\s*>\s?/, ""));
      out.push(`<blockquote>\n${mdToHtml(body.join("\n"))}\n</blockquote>`);
      continue;
    }
    const li = /^(\s*)([-*+]|\d+[.)])\s+/.exec(line);
    if (li) {
      out.push(list(lines, i, (n) => (i = n)));
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|\s*```|\s*~~~|\s*>|\s*([-*+]|\d+[.)])\s+)/.test(lines[i]) && !(lines[i].includes("|") && isTableSep(lines[i + 1] ?? ""))) para.push(lines[i++].trim());
    out.push(`<p>${inlineMd(para.join("\n")).replace(/ {2,}\n|\\\n/g, "<br />\n")}</p>`);
  }
  return out.join("\n");
}

/** A (possibly nested) list starting at line `start`; reports where it ended through `done`. */
function list(lines: string[], start: number, done: (next: number) => void): string {
  const first = /^(\s*)([-*+]|\d+[.)])\s+/.exec(lines[start])!;
  const indent = first[1].length;
  const ordered = /\d/.test(first[2]);
  const items: string[] = [];
  let i = start;
  while (i < lines.length) {
    const m = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(lines[i]);
    if (!m || m[1].length < indent || /\d/.test(m[2]) !== ordered) {
      if (!m || m[1].length < indent) break;
      if (m[1].length === indent) break;
    }
    if (m && m[1].length > indent) {
      // nested list belongs to the previous item
      const inner = list(lines, i, (n) => (i = n));
      items[items.length - 1] = items[items.length - 1].replace(/<\/li>$/, `\n${inner}\n</li>`);
      continue;
    }
    const task = /^\[( |x|X)\]\s+(.*)$/.exec(m![3]);
    const content = task ? `<input type="checkbox" disabled${task[1] !== " " ? " checked" : ""} /> ${inlineMd(task[2])}` : inlineMd(m![3]);
    items.push(`<li>${content}</li>`);
    i++;
    while (i < lines.length && lines[i].trim() && !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i]) && /^\s{2,}/.test(lines[i])) {
      items[items.length - 1] = items[items.length - 1].replace(/<\/li>$/, ` ${inlineMd(lines[i].trim())}</li>`);
      i++;
    }
  }
  done(i);
  const startAttr = ordered && parseInt(first[2]) !== 1 ? ` start="${parseInt(first[2])}"` : "";
  return ordered ? `<ol${startAttr}>\n${items.join("\n")}\n</ol>` : `<ul>\n${items.join("\n")}\n</ul>`;
}

/* ---------- HTML -> Markdown ---------- */

/** Minimal DOM shape so this works with the browser's DOMParser and stays testable. */
export interface MiniNode {
  nodeType: number;
  nodeName: string;
  textContent: string | null;
  childNodes: ArrayLike<MiniNode>;
  getAttribute?: (n: string) => string | null;
}

export function htmlToMd(root: MiniNode): string {
  const walk = (n: MiniNode, ctx: { list?: "ul" | "ol"; index?: number; depth: number; pre?: boolean }): string => {
    if (n.nodeType === 3) return ctx.pre ? n.textContent ?? "" : (n.textContent ?? "").replace(/\s+/g, " ");
    if (n.nodeType !== 1) return "";
    const tag = n.nodeName.toLowerCase();
    const kids = (c = ctx) => Array.from(n.childNodes).map((k) => walk(k, c)).join("");
    const attr = (a: string) => n.getAttribute?.(a) ?? "";
    switch (tag) {
      case "script":
      case "style":
      case "head":
        return "";
      case "h1":
      case "h2":
      case "h3":
      case "h4":
      case "h5":
      case "h6":
        return `\n\n${"#".repeat(Number(tag[1]))} ${kids().trim()}\n\n`;
      case "p":
      case "div":
      case "section":
      case "article":
        return `\n\n${kids().trim()}\n\n`;
      case "br":
        return "  \n";
      case "hr":
        return "\n\n---\n\n";
      case "strong":
      case "b":
        return `**${kids().trim()}**`;
      case "em":
      case "i":
        return `*${kids().trim()}*`;
      case "del":
      case "s":
        return `~~${kids().trim()}~~`;
      case "code":
        return ctx.pre ? kids() : `\`${kids()}\``;
      case "pre": {
        const lang = /language-([\w+-]+)/.exec(n.childNodes[0]?.getAttribute?.("class") ?? "")?.[1] ?? "";
        return `\n\n\`\`\`${lang}\n${kids({ ...ctx, pre: true }).replace(/\n$/, "")}\n\`\`\`\n\n`;
      }
      case "a":
        return `[${kids().trim()}](${attr("href")})`;
      case "img":
        return `![${attr("alt")}](${attr("src")})`;
      case "blockquote":
        return `\n\n${kids()
          .trim()
          .split("\n")
          .map((l) => `> ${l}`.trimEnd())
          .join("\n")}\n\n`;
      case "ul":
      case "ol": {
        let k = 0;
        const items = Array.from(n.childNodes)
          .filter((c) => c.nodeType === 1 && c.nodeName.toLowerCase() === "li")
          .map((c) => walk(c, { list: tag as "ul" | "ol", index: ++k, depth: ctx.depth + 1 }))
          .join("\n");
        return ctx.depth ? `\n${items}` : `\n\n${items}\n\n`;
      }
      case "li": {
        const pad = "  ".repeat(Math.max(0, ctx.depth - 1));
        const bullet = ctx.list === "ol" ? `${ctx.index}.` : "-";
        return `${pad}${bullet} ${kids().trim()}`;
      }
      case "table": {
        const rows: string[][] = [];
        const collect = (x: MiniNode) => {
          for (const c of Array.from(x.childNodes)) {
            if (c.nodeType !== 1) continue;
            const t = c.nodeName.toLowerCase();
            if (t === "tr") rows.push(Array.from(c.childNodes).filter((d) => d.nodeType === 1).map((d) => walk(d, ctx).trim().replace(/\|/g, "\\|").replace(/\n+/g, " ")));
            else collect(c);
          }
        };
        collect(n);
        if (!rows.length) return "";
        const w = Math.max(...rows.map((r) => r.length));
        const line = (r: string[]) => `| ${Array.from({ length: w }, (_, k) => r[k] ?? "").join(" | ")} |`;
        return `\n\n${[line(rows[0]), `| ${Array(w).fill("---").join(" | ")} |`, ...rows.slice(1).map(line)].join("\n")}\n\n`;
      }
      default:
        return kids();
    }
  };
  return walk(root, { depth: 0 })
    .replace(/[ \t]+\n/g, (m) => (m.startsWith("  ") ? "  \n" : "\n"))
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/* ---------- Markdown table ---------- */

export type Align = "left" | "center" | "right";

/** Rows (first = header) to a padded Markdown table. */
export function mdTable(rows: string[][], align: Align[] = []): string {
  if (!rows.length) return "";
  const w = Math.max(...rows.map((r) => r.length));
  const cells = rows.map((r) => Array.from({ length: w }, (_, k) => (r[k] ?? "").trim().replace(/\|/g, "\\|").replace(/\n/g, " ")));
  const width = Array.from({ length: w }, (_, k) => Math.max(3, ...cells.map((r) => [...r[k]].length)));
  const pad = (s: string, k: number) => {
    const n = width[k] - [...s].length;
    const a = align[k] ?? "left";
    if (a === "right") return " ".repeat(n) + s;
    if (a === "center") return " ".repeat(Math.floor(n / 2)) + s + " ".repeat(Math.ceil(n / 2));
    return s + " ".repeat(n);
  };
  const sep = width.map((n, k) => {
    const a = align[k] ?? "left";
    return a === "center" ? `:${"-".repeat(n - 2)}:` : a === "right" ? `${"-".repeat(n - 1)}:` : "-".repeat(n);
  });
  const line = (r: string[]) => `| ${r.join(" | ")} |`;
  return [line(cells[0].map(pad)), line(sep), ...cells.slice(1).map((r) => line(r.map(pad)))].join("\n");
}

/** Pasted spreadsheet cells (tab separated) or CSV to rows. */
export function pastedRows(text: string): string[][] {
  const t = text.replace(/\r\n?/g, "\n").replace(/\n+$/, "");
  if (!t.trim()) return [];
  const delim = t.includes("\t") ? "\t" : detectDelimiter(t);
  return parseCSV(t, delim);
}

