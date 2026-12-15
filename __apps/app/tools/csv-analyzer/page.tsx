"use client";

import { useMemo, useRef, useState } from "react";
import ToolLayout from "@/components/ToolLayout";
import { ArrowDown, ArrowUp, Download, FileUp, Search, Table2, X } from "lucide-react";
import { downloadText, fmtNum, toCSV } from "@/lib/format";
import { detectDelimiter, inferType, numStats, parseCSV, toNumber, type ColType } from "@/lib/csv";


interface Column {
  name: string;
  type: ColType;
  values: (string | null)[];
  nums: (number | null)[];
}

const MAX_BYTES = 25 * 1024 * 1024;
const SHOW_ROWS = 200;

const SAMPLE = `tanggal,kota,produk,qty,harga,metode
2026-01-03,Jakarta,Kopi Susu,3,18000,QRIS
2026-01-03,Bandung,Teh Tarik,2,15000,Tunai
2026-01-04,Jakarta,Roti Bakar,1,22000,QRIS
2026-01-05,Surabaya,Kopi Susu,5,18000,Kartu
2026-01-05,Jakarta,Teh Tarik,4,15000,QRIS
2026-01-06,Bandung,Kopi Susu,2,18000,QRIS
2026-01-07,Surabaya,Roti Bakar,3,22000,Tunai
2026-01-08,Jakarta,Kopi Susu,6,18000,QRIS
2026-01-09,Medan,Teh Tarik,1,15000,Tunai
2026-01-10,Medan,Kopi Susu,2,18000,QRIS
2026-01-11,Bandung,Roti Bakar,,22000,Kartu
2026-01-12,Jakarta,Kopi Susu,4,18000,QRIS`;

function Histogram({ nums }: { nums: number[] }) {
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const bins = Array(12).fill(0) as number[];
  nums.forEach((v) => bins[max === min ? 0 : Math.min(11, Math.floor(((v - min) / (max - min)) * 12))]++);
  const top = Math.max(...bins);
  return (
    <div className="flex h-16 items-end gap-0.5" role="img" aria-label="Histogram">
      {bins.map((b, i) => (
        <div key={i} className="flex-1 bg-ink/80" style={{ height: `${(b / top) * 100}%` }} title={`${b}`} />
      ))}
    </div>
  );
}

/* ── Page ────────────────────────────────────────────────────────────── */

