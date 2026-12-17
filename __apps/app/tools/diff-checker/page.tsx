"use client";
import { Fragment, useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, Braces, FileText, Columns2, Rows3 } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ToolTabs from "@/components/ToolTabs";
import { pill } from "@/components/CalcParts";
import { canonicalJson, diffLines, diffWords, jsonChanges, parseJson, summary, type LineOpts, type Piece, type Row } from "@/lib/diff";

type Mode = "text" | "json";

const SAMPLES: Record<Mode, [string, string]> = {
  text: [
    "Menu Kedai Kopi\nKopi susu gula aren Rp15.000\nEs teh manis Rp5.000\nRoti bakar cokelat Rp12.000\nBuka setiap hari 08.00 - 22.00",
    "Menu Kedai Kopi\nKopi susu gula aren Rp18.000\nEs teh manis Rp5.000\nRoti bakar keju Rp13.000\nMie goreng spesial Rp15.000\nBuka setiap hari 08.00 - 22.00",
  ],
  json: [
    '{\n  "id": 101,\n  "nama": "Budi",\n  "aktif": true,\n  "role": ["admin", "editor"],\n  "alamat": { "kota": "Bandung", "kodepos": "40115" }\n}',
    '{\n  "nama": "Budi Santoso",\n  "id": 101,\n  "aktif": false,\n  "role": ["admin"],\n  "alamat": { "kota": "Bandung", "kodepos": 40115 },\n  "telepon": "081234567890"\n}',
  ],
};

const CONTEXT = 3;

