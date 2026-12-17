"use client";
import { useEffect, useRef, useState } from "react";
import { Download, LoaderCircle, X } from "lucide-react";
import FileDrop from "@/components/FileDrop";
import { downloadBlob, fmtBytes } from "@/lib/format";
import { parseRanges } from "@/lib/pdf";
import { renderPage } from "./libs";
import { usePdf } from "./usePdf";

const DPI = [72, 150, 200, 300];
interface Out {
  page: number;
  blob: Blob;
  url: string;
  w: number;
  h: number;
}

export default function ToImages() {
  const [file, setFile] = useState<File | null>(null);
  const pdf = usePdf(file);
  const [dpi, setDpi] = useState(150);
  const [format, setFormat] = useState<"image/jpeg" | "image/png">("image/jpeg");
  const [ranges, setRanges] = useState("");
  const [outs, setOuts] = useState<Out[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const urls = useRef(new Set<string>());

  useEffect(() => {
    const set = urls.current;
    return () => set.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const parsed = pdf.count ? parseRanges(ranges, pdf.count) : { pages: [] as number[] };
  const ext = format === "image/png" ? "png" : "jpg";
  const base = file?.name.replace(/\.pdf$/i, "") ?? "halaman";

  const run = async () => {
    if (!pdf.doc) return;
    if (parsed.error) return setMsg(parsed.error);
    setBusy(true);
    setMsg("");
    setOuts([]);
    try {
      for (const i of parsed.pages) {
        const c = await renderPage(pdf.doc, i, dpi / 72);
        const blob = await new Promise<Blob>((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error("Halaman terlalu besar untuk digambar. Turunkan DPI."))), format, 0.9));
        const url = URL.createObjectURL(blob);
        urls.current.add(url);
        const w = c.width;
        const h = c.height;
        c.width = c.height = 0; // free canvas memory early (big pages at 300 dpi)
        setOuts((x) => [...x, { page: i, blob, url, w, h }]);
      }
    } catch (e) {
      setMsg((e as Error).message);
    }
    setBusy(false);
  };

  const name = (o: Out) => `${base}-hal-${o.page + 1}.${ext}`;
  const pill = (active: boolean) => `rounded-md border px-3 py-1.5 text-sm ${active ? "border-ink bg-ink text-bg" : "border-line bg-bg hover:border-ink"}`;

  if (!file) return <FileDrop onFiles={(f) => setFile(f[0])} accept=".pdf,application/pdf" title="Pilih PDF" hint="Setiap halaman jadi satu gambar JPG atau PNG." />;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 text-sm">
          <p className="min-w-0 truncate">
            <b>{file.name}</b> <span className="text-muted">· {pdf.count ? `${pdf.count} halaman` : "membuka..."}</span>
          </p>
          <button className="btn-tool" onClick={() => (setFile(null), setOuts([]), setMsg(""))}>
            <X size={15} /> Ganti
          </button>
        </div>
        {pdf.error && <p className="text-sm text-maroon">{pdf.error}</p>}
        {outs.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {outs.map((o) => (
              <div key={o.page} className="space-y-2 rounded-xl border border-line bg-surface p-2 text-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={o.url} alt={`Halaman ${o.page + 1}`} className="aspect-[3/4] w-full rounded-md border border-line bg-bg object-contain" />
                <p className="text-muted">
                  Hal. {o.page + 1} · {o.w}x{o.h} · {fmtBytes(o.blob.size)}
                </p>
                <button className="btn-tool w-full py-1.5" onClick={() => downloadBlob(name(o), o.blob)}>
                  <Download size={14} /> Unduh
                </button>
              </div>
            ))}
          </div>
        )}
        {!outs.length && pdf.thumbs.length > 0 && (
          <div className="grid grid-cols-4 gap-2 opacity-80 sm:grid-cols-6">
            {pdf.thumbs.slice(0, 24).map((t, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={t} alt={`Halaman ${i + 1}`} className="rounded border border-line bg-bg" />
            ))}
          </div>
        )}
      </div>

      <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
        <div>
          <p className="mb-2 text-sm font-semibold">Resolusi</p>
          <div className="flex flex-wrap gap-2">
            {DPI.map((d) => (
              <button key={d} className={pill(dpi === d)} onClick={() => setDpi(d)}>
                {d} dpi
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">150 dpi cukup untuk dibaca di layar dan dikirim lewat chat. 300 dpi untuk dicetak.</p>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Format</p>
          <div className="flex gap-2">
            <button className={pill(format === "image/jpeg")} onClick={() => setFormat("image/jpeg")}>
              JPG
            </button>
            <button className={pill(format === "image/png")} onClick={() => setFormat("image/png")}>
              PNG
            </button>
          </div>
        </div>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Halaman</span>
          <input value={ranges} onChange={(e) => setRanges(e.target.value)} placeholder="Kosong = semua" className="w-full rounded-lg border border-line bg-bg px-3 py-2 font-mono focus:border-ink focus:outline-none" />
          {ranges.trim() && parsed.error && <span className="mt-1 block text-xs text-maroon">{parsed.error}</span>}
        </label>
        <button className="btn-tool-solid w-full" disabled={busy || !pdf.doc} onClick={run}>
          {busy ? <LoaderCircle size={16} className="animate-spin" /> : null}
          {busy ? `Halaman ${outs.length + 1} dari ${parsed.pages.length}...` : `Ubah ${parsed.pages.length || ""} halaman`}
        </button>
        {outs.length > 1 && !busy && (
          <button className="btn-tool w-full" onClick={() => outs.forEach((o, k) => setTimeout(() => downloadBlob(name(o), o.blob), k * 300))}>
            <Download size={15} /> Unduh semua ({outs.length})
          </button>
        )}
        {msg && <p className="text-sm text-maroon">{msg}</p>}
      </div>
    </div>
  );
}
