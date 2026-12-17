"use client";

import { useEffect, useMemo, useState } from "react";
import { Braces, Code2, Download, FileText, Sheet, Table } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ToolTabs from "@/components/ToolTabs";
import CopyButton from "@/components/CopyButton";
import { pill } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { csvToJson, htmlToMd, jsonToCsv, mdTable, mdToHtml, pastedRows, type Align, type MiniNode } from "@/lib/convert";

const TABS = [
  { key: "csv-json", label: "CSV ke JSON", icon: Braces },
  { key: "json-csv", label: "JSON ke CSV", icon: Sheet },
  { key: "md-html", label: "Markdown ke HTML", icon: Code2 },
  { key: "html-md", label: "HTML ke Markdown", icon: FileText },
  { key: "tabel", label: "Tabel Markdown", icon: Table },
] as const;
type Tab = (typeof TABS)[number]["key"];

const DEFAULTS = {
  csv: "nama,kota,umur,aktif\nBudi Santoso,Bandung,30,true\n\"Sari, S.Kom\",Medan,27,false\nAgus,Surabaya,,true",
  json: '[\n  { "id": 1, "nama": "Kopi Gayo", "harga": 85000, "stok": { "gudang": 12, "toko": 3 } },\n  { "id": 2, "nama": "Kopi Toraja", "harga": 90000, "tags": ["arabika"] }\n]',
  md: "# Catatan rilis\n\nVersi **1.2** sudah keluar. Lihat [dokumentasi](https://contoh.id/docs).\n\n- Perbaikan login\n- Ekspor `CSV`\n  - pemisah titik koma\n\n| Fitur | Status |\n|:--|:--:|\n| Ekspor | selesai |\n\n> Catatan: data lama tetap aman.",
  html: "<h2>Promo minggu ini</h2>\n<p>Diskon <strong>20%</strong> untuk semua <a href=\"https://contoh.id\">kopi</a>.</p>\n<ul><li>Gayo</li><li>Toraja</li></ul>",
  table: "Produk\tHarga\tStok\nKopi Gayo\t85000\t12\nKopi Toraja\t90000\t3",
};

const area = "w-full rounded-md border border-line bg-bg p-3 font-mono text-sm focus:border-ink focus:outline-none";

function download(text: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Output({ text, error, name, type }: { text: string; error?: string; name: string; type: string }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">Hasil</span>
        {!error && text && (
          <span className="flex gap-2">
            <CopyButton text={text} label="Salin" />
            <button onClick={() => download(text, name, type)} className="btn-tool">
              <Download size={15} /> Unduh
            </button>
          </span>
        )}
      </div>
      {error ? (
        <p className="rounded-md border-2 border-maroon bg-surface p-3 text-sm text-maroon">{error}</p>
      ) : (
        <pre className="max-h-[28rem] min-h-40 overflow-auto rounded-md border border-line bg-surface p-3 font-mono text-sm">{text}</pre>
      )}
    </div>
  );
}

const Two = ({ children }: { children: React.ReactNode }) => <div className="grid gap-6 lg:grid-cols-2 lg:items-start">{children}</div>;

