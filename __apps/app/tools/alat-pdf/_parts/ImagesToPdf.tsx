"use client";
import { useEffect, useRef, useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import FileDrop from "@/components/FileDrop";
import { downloadBlob, fmtBytes } from "@/lib/format";
import { fitWithin, readExif, sniffImage } from "@/lib/image";
import { PAPERS, layoutImage, type Orientation, type Paper } from "@/lib/pdf";
import { getPdfLib } from "./libs";
import OrderList from "./OrderList";

interface Img {
  id: number;
  file: File;
  url: string;
}
let nextId = 1;

const MARGINS = [0, 10, 20];

/** Bytes ready for pdf-lib: original JPG/PNG when possible, otherwise re-encoded through canvas. */
async function prepare(file: File, shrink: boolean): Promise<{ bytes: Uint8Array; kind: "jpg" | "png"; w: number; h: number }> {
  const raw = new Uint8Array(await file.arrayBuffer());
  const mime = sniffImage(raw);
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => bad(new Error(`${file.name} tidak bisa dibaca sebagai gambar.`));
      i.src = url;
    });
    const W = img.naturalWidth;
    const H = img.naturalHeight;
    const rotated = mime === "image/jpeg" && (readExif(raw)?.orientation ?? 1) !== 1;
    const big = shrink && Math.max(W, H) > 2000;
    if (!rotated && !big && (mime === "image/jpeg" || mime === "image/png")) return { bytes: raw, kind: mime === "image/jpeg" ? "jpg" : "png", w: W, h: H };
    // canvas path: applies EXIF rotation, shrinks, converts WebP/GIF/BMP
    const { w, h } = big ? fitWithin(W, H, 2000, 2000) : { w: W, h: H };
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob>((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error("Gagal memproses gambar."))), "image/jpeg", 0.88));
    return { bytes: new Uint8Array(await blob.arrayBuffer()), kind: "jpg", w, h };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function ImagesToPdf() {
  const [items, setItems] = useState<Img[]>([]);
  const [paper, setPaper] = useState<Paper>("a4");
  const [orient, setOrient] = useState<Orientation>("auto");
  const [margin, setMargin] = useState(10);
  const [shrink, setShrink] = useState(true);
  const [name, setName] = useState("dokumen");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const urls = useRef(new Set<string>());

  useEffect(() => {
    const set = urls.current;
    return () => set.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const add = (files: File[]) => {
    const imgs = files.filter((f) => f.type.startsWith("image/"));
    setItems((x) => [
      ...x,
      ...imgs.map((file) => {
        const url = URL.createObjectURL(file);
        urls.current.add(url);
        return { id: nextId++, file, url };
      }),
    ]);
  };

  const make = async () => {
    setBusy(true);
    setMsg("");
    try {
      const { PDFDocument } = await getPdfLib();
      const pdf = await PDFDocument.create();
      for (const it of items) {
        const p = await prepare(it.file, shrink);
        const img = p.kind === "jpg" ? await pdf.embedJpg(p.bytes) : await pdf.embedPng(p.bytes);
        const l = layoutImage(p.w, p.h, paper, orient, margin);
        const page = pdf.addPage([l.pageW, l.pageH]);
        // pdf-lib's origin is bottom-left
        page.drawImage(img, { x: l.x, y: l.pageH - l.y - l.h, width: l.w, height: l.h });
      }
      pdf.setTitle(name);
      pdf.setProducer("cakraawala.github.io");
      const bytes = await pdf.save();
      downloadBlob(`${name.trim() || "dokumen"}.pdf`, bytes, "application/pdf");
      setMsg(`PDF ${items.length} halaman, ${fmtBytes(bytes.length)}.`);
    } catch (e) {
      setMsg((e as Error).message);
    }
    setBusy(false);
  };

  const pill = (active: boolean) => `rounded-md border px-3 py-1.5 text-sm ${active ? "border-ink bg-ink text-bg" : "border-line bg-bg hover:border-ink"}`;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
      <div className="space-y-3">
        <FileDrop onFiles={add} accept="image/*" multiple compact={items.length > 0} title="Pilih foto atau scan" hint="KTP, ijazah, tugas, nota. Urutan bisa diatur setelah dipilih." />
        <OrderList
          items={items}
          onChange={setItems}
          // eslint-disable-next-line @next/next/no-img-element
          thumb={(it) => <img src={it.url} alt="" className="h-full w-full object-cover" />}
          render={(it) => (
            <>
              <p className="truncate font-medium">{it.file.name}</p>
              <p className="text-muted">{fmtBytes(it.file.size)}</p>
            </>
          )}
        />
      </div>

      <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
        <div>
          <p className="mb-2 text-sm font-semibold">Ukuran kertas</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(PAPERS) as Paper[]).map((k) => (
              <button key={k} className={pill(paper === k)} onClick={() => setPaper(k)}>
                {PAPERS[k].label}
              </button>
            ))}
          </div>
        </div>
        {paper !== "fit" && (
          <div>
            <p className="mb-2 text-sm font-semibold">Arah</p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["auto", "Otomatis"],
                  ["portrait", "Tegak"],
                  ["landscape", "Mendatar"],
                ] as const
              ).map(([k, l]) => (
                <button key={k} className={pill(orient === k)} onClick={() => setOrient(k)}>
                  {l}
                </button>
              ))}
            </div>
          </div>
        )}
        <div>
          <p className="mb-2 text-sm font-semibold">Margin</p>
          <div className="flex gap-2">
            {MARGINS.map((m) => (
              <button key={m} className={pill(margin === m)} onClick={() => setMargin(m)}>
                {m ? `${m} mm` : "Tanpa"}
              </button>
            ))}
          </div>
        </div>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={shrink} onChange={(e) => setShrink(e.target.checked)} className="mt-0.5 accent-ink" />
          <span>
            Perkecil foto besar (maks 2000 px)
            <span className="block text-xs text-muted">PDF jadi jauh lebih ringan dan masih jelas saat dicetak A4.</span>
          </span>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Nama file</span>
          <input value={name} onChange={(e) => setName(e.target.value.replace(/[\\/:*?"<>|]/g, ""))} className="w-full rounded-lg border border-line bg-bg px-3 py-2 focus:border-ink focus:outline-none" />
        </label>
        <button className="btn-tool-solid w-full" disabled={!items.length || busy} onClick={make}>
          {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Download size={16} />}
          {busy ? "Membuat PDF..." : "Buat PDF"}
        </button>
        {msg && <p className="text-sm text-muted">{msg}</p>}
      </div>
    </div>
  );
}
