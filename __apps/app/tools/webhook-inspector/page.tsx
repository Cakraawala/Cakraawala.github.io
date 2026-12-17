"use client";
import { useMemo, useState } from "react";
import { Search, Sparkles, Trash2 } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import CopyButton from "@/components/CopyButton";
import JsonTree from "@/components/JsonTree";
import { Warn, pill } from "@/components/CalcParts";
import { WEBHOOK_SAMPLES } from "@/data/webhook-samples";
import { PATH_STYLES, asTimestamp, detect, flatten, fmtWib, formatPath, get, parsePayload, type Json, type PathStyle } from "@/lib/webhook";
import { useLocalStorage } from "@/lib/useLocalStorage";

const show = (v: Json | undefined) => (v === undefined ? "(tidak ada)" : typeof v === "string" ? v : JSON.stringify(v));

export default function WebhookInspectorPage() {
  const [text, setText] = useState(() => JSON.stringify(WEBHOOK_SAMPLES[0].body, null, 2));
  const [style, setStyle] = useLocalStorage<PathStyle>("webhook-path-style", "js");
  const [q, setQ] = useState("");

  const parsed = useMemo(() => parsePayload(text), [text]);
  const value = "value" in parsed ? parsed.value : null;
  const found = useMemo(() => (value === null ? null : detect(value)), [value]);
  const leaves = useMemo(() => (value === null ? [] : flatten(value)), [value]);
  const pathOf = (segs: (string | number)[]) => formatPath(segs, style);
  const note = (v: Json) => {
    const d = asTimestamp(v);
    return d ? fmtWib(d) : null;
  };
  const ql = q.trim().toLowerCase();
  const filtered = ql ? leaves.filter((l) => l.segs.join(".").toLowerCase().includes(ql) || String(l.value).toLowerCase().includes(ql)) : leaves;

  const prettify = () => {
    if (value !== null) setText(JSON.stringify(value, null, 2));
  };

  return (
    <ToolLayout title="Webhook Inspector">
      <div className="space-y-5">
        <div className="space-y-2">
          <p className="text-sm text-muted">Contoh payload:</p>
          <div className="flex flex-wrap gap-2">
            {WEBHOOK_SAMPLES.map((s) => (
              <button key={s.key} className="rounded-md border border-line bg-surface px-3 py-1.5 text-sm hover:border-ink" onClick={() => setText(JSON.stringify(s.body, null, 2))}>
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="wh-input" className="text-sm text-muted">
                Tempel body webhook (JSON atau form-urlencoded)
              </label>
              <div className="flex gap-3">
                <button onClick={prettify} disabled={value === null} className="text-xs text-muted hover:text-maroon disabled:opacity-40">
                  Rapikan
                </button>
                <button onClick={() => setText("")} className="inline-flex items-center gap-1 text-xs text-muted hover:text-maroon">
                  <Trash2 size={12} /> Kosongkan
                </button>
              </div>
            </div>
            <textarea
              id="wh-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={18}
              spellCheck={false}
              className={`w-full rounded-lg border bg-bg p-3 font-mono text-[13px] focus:outline-none ${"error" in parsed && text.trim() ? "border-maroon" : "border-line focus:border-ink"}`}
            />
            {"error" in parsed ? text.trim() && <Warn>{parsed.error}</Warn> : <p className="text-xs text-muted">{parsed.format === "form" ? "Dibaca sebagai form-urlencoded." : "JSON valid."} {leaves.length} field. Tidak ada yang dikirim ke server.</p>}
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted">Tulis path untuk:</span>
              {PATH_STYLES.map((p) => (
                <button key={p.key} className={pill(style === p.key)} onClick={() => setStyle(p.key)}>
                  {p.label}
                </button>
              ))}
            </div>

            {found && value !== null && (
              <div className="space-y-2 rounded-xl border-2 border-ink bg-surface p-4">
                <p className="flex items-center gap-2 font-semibold">
                  <Sparkles size={16} className="text-maroon" /> {found.name}
                </p>
                <div className="divide-y divide-line/70 text-sm">
                  {found.fields.map((f) => {
                    const v = get(value, f.segs);
                    if (v === undefined) return null;
                    const ts = asTimestamp(v);
                    const path = pathOf(f.segs);
                    return (
                      <div key={f.label} className="space-y-0.5 py-2">
                        <div className="flex flex-wrap justify-between gap-x-3">
                          <span className="text-muted">{f.label}</span>
                          <span className="break-all text-right font-medium">
                            {show(v)}
                            {ts && <span className="block text-xs font-normal text-muted">{fmtWib(ts)}</span>}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <code className="min-w-0 flex-1 truncate text-xs text-muted" title={path}>
                            {path}
                          </code>
                          <CopyButton text={path} label="Salin path" />
                        </div>
                      </div>
                    );
                  })}
                </div>
                {found.note && <p className="text-xs text-muted">{found.note}</p>}
              </div>
            )}

            {value !== null && (
              <div className="max-h-[28rem] overflow-auto rounded-xl border border-line bg-surface p-3 font-mono text-[13px]">
                <JsonTree value={value} pathOf={pathOf} note={note} openDepth={8} />
              </div>
            )}
          </div>
        </div>

        {value !== null && leaves.length > 0 && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">Semua field ({filtered.length})</p>
              <label className="flex items-center gap-2 rounded-lg border border-line bg-bg px-3 py-1.5 focus-within:border-ink">
                <Search size={14} className="text-muted" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari field atau nilai" className="w-48 bg-transparent text-sm focus:outline-none" />
              </label>
            </div>
            <div className="max-h-96 overflow-auto rounded-xl border border-line">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-surface text-left text-xs text-muted">
                  <tr>
                    <th className="px-3 py-2">Path</th>
                    <th className="px-3 py-2">Tipe</th>
                    <th className="px-3 py-2">Nilai</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.slice(0, 500).map((l) => {
                    const path = pathOf(l.segs);
                    const ts = asTimestamp(l.value);
                    return (
                      <tr key={l.segs.join("\u0000")} className="border-t border-line align-top">
                        <td className="px-3 py-1.5">
                          <span className="inline-flex items-start gap-1.5">
                            <code className="break-all text-xs">{path}</code>
                            <CopyButton text={path} />
                          </span>
                        </td>
                        <td className="px-3 py-1.5 text-muted">{l.type}</td>
                        <td className="break-all px-3 py-1.5 font-mono text-xs">
                          {show(l.value)}
                          {ts && <span className="block font-sans text-muted">{fmtWib(ts)}</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </ToolLayout>
  );
}