export default function KonverterDataPage() {
  const [tab, setTab] = useState<Tab>("csv-json");
  const [v, setV] = useLocalStorage("konverter-data", DEFAULTS);
  const s = { ...DEFAULTS, ...v };
  const set = (p: Partial<typeof DEFAULTS>) => setV({ ...s, ...p });
  const [opt, setOpt] = useLocalStorage("konverter-data-opt", { header: true, types: true, delim: ",", pretty: true });
  const [aligns, setAligns] = useState<Align[]>([]);
  const [htmlView, setHtmlView] = useState<"kode" | "tampilan">("tampilan");

  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (TABS.some((t) => t.key === h)) setTab(h as Tab);
  }, []);
  const pick = (k: Tab) => {
    setTab(k);
    history.replaceState(null, "", `#${k}`);
  };

  const csvJson = useMemo(() => {
    try {
      const j = csvToJson(s.csv, { header: opt.header, types: opt.types });
      return { text: JSON.stringify(j, null, opt.pretty ? 2 : 0), rows: j.length };
    } catch (e) {
      return { text: "", error: (e as Error).message, rows: 0 };
    }
  }, [s.csv, opt.header, opt.types, opt.pretty]);

  const jsonCsv = useMemo(() => {
    try {
      return { text: jsonToCsv(JSON.parse(s.json), opt.delim) };
    } catch (e) {
      return { text: "", error: `JSON tidak valid: ${(e as Error).message}` };
    }
  }, [s.json, opt.delim]);

  const html = useMemo(() => mdToHtml(s.md), [s.md]);

  const [md, setMd] = useState("");
  useEffect(() => {
    if (tab !== "html-md") return;
    const doc = new DOMParser().parseFromString(s.html, "text/html");
    setMd(htmlToMd(doc.body as unknown as MiniNode));
  }, [s.html, tab]);

  const rows = useMemo(() => pastedRows(s.table), [s.table]);
  const cols = rows.length ? Math.max(...rows.map((r) => r.length)) : 0;
  const table = useMemo(() => mdTable(rows, aligns), [rows, aligns]);

  return (
    <ToolLayout title="Konverter Data">
      <div className="space-y-6">
        <ToolTabs tabs={[...TABS]} value={tab} onChange={pick} label="Pilih konversi" />

        {tab === "csv-json" && (
          <Two>
            <div className="space-y-3">
              <label className="block text-sm font-medium" htmlFor="csv">
                CSV (koma, titik koma, atau tab terdeteksi otomatis)
              </label>
              <textarea id="csv" value={s.csv} onChange={(e) => set({ csv: e.target.value })} rows={12} spellCheck={false} className={area} />
              <div className="flex flex-wrap gap-2">
                <button onClick={() => setOpt({ ...opt, header: !opt.header })} className={pill(opt.header)}>
                  Baris pertama = judul kolom
                </button>
                <button onClick={() => setOpt({ ...opt, types: !opt.types })} className={pill(opt.types)}>
                  Ubah angka dan true/false
                </button>
                <button onClick={() => setOpt({ ...opt, pretty: !opt.pretty })} className={pill(opt.pretty)}>
                  Rapi (indentasi)
                </button>
              </div>
              <p className="text-xs text-muted">Angka berawalan 0 (nomor HP, kode pos) tetap jadi teks supaya nolnya tidak hilang.</p>
            </div>
            <div className="space-y-1">
              <Output text={csvJson.text} error={csvJson.error} name="data.json" type="application/json" />
              <p className="text-xs text-muted">{csvJson.rows} baris data</p>
            </div>
          </Two>
        )}

        {tab === "json-csv" && (
          <Two>
            <div className="space-y-3">
              <label className="block text-sm font-medium" htmlFor="json">
                JSON (array objek)
              </label>
              <textarea id="json" value={s.json} onChange={(e) => set({ json: e.target.value })} rows={12} spellCheck={false} className={area} />
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted">Pemisah:</span>
                {[
                  [",", "Koma"],
                  [";", "Titik koma (Excel Indonesia)"],
                  ["\t", "Tab"],
                ].map(([d, l]) => (
                  <button key={l} onClick={() => setOpt({ ...opt, delim: d })} className={pill(opt.delim === d)}>
                    {l}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted">Objek bertingkat jadi kolom bertitik (stok.gudang). Array ditulis sebagai teks JSON.</p>
            </div>
            <Output text={jsonCsv.text} error={jsonCsv.error} name="data.csv" type="text/csv" />
          </Two>
        )}

        {tab === "md-html" && (
          <Two>
            <div className="space-y-2">
              <label className="block text-sm font-medium" htmlFor="md">
                Markdown
              </label>
              <textarea id="md" value={s.md} onChange={(e) => set({ md: e.target.value })} rows={16} spellCheck={false} className={area} />
              <p className="text-xs text-muted">Mendukung judul, tebal, miring, coret, tautan, gambar, kode, daftar (bertingkat dan centang), kutipan, garis, dan tabel. HTML mentah ditulis sebagai teks.</p>
            </div>
            <div className="space-y-3">
              <div className="flex gap-2">
                <button onClick={() => setHtmlView("tampilan")} className={pill(htmlView === "tampilan")}>
                  Tampilan
                </button>
                <button onClick={() => setHtmlView("kode")} className={pill(htmlView === "kode")}>
                  Kode HTML
                </button>
              </div>
              {htmlView === "kode" ? (
                <Output text={html} name="hasil.html" type="text/html" />
              ) : (
                <div
                  className="md-preview min-h-40 rounded-md border border-line bg-surface p-4"
                  // output of mdToHtml: input is escaped and javascript: links are removed
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              )}
            </div>
          </Two>
        )}

        {tab === "html-md" && (
          <Two>
            <div className="space-y-2">
              <label className="block text-sm font-medium" htmlFor="html">
                HTML
              </label>
              <textarea id="html" value={s.html} onChange={(e) => set({ html: e.target.value })} rows={14} spellCheck={false} className={area} />
              <p className="text-xs text-muted">Diproses di browser. Script dan style dibuang.</p>
            </div>
            <Output text={md} name="hasil.md" type="text/markdown" />
          </Two>
        )}

        {tab === "tabel" && (
          <Two>
            <div className="space-y-3">
              <label className="block text-sm font-medium" htmlFor="tbl">
                Tempel dari Excel / Google Sheets, atau ketik CSV
              </label>
              <textarea id="tbl" value={s.table} onChange={(e) => set({ table: e.target.value })} rows={10} spellCheck={false} className={area} />
              {cols > 0 && (
                <div className="space-y-2 text-sm">
                  <p className="text-muted">Rata kolom</p>
                  {Array.from({ length: cols }, (_, k) => (
                    <div key={k} className="flex flex-wrap items-center gap-2">
                      <span className="w-28 truncate">{rows[0]?.[k] || `Kolom ${k + 1}`}</span>
                      {(["left", "center", "right"] as const).map((a) => (
                        <button
                          key={a}
                          onClick={() => setAligns((x) => Array.from({ length: cols }, (_, i) => (i === k ? a : x[i] ?? "left")))}
                          className={pill((aligns[k] ?? "left") === a)}
                        >
                          {a === "left" ? "Kiri" : a === "center" ? "Tengah" : "Kanan"}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <Output text={table} name="tabel.md" type="text/markdown" />
          </Two>
        )}
      </div>
    </ToolLayout>
  );
}