export default function DiffCheckerPage() {
  const [mode, setMode] = useState<Mode>("text");
  const [left, setLeft] = useState(SAMPLES.text[0]);
  const [right, setRight] = useState(SAMPLES.text[1]);
  const [opts, setOpts] = useState<LineOpts>({});
  const [view, setView] = useState<"split" | "unified">("split");
  const [onlyDiff, setOnlyDiff] = useState(true);
  const [sortKeys, setSortKeys] = useState(true);

  // side by side is unreadable on a phone
  useEffect(() => {
    if (window.matchMedia("(max-width: 767px)").matches) setView("unified");
  }, []);

  const switchMode = (m: Mode) => {
    // keep the user's text unless it is still our sample
    if (left === SAMPLES[mode][0] && right === SAMPLES[mode][1]) {
      setLeft(SAMPLES[m][0]);
      setRight(SAMPLES[m][1]);
    }
    setMode(m);
  };

  const result = useMemo((): { rows?: Row[]; changes?: ReturnType<typeof jsonChanges>; errA?: string; errB?: string } => {
    if (mode === "text") return { rows: diffLines(left, right, opts) };
    const a = parseJson(left);
    const b = parseJson(right);
    if ("error" in a || "error" in b) return { errA: "error" in a ? a.error : undefined, errB: "error" in b ? b.error : undefined };
    return {
      rows: diffLines(canonicalJson(a.value, sortKeys), canonicalJson(b.value, sortKeys)),
      changes: jsonChanges(a.value, b.value),
    };
  }, [mode, left, right, opts, sortKeys]);

  const rows = result.rows;
  const sum = rows ? summary(rows) : null;

  return (
    <ToolLayout title="Diff Checker">
      <div className="space-y-5">
        <ToolTabs
          tabs={[
            { key: "text", label: "Teks", icon: FileText },
            { key: "json", label: "JSON", icon: Braces },
          ]}
          value={mode}
          onChange={switchMode}
          label="Jenis isi"
        />

        <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr]">
          <Input label="Versi lama" value={left} onChange={setLeft} error={result.errA} />
          <button
            onClick={() => {
              setLeft(right);
              setRight(left);
            }}
            className="btn-tool self-center justify-self-center px-2.5 py-1.5"
            aria-label="Tukar kiri dan kanan"
            title="Tukar"
          >
            <ArrowLeftRight size={15} />
          </button>
          <Input label="Versi baru" value={right} onChange={setRight} error={result.errB} />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button className={pill(view === "split")} onClick={() => setView("split")}>
            <Columns2 size={14} className="mr-1 inline" /> Berdampingan
          </button>
          <button className={pill(view === "unified")} onClick={() => setView("unified")}>
            <Rows3 size={14} className="mr-1 inline" /> Satu kolom
          </button>
          <span className="mx-1 hidden h-5 border-l border-line sm:inline" />
          <Check on={onlyDiff} set={setOnlyDiff} label="Sembunyikan baris yang sama" />
          {mode === "text" ? (
            <>
              <Check on={!!opts.ignoreCase} set={(v) => setOpts({ ...opts, ignoreCase: v })} label="Abaikan huruf besar" />
              <Check on={!!opts.ignoreSpace} set={(v) => setOpts({ ...opts, ignoreSpace: v })} label="Abaikan spasi" />
            </>
          ) : (
            <Check on={sortKeys} set={setSortKeys} label="Abaikan urutan key" />
          )}
        </div>

        {sum && (
          <p className="text-sm">
            {sum.added + sum.removed + sum.changed === 0 ? (
              <span className="text-term">Tidak ada perbedaan.</span>
            ) : (
              <>
                <span className="text-term">+{sum.added} baris baru</span> · <span className="text-maroon">-{sum.removed} baris hilang</span> · <span>{sum.changed} baris berubah</span> ·{" "}
                <span className="text-muted">{sum.same} sama</span>
              </>
            )}
          </p>
        )}

        {result.changes && result.changes.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left text-xs text-muted">
                <tr>
                  <th className="px-3 py-2">Path</th>
                  <th className="px-3 py-2">Perubahan</th>
                  <th className="px-3 py-2">Sebelum</th>
                  <th className="px-3 py-2">Sesudah</th>
                </tr>
              </thead>
              <tbody>
                {result.changes.map((c) => (
                  <tr key={c.path + c.kind} className="border-t border-line align-top">
                    <td className="px-3 py-1.5 font-mono">{c.path}</td>
                    <td className={`px-3 py-1.5 ${c.kind === "added" ? "text-term" : c.kind === "removed" ? "text-maroon" : ""}`}>
                      {{ added: "Ditambah", removed: "Dihapus", changed: "Nilai berubah", type: "Tipe berubah" }[c.kind]}
                    </td>
                    <td className="break-all px-3 py-1.5 font-mono text-muted">{c.before ?? ""}</td>
                    <td className="break-all px-3 py-1.5 font-mono">{c.after ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {rows && rows.length > 0 && <DiffView rows={rows} view={view} onlyDiff={onlyDiff} opts={opts} />}
      </div>
    </ToolLayout>
  );
}

function Input({ label, value, onChange, error }: { label: string; value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm text-muted">{label}</span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={9}
        spellCheck={false}
        className={`w-full rounded-lg border bg-bg p-3 font-mono text-sm focus:outline-none ${error ? "border-maroon" : "border-line focus:border-ink"}`}
      />
      {error && <span className="mt-1 block text-xs text-maroon">JSON tidak valid: {error}</span>}
    </label>
  );
}

function Check({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-line bg-bg px-2.5 py-1.5">
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="accent-ink" />
      {label}
    </label>
  );
}

const BG = { eq: "", del: "bg-maroon/10", add: "bg-term/10", mod: "" } as const;

function Pieces({ pieces }: { pieces: Piece[] }) {
  return (
    <>
      {pieces.map((p, i) => (
        <span key={i} className={p.type === "del" ? "rounded-sm bg-maroon/25" : p.type === "add" ? "rounded-sm bg-term/25" : ""}>
          {p.text}
        </span>
      ))}
    </>
  );
}

type Block = { kind: "rows"; rows: Row[] } | { kind: "skip"; count: number; id: number };

/** Hide long runs of equal lines, keeping CONTEXT lines around each change. */
function blocks(rows: Row[], onlyDiff: boolean, open: Set<number>): Block[] {
  if (!onlyDiff) return [{ kind: "rows", rows }];
  const out: Block[] = [];
  let i = 0;
  while (i < rows.length) {
    if (rows[i].type !== "eq") {
      const start = i;
      while (i < rows.length && rows[i].type !== "eq") i++;
      out.push({ kind: "rows", rows: rows.slice(start, i) });
      continue;
    }
    const start = i;
    while (i < rows.length && rows[i].type === "eq") i++;
    const run = rows.slice(start, i);
    const keepHead = start === 0 ? 0 : CONTEXT;
    const keepTail = i === rows.length ? 0 : CONTEXT;
    if (run.length <= keepHead + keepTail + 1 || open.has(start)) out.push({ kind: "rows", rows: run });
    else {
      if (keepHead) out.push({ kind: "rows", rows: run.slice(0, keepHead) });
      out.push({ kind: "skip", count: run.length - keepHead - keepTail, id: start });
      if (keepTail) out.push({ kind: "rows", rows: run.slice(run.length - keepTail) });
    }
  }
  return out;
}

function DiffView({ rows, view, onlyDiff, opts }: { rows: Row[]; view: "split" | "unified"; onlyDiff: boolean; opts: LineOpts }) {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const bs = blocks(rows, onlyDiff, open);
  const no = "w-10 shrink-0 select-none pr-2 text-right text-xs leading-6 text-muted";
  const cell = "min-w-0 flex-1 whitespace-pre-wrap break-all px-2 font-mono text-[13px] leading-6";

  const renderRow = (r: Row, key: string) => {
    const w = r.type === "mod" ? diffWords(r.left!.text, r.right!.text, opts) : null;
    if (view === "split") {
      return (
        <div key={key} className="grid grid-cols-2 border-b border-line/50">
          <div className={`flex ${r.type === "del" || r.type === "mod" ? "bg-maroon/10" : ""}`}>
            <span className={no}>{r.left?.no ?? ""}</span>
            <span className={cell}>{w ? <Pieces pieces={w.left} /> : r.left?.text}</span>
          </div>
          <div className={`flex border-l border-line ${r.type === "add" || r.type === "mod" ? "bg-term/10" : ""}`}>
            <span className={no}>{r.right?.no ?? ""}</span>
            <span className={cell}>{w ? <Pieces pieces={w.right} /> : r.right?.text}</span>
          </div>
        </div>
      );
    }
    const line = (sign: string, bg: string, n: number | undefined, content: React.ReactNode, k: string) => (
      <div key={k} className={`flex border-b border-line/50 ${bg}`}>
        <span className={no}>{n ?? ""}</span>
        <span className="w-4 shrink-0 select-none font-mono text-[13px] leading-6 text-muted">{sign}</span>
        <span className={cell}>{content}</span>
      </div>
    );
    if (r.type === "eq") return line(" ", "", r.right?.no, r.right?.text, key);
    if (r.type === "del") return line("-", BG.del, r.left?.no, r.left?.text, key);
    if (r.type === "add") return line("+", BG.add, r.right?.no, r.right?.text, key);
    return (
      <Fragment key={key}>
        {line("-", BG.del, r.left?.no, <Pieces pieces={w!.left} />, key + "a")}
        {line("+", BG.add, r.right?.no, <Pieces pieces={w!.right} />, key + "b")}
      </Fragment>
    );
  };

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      {bs.map((b, i) =>
        b.kind === "rows" ? (
          b.rows.map((r, j) => renderRow(r, `${i}-${j}`))
        ) : (
          <button key={`s${b.id}`} onClick={() => setOpen(new Set(open).add(b.id))} className="block w-full border-b border-line/50 bg-bg py-1 text-center text-xs text-muted hover:text-ink">
            {b.count} baris sama disembunyikan, klik untuk lihat
          </button>
        )
      )}
    </div>
  );
}
