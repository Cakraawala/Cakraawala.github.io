"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ToolLayout from "@/components/ToolLayout";
import CopyButton from "@/components/CopyButton";
import { pill } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { explain, FLAGS, PRESETS, type Match } from "@/lib/regex";

// Matching runs in a worker so a pattern with catastrophic backtracking cannot freeze the page.
const WORKER_SRC = `
self.onmessage = (e) => {
  const { id, pattern, flags, text, replacement } = e.data;
  try {
    const re = new RegExp(pattern, flags.includes("g") ? flags : flags + "g");
    const out = [];
    let m;
    while ((m = re.exec(text)) && out.length < 1000) {
      out.push({ index: m.index, text: m[0], groups: m.slice(1), named: Object.assign({}, m.groups || {}) });
      if (m[0] === "") re.lastIndex++;
      if (!flags.includes("g")) break;
    }
    const replaced = replacement === null ? null : text.replace(new RegExp(pattern, flags), replacement);
    self.postMessage({ id, matches: out, replaced, capped: out.length >= 1000 });
  } catch (err) {
    self.postMessage({ id, error: String(err && err.message || err) });
  }
};`;
const TIMEOUT = 1500;

type Result = { matches: Match[]; replaced: string | null; capped: boolean } | { error: string } | { timeout: true } | null;

function useRegexWorker(pattern: string, flags: string, text: string, replacement: string | null): Result {
  const [result, setResult] = useState<Result>(null);
  const worker = useRef<Worker | null>(null);
  const seq = useRef(0);
  const make = () => new Worker(URL.createObjectURL(new Blob([WORKER_SRC], { type: "text/javascript" })));

  useEffect(() => () => worker.current?.terminate(), []);
  useEffect(() => {
    if (!pattern) {
      setResult(null);
      return;
    }
    try {
      new RegExp(pattern, flags);
    } catch (e) {
      setResult({ error: (e as Error).message });
      return;
    }
    const id = ++seq.current;
    worker.current ??= make();
    const w = worker.current;
    const t = setTimeout(() => {
      if (seq.current !== id) return;
      w.terminate();
      worker.current = null;
      setResult({ timeout: true });
    }, TIMEOUT);
    w.onmessage = (e) => {
      if (e.data.id !== seq.current) return;
      clearTimeout(t);
      setResult(e.data.error ? { error: e.data.error } : { matches: e.data.matches, replaced: e.data.replaced, capped: e.data.capped });
    };
    const send = setTimeout(() => w.postMessage({ id, pattern, flags, text, replacement }), 120);
    return () => {
      clearTimeout(send);
      clearTimeout(t);
    };
  }, [pattern, flags, text, replacement]);
  return result;
}

const MARKS = ["bg-amber-500/30", "bg-sky-500/30"];

