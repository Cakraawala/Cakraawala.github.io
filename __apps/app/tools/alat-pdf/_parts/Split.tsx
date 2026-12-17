"use client";
import { useMemo, useState } from "react";
import { Download, LoaderCircle, X } from "lucide-react";
import FileDrop from "@/components/FileDrop";
import { downloadBlob, fmtBytes } from "@/lib/format";
import { chunkPages, formatRanges, invertPages, parseRanges, pdfName } from "@/lib/pdf";
import { getPdfLib, loadPdf } from "./libs";
import { usePdf } from "./usePdf";

type Mode = "take" | "remove" | "chunk";
const MODES: [Mode, string, string][] = [
  ["take", "Ambil halaman", "Halaman terpilih jadi satu PDF baru, sesuai urutan yang kamu tulis."],
  ["remove", "Hapus halaman", "Halaman terpilih dibuang, sisanya disimpan."],
  ["chunk", "Pisah tiap N halaman", "Satu PDF dipecah jadi beberapa file."],
];

export default function Split() {
  const [file, setFile] = useState<File | null>(null);
  const pdf = usePdf(file);
  const [mode, setMode] = useState<Mode>("take");
  const [ranges, setRanges] = useState("");
  const [every, setEvery] = useState(1);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const parsed = useMemo(() => (pdf.count ? parseRanges(ranges, pdf.count) : { pages: [] as number[] }), [ranges, pdf.count]);
  const selected = new Set(ranges.trim() ? parsed.pages : []);

  const toggle = (i: number) => {
    const s = new Set(selected);
    if (s.has(i)) s.delete(i);
    else s.add(i);
    setRanges(formatRanges([...s]));
  };

  const build = async (pages: number[]) => {
    const { PDFDocument } = await getPdfLib();
    const src = await loadPdf(pdf.bytes!, file!.name);
    const out = await PDFDocument.create();
    (await out.copyPages(src, pages)).forEach((p) => out.addPage(p));
    out.setProducer("cakraawala.github.io");
    return out.save();
  };

  const run = async () => {
    if (!file || !pdf.bytes) return;
    setBusy(true);
    setMsg("");
    try {
      if (mode === "chunk") {
        const groups = chunkPages(pdf.count, every);
        for (const [k, g] of groups.entries()) {
          const bytes = await build(g);
          downloadBlob(pdfName(file.name, `-${String(k + 1).padStart(2, "0")}`), bytes, "application/pdf");
          await new Promise((r) => setTimeout(r, 250)); // browsers drop rapid-fire downloads
        }
        setMsg(`${groups.length} file diunduh. Kalau browser bertanya, izinkan unduh banyak file.`);
      } else {
        if (parsed.error || !ranges.trim()) throw new Error(parsed.error || "Pilih halaman dulu.");
        const pages = mode === "take" ? parsed.pages : invertPages(parsed.pages, pdf.count);
        if (!pages.length) throw new Error("Semua halaman terhapus. Sisakan minimal satu.");
        const bytes = await build(pages);
        downloadBlob(pdfName(file.name, mode === "take" ? `-hal-${formatRanges(parsed.pages).replace(/,\s*/g, "_")}` : "-dipangkas"), bytes, "application/pdf");
        setMsg(`PDF baru ${pages.length} halaman, ${fmtBytes(bytes.length)}.`);
      }
    } catch (e) {
      setMsg((e as Error).message);
    }
    setBusy(false);
  };

  if (!file) return <FileDrop onFiles={(f) => setFile(f[0])} accept=".pdf,application/pdf" title="Pilih satu PDF" hint="Klik halaman untuk memilih, atau tulis nomornya." />;

  const pill = (active: boolean) => `rounded-md border px-3 py-1.5 text-sm text-left ${active ? "border-ink bg-ink text-bg" : "border-line bg-bg hover:border-ink"}`;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 text-sm">
          <p className="min-w-0 truncate">
            <b>{file.name}</b> <span className="text-muted">· {pdf.count ? `${pdf.count} halaman` : "membuka..."}</span>
          </p>
          <button className="btn-tool" onClick={() => (setFile(null), setRanges(""), setMsg(""))}>
            <X size={15} /> Ganti
          </button>
        </div>
        {pdf.error && <p className="text-sm text-maroon">{pdf.error}</p>}
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
          {Array.from({ length: pdf.count }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => toggle(i)}
              disabled={mode === "chunk"}
              aria-pressed={selected.has(i)}
              className={`group relative overflow-hidden rounded-lg border-2 bg-surface text-xs transition-colors disabled:cursor-default ${
                selected.has(i) ? (mode === "remove" ? "border-maroon" : "border-ink") : "border-line hover:border-ink/50"
              }`}
            >
              <div className="flex aspect-[3/4] items-center justify-center bg-bg">
                {pdf.thumbs[i] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={pdf.thumbs[i]} alt="" className={`h-full w-full object-contain ${selected.has(i) && mode === "remove" ? "opacity-30" : ""}`} />
                ) : (
                  <span className="text-muted">...</span>
                )}
              </div>
              <span className={`block py-1 font-semibold tabular-nums ${selected.has(i) ? (mode === "remove" ? "bg-maroon text-bg" : "bg-ink text-bg") : ""}`}>{i + 1}</span>
            </button>
          ))}
        </div>
        {pdf.count > pdf.thumbs.length && pdf.thumbs.length >= 300 && <p className="text-xs text-muted">Pratinjau hanya 300 halaman pertama. Nomor halaman setelahnya tetap bisa ditulis.</p>}
      </div>

      <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
        <div className="grid gap-2">
          {MODES.map(([k, l]) => (
            <button key={k} className={pill(mode === k)} onClick={() => setMode(k)}>
              {l}
            </button>
          ))}
          <p className="text-xs text-muted">{MODES.find((m) => m[0] === mode)![2]}</p>
        </div>
        {mode === "chunk" ? (
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Halaman per file</span>
            <input type="number" min={1} max={pdf.count || 1} value={every} onChange={(e) => setEvery(Math.max(1, Number(e.target.value) || 1))} className="w-full rounded-lg border border-line bg-bg px-3 py-2 focus:border-ink focus:outline-none" />
            <span className="mt-1 block text-xs text-muted">Hasil: {pdf.count ? Math.ceil(pdf.count / every) : 0} file.</span>
          </label>
        ) : (
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Halaman</span>
            <input value={ranges} onChange={(e) => setRanges(e.target.value)} placeholder="mis. 1-3, 5, 8-" className="w-full rounded-lg border border-line bg-bg px-3 py-2 font-mono focus:border-ink focus:outline-none" />
            <span className={`mt-1 block text-xs ${parsed.error && ranges.trim() ? "text-maroon" : "text-muted"}`}>
              {ranges.trim() && parsed.error ? parsed.error : `Bisa juga "ganjil" atau "genap". ${selected.size ? `${selected.size} halaman dipilih.` : ""}`}
            </span>
          </label>
        )}
        <button className="btn-tool-solid w-full" disabled={busy || !pdf.count} onClick={run}>
          {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Download size={16} />}
          {busy ? "Memproses..." : "Unduh hasil"}
        </button>
        {msg && <p className="text-sm text-muted">{msg}</p>}
      </div>
    </div>
  );
}
