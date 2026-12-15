"use client";
import { useMemo, useState } from "react";
import { Minimize2, Maximize2, Trash2, ChevronRight, ArrowDownAZ } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import CopyButton from "@/components/CopyButton";

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
type View = "code" | "tree" | "types";

/* ── Error location ─────────────────────────────────────────────────────── */

/** Browsers report errors differently; normalise to a char offset when possible. */
function errorOffset(msg: string, text: string): number | null {
  const pos = msg.match(/position (\d+)/i);
  if (pos) return Number(pos[1]);
  const lc = msg.match(/line (\d+) column (\d+)/i);
  if (lc) {
    const lines = text.split("\n");
    let off = 0;
    for (let i = 0; i < Number(lc[1]) - 1 && i < lines.length; i++) off += lines[i].length + 1;
    return off + Number(lc[2]) - 1;
  }
  if (/unexpected end/i.test(msg)) return text.length;
  return null;
}

function locate(text: string, offset: number) {
  const before = text.slice(0, offset);
  const line = before.split("\n").length;
  const col = offset - before.lastIndexOf("\n");
  const lineText = text.split("\n")[line - 1] ?? "";
  return { line, col, lineText };
}

/* ── Highlighting ───────────────────────────────────────────────────────── */

const TOKEN = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false)\b|\b(null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|([{}[\],])/g;

function Highlighted({ code }: { code: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const m of code.matchAll(TOKEN)) {
    const idx = m.index ?? 0;
    if (idx > last) parts.push(code.slice(last, idx));
    let cls = "text-muted";
    if (m[1]) cls = m[2] ? "text-maroon font-medium" : "text-term";
    else if (m[3]) cls = "text-blue-700";
    else if (m[4]) cls = "text-muted italic";
    else if (m[5]) cls = "text-amber-700";
    parts.push(
      <span key={i++} className={cls}>
        {m[1] ?? m[0]}
      </span>
    );
    if (m[1] && m[2]) parts.push(m[2]);
    last = idx + m[0].length;
  }
  parts.push(code.slice(last));
  return <>{parts}</>;
}

/* ── Tree view ──────────────────────────────────────────────────────────── */

function TreeNode({ k, v, depth, path }: { k: string | null; v: Json; depth: number; path: string }) {
  const [open, setOpen] = useState(depth < 2);
  const isObj = v !== null && typeof v === "object";
  const entries = isObj ? (Array.isArray(v) ? v.map((x, i) => [String(i), x] as const) : Object.entries(v)) : [];
  const label = k === null ? "root" : k;

  if (!isObj) {
    const cls = typeof v === "string" ? "text-term" : typeof v === "number" ? "text-amber-700" : typeof v === "boolean" ? "text-blue-700" : "text-muted italic";
    return (
      <div className="flex gap-2 py-0.5 pl-5 group" title={path}>
        <span className="text-maroon">{label}:</span>
        <span className={`${cls} break-all`}>{JSON.stringify(v)}</span>
        <CopyButton text={path} className="opacity-0 group-hover:opacity-100" size={11} />
      </div>
    );
  }
  return (
    <div>
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-1 py-0.5 hover:text-maroon transition-colors">
        <ChevronRight size={13} className={`transition-transform ${open ? "rotate-90" : ""}`} />
        <span className="text-maroon">{label}</span>
        <span className="text-muted text-[11px]">
          {Array.isArray(v) ? `[${entries.length}]` : `{${entries.length}}`}
        </span>
      </button>
      {open && (
        <div className="ml-2 border-l border-line pl-2">
          {entries.map(([ck, cv]) => (
            <TreeNode
              key={ck}
              k={ck}
              v={cv}
              depth={depth + 1}
              path={Array.isArray(v) ? `${path}[${ck}]` : /^[A-Za-z_$][\w$]*$/.test(ck) ? `${path}.${ck}` : `${path}["${ck}"]`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ── JSON → TypeScript ──────────────────────────────────────────────────── */

function toTypes(root: Json): string {
  const out: string[] = [];
  const seen = new Map<string, string>();
  const pascal = (s: string) => s.replace(/(^|[^A-Za-z0-9])([a-z0-9])/gi, (_, __, c: string) => c.toUpperCase()).replace(/[^A-Za-z0-9]/g, "") || "Item";

  const typeOf = (v: Json, name: string): string => {
    if (v === null) return "null";
    if (Array.isArray(v)) {
      if (v.length === 0) return "unknown[]";
      const types = Array.from(new Set(v.map((x) => typeOf(x, name.replace(/s$/, "")))));
      const t = types.length === 1 ? types[0] : `(${types.join(" | ")})`;
      return `${t}[]`;
    }
    if (typeof v === "object") {
      const body = Object.entries(v)
        .map(([k, x]) => `  ${/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)}: ${typeOf(x, pascal(k))};`)
        .join("\n");
      const key = body;
      if (seen.has(key)) return seen.get(key)!;
      let iname = pascal(name);
      while (out.some((d) => d.startsWith(`export interface ${iname} `))) iname += "_";
      seen.set(key, iname);
      out.push(`export interface ${iname} {\n${body}\n}`);
      return iname;
    }
    return typeof v;
  };
  const rootType = typeOf(root, "Root");
  if (!out.some((d) => d.includes(`interface ${rootType} `))) out.push(`export type Root = ${rootType};`);
  return out.join("\n\n");
}

const sortKeys = (v: Json): Json =>
  Array.isArray(v)
    ? v.map(sortKeys)
    : v !== null && typeof v === "object"
    ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]))
    : v;

function stats(v: Json) {
  let keys = 0;
  let depth = 0;
  const walk = (x: Json, d: number) => {
    depth = Math.max(depth, d);
    if (Array.isArray(x)) x.forEach((y) => walk(y, d + 1));
    else if (x !== null && typeof x === "object") Object.values(x).forEach((y) => (keys++, walk(y, d + 1)));
  };
  walk(v, 0);
  return { keys, depth };
}

const SAMPLE = `{"user":{"id":42,"name":"Cakra","active":true,"roles":["admin","dev"]},"messages":[{"id":"wamid.1","type":"text","text":{"body":"Halo"},"timestamp":"1734230400"}],"meta":null}`;

/* ── Page ───────────────────────────────────────────────────────────────── */

export default function JsonFormatterPage() {
  const [input, setInput] = useState("");
  const [indent, setIndent] = useState<number | "tab">(2);
  const [minified, setMinified] = useState(false);
  const [sorted, setSorted] = useState(false);
  const [view, setView] = useState<View>("code");

  const result = useMemo(() => {
    if (!input.trim()) return null;
    try {
      const parsed = JSON.parse(input) as Json;
      return { ok: true as const, value: parsed };
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Invalid JSON";
      const off = errorOffset(msg, input);
      return { ok: false as const, msg, loc: off !== null ? locate(input, off) : null };
    }
  }, [input]);

  const output = useMemo(() => {
    if (!result?.ok) return "";
    const v = sorted ? sortKeys(result.value) : result.value;
    return minified ? JSON.stringify(v) : JSON.stringify(v, null, indent === "tab" ? "\t" : indent);
  }, [result, sorted, minified, indent]);

  const types = useMemo(() => (result?.ok && view === "types" ? toTypes(result.value) : ""), [result, view]);
  const info = result?.ok ? stats(result.value) : null;
  const shown = view === "types" ? types : output;

  const btn = (active: boolean) =>
    `flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono border transition-colors ${
      active ? "bg-ink text-bg border-ink" : "border-line text-muted hover:text-soft hover:border-ink/40"
    }`;

  return (
    <ToolLayout title="JSON Formatter" description="Format, minify, validasi dengan lokasi error, tree view, dan generate tipe TypeScript.">
      <div className="space-y-4">
        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setMinified(false)} className={btn(!minified)}>
            <Maximize2 size={13} /> Format
          </button>
          <button onClick={() => setMinified(true)} className={btn(minified)}>
            <Minimize2 size={13} /> Minify
          </button>
          <button onClick={() => setSorted((s) => !s)} className={btn(sorted)} aria-pressed={sorted}>
            <ArrowDownAZ size={13} /> Sort keys
          </button>
          {!minified && (
            <div className="flex items-center gap-1 ml-1">
              <span className="text-muted text-xs font-mono">indent</span>
              {([2, 4, "tab"] as const).map((n) => (
                <button key={n} onClick={() => setIndent(n)} className={`${btn(indent === n)} px-2`}>
                  {n}
                </button>
              ))}
            </div>
          )}
          <div className="ml-auto flex gap-2">
            <button onClick={() => setInput(SAMPLE)} className={btn(false)}>
              Contoh
            </button>
            <button onClick={() => setInput("")} className={btn(false)}>
              <Trash2 size={12} /> Clear
            </button>
          </div>
        </div>

        {/* Status */}
        {result && (
          <div
            className={`px-4 py-2.5 text-xs font-mono border ${
              result.ok ? "border-term text-term" : "border-maroon text-maroon"
            }`}
            role="status"
          >
            {result.ok ? (
              <>
                ✓ Valid JSON · {info?.keys} key · kedalaman {info?.depth} · {new Blob([input]).size.toLocaleString("id-ID")} byte
                {output && ` → ${new Blob([output]).size.toLocaleString("id-ID")} byte`}
              </>
            ) : (
              <div className="space-y-1">
                <p>
                  ✗ {result.loc ? `Baris ${result.loc.line}, kolom ${result.loc.col}: ` : ""}
                  {result.msg}
                </p>
                {result.loc && (
                  <pre className="text-ink whitespace-pre overflow-x-auto">
                    {result.loc.lineText}
                    {"\n"}
                    <span className="text-maroon">{" ".repeat(Math.max(0, result.loc.col - 1))}^</span>
                  </pre>
                )}
              </div>
            )}
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-4">
          {/* Input */}
          <div>
            <span className="block mb-2 text-xs text-muted font-mono">Input</span>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={'{\n  "key": "value"\n}'}
              rows={22}
              spellCheck={false}
              aria-label="JSON input"
              className="w-full bg-bg border border-line rounded-xl px-4 py-3 text-soft text-sm font-mono focus:outline-none focus:border-ink transition-colors resize-y placeholder:text-muted/70 leading-relaxed"
            />
          </div>

          {/* Output */}
          <div className="min-w-0">
            <div className="flex items-center justify-between mb-2">
              <div className="flex gap-1">
                {(["code", "tree", "types"] as const).map((v) => (
                  <button key={v} onClick={() => setView(v)} className={`${btn(view === v)} py-1 text-[11px] uppercase`}>
                    {v === "code" ? "Output" : v === "tree" ? "Tree" : "TS types"}
                  </button>
                ))}
              </div>
              {view !== "tree" && <CopyButton text={shown} label="Salin" />}
            </div>
            <div className="h-[calc(22*1.625rem+1.5rem)] overflow-auto bg-bg border border-line rounded-xl px-4 py-3 text-sm font-mono leading-relaxed">
              {!result?.ok ? (
                <span className="text-muted">Output akan muncul di sini...</span>
              ) : view === "tree" ? (
                <TreeNode k={null} v={result.value} depth={0} path="$" />
              ) : (
                <pre className={minified && view === "code" ? "whitespace-pre-wrap break-all" : "whitespace-pre"}>
                  <Highlighted code={shown} />
                </pre>
              )}
            </div>
            {view === "tree" && result?.ok && (
              <p className="mt-2 text-[11px] text-muted">Hover sebuah nilai lalu klik copy untuk menyalin path-nya (mis. <code>$.messages[0].text.body</code>).</p>
            )}
          </div>
        </div>
      </div>
    </ToolLayout>
  );
}