export default function CsvAnalyzerPage() {
  const [raw, setRaw] = useState("");
  const [fileName, setFileName] = useState("");
  const [hasHeader, setHasHeader] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ col: number; dir: 1 | -1 } | null>(null);
  const [groupCol, setGroupCol] = useState(-1);
  const [valueCol, setValueCol] = useState(-1);
  const [agg, setAgg] = useState<"sum" | "avg" | "count">("sum");
  const fileRef = useRef<HTMLInputElement>(null);

  const loadFile = async (f: File) => {
    if (f.size > MAX_BYTES) {
      setError("File lebih dari 25 MB. Potong dulu atau pakai tool desktop.");
      return;
    }
    setError("");
    setFileName(f.name);
    setRaw(await f.text());
    setSort(null);
    setGroupCol(-1);
    setValueCol(-1);
  };

  const parsed = useMemo(() => {
    if (!raw.trim()) return null;
    const delim = detectDelimiter(raw);
    const rows = parseCSV(raw.replace(/^﻿/, ""), delim);
    if (!rows.length) return null;
    const width = Math.max(...rows.map((r) => r.length));
    const header = hasHeader ? rows[0].map((h, i) => h.trim() || `Kolom ${i + 1}`) : Array.from({ length: width }, (_, i) => `Kolom ${i + 1}`);
    const body = (hasHeader ? rows.slice(1) : rows).map((r) => Array.from({ length: width }, (_, i) => r[i] ?? ""));
    const columns: Column[] = header.map((name, i) => {
      const values = body.map((r) => (r[i].trim() === "" ? null : r[i]));
      const type = inferType(values);
      return { name, type, values, nums: type === "number" ? values.map((v) => (v === null ? null : toNumber(v))) : [] };
    });
    return { delim, header, body, columns };
  }, [raw, hasHeader]);

  const view = useMemo(() => {
    if (!parsed) return [];
    const q = query.trim().toLowerCase();
    let idx = parsed.body.map((_, i) => i);
    if (q) idx = idx.filter((i) => parsed.body[i].some((c) => c.toLowerCase().includes(q)));
    if (sort) {
      const col = parsed.columns[sort.col];
      idx.sort((a, b) => {
        const va = col.type === "number" ? col.nums[a] : col.values[a];
        const vb = col.type === "number" ? col.nums[b] : col.values[b];
        if (va === null) return 1;
        if (vb === null) return -1;
        return (va < vb ? -1 : va > vb ? 1 : 0) * sort.dir;
      });
    }
    return idx;
  }, [parsed, query, sort]);

  const numericCols = parsed ? parsed.columns.map((c, i) => ({ c, i })).filter((x) => x.c.type === "number") : [];
  const textCols = parsed ? parsed.columns.map((c, i) => ({ c, i })).filter((x) => x.c.type !== "number") : [];
  const g = groupCol >= 0 ? groupCol : textCols[0]?.i ?? -1;
  const vcol = valueCol >= 0 ? valueCol : numericCols[0]?.i ?? -1;

  const grouped = useMemo(() => {
    if (!parsed || g < 0) return [];
    const map = new Map<string, { sum: number; count: number }>();
    view.forEach((r) => {
      const key = parsed.columns[g].values[r] ?? "(kosong)";
      const v = vcol >= 0 ? parsed.columns[vcol].nums[r] : null;
      const e = map.get(key) ?? { sum: 0, count: 0 };
      e.count++;
      if (v !== null) e.sum += v;
      map.set(key, e);
    });
    return Array.from(map, ([key, e]) => ({ key, value: agg === "count" ? e.count : agg === "avg" ? e.sum / e.count : e.sum }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 15);
  }, [parsed, view, g, vcol, agg]);

  const exportView = () => {
    if (!parsed) return;
    downloadText(`${fileName.replace(/\.\w+$/, "") || "data"}-filtered.csv`, toCSV([parsed.header, ...view.map((i) => parsed.body[i])]), "text/csv");
  };

  const TYPE_LABEL: Record<ColType, string> = { number: "angka", date: "tanggal", boolean: "ya/tidak", text: "teks" };

  return (
    <ToolLayout title="CSV Analyzer">
      {!parsed ? (
        <div className="space-y-4">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files[0];
              if (f) loadFile(f);
            }}
            className="rounded-xl border-2 border-dashed border-line bg-surface p-10 text-center hover:border-ink transition-colors"
          >
            <input ref={fileRef} type="file" accept=".csv,.tsv,.txt,text/csv" className="hidden" onChange={(e) => e.target.files?.[0] && loadFile(e.target.files[0])} />
            <FileUp size={32} className="mx-auto mb-3 text-muted" />
            <p className="font-semibold">Drop file CSV di sini</p>
            <p className="text-sm text-muted">Pemisah koma, titik koma, tab, atau garis tegak terdeteksi otomatis. File tidak di-upload ke mana pun.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button onClick={() => fileRef.current?.click()} className="btn-tool-solid">Pilih file</button>
              <button
                onClick={() => {
                  setFileName("contoh-penjualan.csv");
                  setRaw(SAMPLE);
                }}
                className="btn-tool"
              >
                Pakai data contoh
              </button>
            </div>
          </div>
          <details className="rounded-xl border border-line bg-surface p-4">
            <summary className="cursor-pointer text-sm font-medium">Atau tempel teks CSV</summary>
            <textarea rows={8} onBlur={(e) => {
                if (!e.target.value.trim()) return;
                setFileName("tempelan.csv");
                setRaw(e.target.value);
              }} placeholder="nama,umur&#10;Budi,25" className="mt-3 w-full rounded-lg border border-line bg-bg p-3 font-mono text-sm focus:border-ink focus:outline-none" />
            <p className="text-xs text-muted">Klik di luar kotak untuk memproses.</p>
          </details>
          {error && <p className="text-sm text-maroon">{error}</p>}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-4 text-sm">
            <Table2 size={18} />
            <span className="font-semibold">{fileName}</span>
            <span className="text-muted">
              {parsed.body.length.toLocaleString("id-ID")} baris · {parsed.columns.length} kolom · pemisah {parsed.delim === "\t" ? "tab" : `"${parsed.delim}"`}
            </span>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={hasHeader} onChange={(e) => setHasHeader(e.target.checked)} className="accent-[#111]" /> Baris pertama = judul kolom
            </label>
            <button
              onClick={() => {
                setRaw("");
                setFileName("");
                setQuery("");
              }}
              className="ml-auto inline-flex items-center gap-1 text-muted hover:text-maroon"
            >
              <X size={15} /> Ganti file
            </button>
          </div>

          {/* Column stats */}
          <section>
            <h2 className="mb-3 text-lg font-bold">Ringkasan kolom</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {parsed.columns.map((c) => {
                const filled = c.values.filter((v) => v !== null);
                const empty = c.values.length - filled.length;
                const unique = new Set(filled).size;
                const nums = c.nums.filter((v): v is number => v !== null);
                const st = c.type === "number" && nums.length ? numStats(nums) : null;
                const top =
                  c.type !== "number"
                    ? Array.from(filled.reduce((m, v) => m.set(v!, (m.get(v!) ?? 0) + 1), new Map<string, number>()))
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 5)
                    : [];
                return (
                  <div key={c.name} className="rounded-xl border border-line bg-surface p-4 text-sm">
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <span className="font-semibold break-all">{c.name}</span>
                      <span className="rounded-full border border-line px-2 py-0.5 text-xs text-muted">{TYPE_LABEL[c.type]}</span>
                    </div>
                    <p className="mb-2 text-xs text-muted">
                      {filled.length} terisi · {empty} kosong · {unique} unik
                    </p>
                    {st ? (
                      <>
                        <Histogram nums={nums} />
                        <dl className="mt-2 grid grid-cols-3 gap-x-2 gap-y-1 text-xs">
                          {(
                            [
                              ["min", st.min],
                              ["median", st.median],
                              ["max", st.max],
                              ["rata-rata", st.mean],
                              ["std dev", st.sd],
                              ["total", st.sum],
                            ] as const
                          ).map(([k, v]) => (
                            <div key={k}>
                              <dt className="text-muted">{k}</dt>
                              <dd className="font-medium tabular-nums">{fmtNum(v)}</dd>
                            </div>
                          ))}
                        </dl>
                      </>
                    ) : (
                      <ul className="space-y-1">
                        {top.map(([v, count]) => (
                          <li key={v} className="flex items-center gap-2">
                            <span className="w-24 truncate" title={v}>{v}</span>
                            <span className="h-2 flex-1 bg-ink/10">
                              <span className="block h-full bg-ink/80" style={{ width: `${(count / filled.length) * 100}%` }} />
                            </span>
                            <span className="w-8 text-right text-xs tabular-nums text-muted">{count}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Group by */}
          {g >= 0 && (
            <section className="rounded-xl border border-line bg-surface p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
                <h2 className="mr-2 text-lg font-bold">Kelompokkan</h2>
                <select value={g} onChange={(e) => setGroupCol(Number(e.target.value))} className="rounded-md border border-line bg-bg px-2 py-1.5">
                  {parsed.columns.map((c, i) => <option key={i} value={i}>per {c.name}</option>)}
                </select>
                <select value={agg} onChange={(e) => setAgg(e.target.value as typeof agg)} className="rounded-md border border-line bg-bg px-2 py-1.5">
                  <option value="sum">jumlah</option>
                  <option value="avg">rata-rata</option>
                  <option value="count">banyak baris</option>
                </select>
                {agg !== "count" && numericCols.length > 0 && (
                  <select value={vcol} onChange={(e) => setValueCol(Number(e.target.value))} className="rounded-md border border-line bg-bg px-2 py-1.5">
                    {numericCols.map(({ c, i }) => <option key={i} value={i}>{c.name}</option>)}
                  </select>
                )}
              </div>
              <ul className="space-y-1.5 text-sm">
                {grouped.map((row) => (
                  <li key={row.key} className="grid grid-cols-[8rem_minmax(0,1fr)_6rem] items-center gap-2">
                    <span className="truncate" title={row.key}>{row.key}</span>
                    <span className="h-3 bg-ink/10">
                      <span className="block h-full bg-maroon" style={{ width: `${(row.value / (grouped[0]?.value || 1)) * 100}%` }} />
                    </span>
                    <span className="text-right tabular-nums">{fmtNum(row.value)}</span>
                  </li>
                ))}
              </ul>
              {grouped.length === 15 && <p className="mt-2 text-xs text-muted">Menampilkan 15 kelompok teratas.</p>}
            </section>
          )}

          {/* Table */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="mr-2 text-lg font-bold">Data</h2>
              <div className="relative">
                <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari di semua kolom" className="rounded-md border border-line bg-bg py-1.5 pl-8 pr-3 text-sm focus:border-ink focus:outline-none" />
              </div>
              <span className="text-sm text-muted">{view.length.toLocaleString("id-ID")} baris cocok</span>
              <button onClick={exportView} className="btn-tool ml-auto py-1.5">
                <Download size={15} /> Export hasil filter
              </button>
            </div>
            <div className="max-h-[32rem] overflow-auto rounded-xl border border-line">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-surface">
                  <tr>
                    <th className="border-b border-line px-3 py-2 text-left text-xs text-muted">#</th>
                    {parsed.columns.map((c, i) => (
                      <th key={i} className="border-b border-line px-3 py-2 text-left">
                        <button
                          onClick={() => setSort((s) => (s?.col === i ? (s.dir === 1 ? { col: i, dir: -1 } : null) : { col: i, dir: 1 }))}
                          className="inline-flex items-center gap-1 font-semibold hover:text-maroon"
                        >
                          {c.name}
                          {sort?.col === i && (sort.dir === 1 ? <ArrowUp size={13} /> : <ArrowDown size={13} />)}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {view.slice(0, SHOW_ROWS).map((r) => (
                    <tr key={r} className="border-b border-line/60 hover:bg-surface">
                      <td className="px-3 py-1.5 text-xs text-muted tabular-nums">{r + 1}</td>
                      {parsed.body[r].map((cell, i) => (
                        <td key={i} className={`whitespace-nowrap px-3 py-1.5 ${parsed.columns[i].type === "number" ? "text-right tabular-nums" : ""}`}>
                          {cell || <span className="text-muted/60">-</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {view.length > SHOW_ROWS && <p className="text-xs text-muted">Menampilkan {SHOW_ROWS} baris pertama. Statistik dan export tetap memakai semua baris.</p>}
          </section>
        </div>
      )}
    </ToolLayout>
  );
}