export default function RegexTesterPage() {
  const [s, setS] = useLocalStorage("regex-tester", { pattern: PRESETS[0].pattern, flags: PRESETS[0].flags, text: PRESETS[0].sample, replace: "", replaceOn: false });
  const set = (p: Partial<typeof s>) => setS({ ...s, ...p });
  const result = useRegexWorker(s.pattern, s.flags, s.text, s.replaceOn ? s.replace : null);
  const parts = useMemo(() => explain(s.pattern), [s.pattern]);
  const ok = result && "matches" in result ? result : null;

  const highlighted = useMemo(() => {
    if (!ok) return null;
    const out: React.ReactNode[] = [];
    let pos = 0;
    ok.matches.forEach((m, i) => {
      if (m.index > pos) out.push(s.text.slice(pos, m.index));
      out.push(
        <mark key={i} className={`rounded-sm text-ink ${MARKS[i % 2]} ${m.text === "" ? "border-l-2 border-maroon" : ""}`} title={`#${i + 1} di posisi ${m.index}`}>
          {m.text}
        </mark>
      );
      pos = m.index + m.text.length;
    });
    out.push(s.text.slice(pos));
    return out;
  }, [ok, s.text]);

  const toggleFlag = (f: string) => set({ flags: s.flags.includes(f) ? s.flags.replace(f, "") : s.flags + f });
  const area = "w-full rounded-md border border-line bg-bg p-3 font-mono text-sm focus:border-ink focus:outline-none";

  return (
    <ToolLayout title="Regex Tester & Explainer">
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2">
          <span className="self-center text-sm text-muted">Contoh:</span>
          {PRESETS.map((p) => (
            <button key={p.label} onClick={() => set({ pattern: p.pattern, flags: p.flags, text: p.sample })} className={pill(s.pattern === p.pattern)}>
              {p.label}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium" htmlFor="pattern">
            Pola
          </label>
          <div className="flex items-center gap-1 rounded-md border border-ink bg-bg px-3 font-mono">
            <span className="text-muted">/</span>
            <input
              id="pattern"
              value={s.pattern}
              onChange={(e) => set({ pattern: e.target.value })}
              spellCheck={false}
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent py-2.5 focus:outline-none"
            />
            <span className="text-muted">/{s.flags}</span>
            <CopyButton text={`/${s.pattern}/${s.flags}`} />
          </div>
          <div className="flex flex-wrap gap-2">
            {FLAGS.map((f) => (
              <button key={f.f} onClick={() => toggleFlag(f.f)} aria-pressed={s.flags.includes(f.f)} title={f.desc} className={pill(s.flags.includes(f.f))}>
                <b className="font-mono">{f.f}</b> {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
          <div className="space-y-3">
            <label className="block text-sm font-medium" htmlFor="text">
              Teks uji
            </label>
            <textarea id="text" value={s.text} onChange={(e) => set({ text: e.target.value })} rows={7} spellCheck={false} className={area} />
            <div className="min-h-24 whitespace-pre-wrap break-words rounded-md border border-line bg-surface p-3 font-mono text-sm" aria-label="Hasil sorotan">
              {result && "error" in result ? (
                <span className="text-maroon">Pola tidak valid: {result.error}</span>
              ) : result && "timeout" in result ? (
                <span className="text-maroon">Pola terlalu berat dan dihentikan setelah {TIMEOUT / 1000} detik. Biasanya karena kuantifier bertumpuk, misalnya (a+)+.</span>
              ) : (
                highlighted ?? <span className="text-muted">Isi pola untuk mulai.</span>
              )}
            </div>
            {ok && (
              <p className="text-sm text-muted">
                {ok.matches.length === 0 ? "Tidak ada yang cocok." : `${ok.matches.length}${ok.capped ? "+" : ""} kecocokan`}
                {!s.flags.includes("g") && ok.matches.length > 0 && " (hanya yang pertama, aktifkan flag g untuk semua)"}
              </p>
            )}

            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={s.replaceOn} onChange={(e) => set({ replaceOn: e.target.checked })} />
              Ganti teks (replace)
            </label>
            {s.replaceOn && (
              <>
                <input value={s.replace} onChange={(e) => set({ replace: e.target.value })} placeholder="Pengganti, bisa pakai $1, $2, $<nama>, $&" className={area} />
                {ok?.replaced != null && (
                  <div className="space-y-2">
                    <div className="whitespace-pre-wrap break-words rounded-md border border-line bg-surface p-3 font-mono text-sm">{ok.replaced}</div>
                    <CopyButton text={ok.replaced} label="Salin hasil" />
                  </div>
                )}
              </>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-line bg-surface p-4">
              <p className="mb-2 font-medium">Penjelasan pola</p>
              {parts.length ? (
                <ul className="space-y-1.5 text-sm">
                  {parts.map((p, i) => (
                    <li key={i} className="flex gap-3" style={{ paddingLeft: `${p.depth * 16}px` }}>
                      <code className="shrink-0 rounded bg-bg px-1.5 py-0.5 font-mono text-xs">{p.token}</code>
                      <span className="text-muted">{p.desc}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">Belum ada pola.</p>
              )}
            </div>

            {ok && ok.matches.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-line bg-surface">
                <table className="w-full text-sm">
                  <thead className="text-left text-muted">
                    <tr className="border-b border-line">
                      <th className="p-2.5 font-normal">#</th>
                      <th className="p-2.5 font-normal">Cocok</th>
                      <th className="p-2.5 font-normal">Posisi</th>
                      <th className="p-2.5 font-normal">Grup</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ok.matches.slice(0, 200).map((m, i) => (
                      <tr key={i} className="border-b border-line/60 align-top last:border-0">
                        <td className="p-2.5 text-muted">{i + 1}</td>
                        <td className="p-2.5 font-mono">{m.text || <span className="text-muted">(kosong)</span>}</td>
                        <td className="p-2.5 tabular-nums text-muted">{m.index}</td>
                        <td className="p-2.5 font-mono text-xs">
                          {m.groups.map((g, k) => (
                            <span key={k} className="block">
                              ${k + 1}: {g ?? <span className="text-muted">-</span>}
                            </span>
                          ))}
                          {Object.entries(m.named).map(([k, v]) => (
                            <span key={k} className="block">
                              {k}: {v ?? "-"}
                            </span>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <details className="rounded-xl border border-line bg-surface p-4">
          <summary className="cursor-pointer font-medium">Contekan singkat</summary>
          <div className="mt-3 grid gap-x-8 gap-y-1 font-mono text-sm sm:grid-cols-2">
            {[
              [".", "karakter apa saja"],
              ["\\d \\w \\s", "digit, huruf/angka, spasi"],
              ["\\D \\W \\S", "kebalikannya"],
              ["[abc] [^abc]", "salah satu / selain"],
              ["[a-z0-9]", "rentang"],
              ["^ $", "awal / akhir"],
              ["\\b", "batas kata"],
              ["* + ?", "0+, 1+, 0 atau 1"],
              ["{3} {2,} {2,5}", "jumlah tertentu"],
              ["*? +?", "versi lazy"],
              ["(abc)", "grup tangkap"],
              ["(?:abc)", "grup tanpa tangkap"],
              ["(?<nama>abc)", "grup bernama"],
              ["a|b", "a atau b"],
              ["(?=x) (?!x)", "diikuti / tidak diikuti x"],
              ["\\1", "ulangi grup 1"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-line/60 py-1">
                <span>{k}</span>
                <span className="font-sans text-muted">{v}</span>
              </div>
            ))}
          </div>
        </details>
        <p className="text-xs text-muted">Memakai mesin regex JavaScript bawaan browser. Sintaks PHP, Python, atau Java sebagian besar sama, tapi ada beda kecil.</p>
      </div>
    </ToolLayout>
  );
}
