"use client";
import { useEffect, useRef, useState } from "react";
import { Download, FlipHorizontal2, RotateCcw, RotateCw, X } from "lucide-react";
import FileDrop from "@/components/FileDrop";
import { EXT, centerCrop, dragCorner, moveRect, renameExt, type Corner, type ImgFormat, type Rect } from "@/lib/image";
import { downloadBlob, fmtBytes } from "@/lib/format";
import { FORMATS, encode, loadImage, render } from "./canvas";

const RATIOS: { label: string; r: number }[] = [
  { label: "Bebas", r: 0 },
  { label: "1:1", r: 1 },
  { label: "4:5", r: 4 / 5 },
  { label: "3:2", r: 3 / 2 },
  { label: "16:9", r: 16 / 9 },
  { label: "9:16", r: 9 / 16 },
  { label: "Pas foto 3x4", r: 3 / 4 },
  { label: "Pas foto 2x3 / 4x6", r: 2 / 3 },
];

type Drag = { kind: "move"; sx: number; sy: number; start: Rect } | { kind: Corner };

export default function Crop() {
  const [file, setFile] = useState<File | null>(null);
  const [src, setSrc] = useState<HTMLCanvasElement | null>(null); // working copy (rotations applied)
  const [preview, setPreview] = useState("");
  const [ratio, setRatio] = useState(0);
  const [rect, setRect] = useState<Rect>({ x: 0, y: 0, w: 0, h: 0 });
  const [format, setFormat] = useState<ImgFormat>("image/jpeg");
  const [outW, setOutW] = useState("");
  const [error, setError] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const applyCanvas = (c: HTMLCanvasElement, keepRatio = ratio) => {
    setSrc(c);
    setRect(centerCrop(c.width, c.height, keepRatio));
    c.toBlob((b) => b && setPreview(URL.createObjectURL(b)));
  };

  const open = async (f: File) => {
    setError("");
    try {
      const img = await loadImage(f);
      const c = render(img, img.naturalWidth, img.naturalHeight);
      URL.revokeObjectURL(img.src);
      setFile(f);
      setOutW("");
      if (f.type === "image/png" || f.type === "image/webp") setFormat(f.type);
      applyCanvas(c);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const transform = (kind: "left" | "right" | "flip") => {
    if (!src) return;
    const c = document.createElement("canvas");
    const turn = kind !== "flip";
    c.width = turn ? src.height : src.width;
    c.height = turn ? src.width : src.height;
    const ctx = c.getContext("2d")!;
    ctx.translate(c.width / 2, c.height / 2);
    if (kind === "flip") ctx.scale(-1, 1);
    else ctx.rotate(((kind === "right" ? 90 : -90) * Math.PI) / 180);
    ctx.drawImage(src, -src.width / 2, -src.height / 2);
    applyCanvas(c);
  };

  const pickRatio = (r: number) => {
    setRatio(r);
    if (src) setRect(centerCrop(src.width, src.height, r));
  };

  /** pointer position in image pixels */
  const toImg = (e: React.PointerEvent) => {
    const b = box.current!.getBoundingClientRect();
    const s = src!.width / b.width;
    return { x: (e.clientX - b.left) * s, y: (e.clientY - b.top) * s };
  };

  const onDown = (e: React.PointerEvent, kind: "move" | Corner) => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const p = toImg(e);
    drag.current = kind === "move" ? { kind, sx: p.x, sy: p.y, start: rect } : { kind };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !src) return;
    const p = toImg(e);
    if (d.kind === "move") setRect(moveRect(d.start, p.x - d.sx, p.y - d.sy, src.width, src.height));
    else setRect((r) => dragCorner(r, d.kind as Corner, p.x, p.y, ratio, src.width, src.height, Math.max(8, src.width / 40)));
  };
  const onUp = () => (drag.current = null);

  const target = Number(outW) > 0 ? Number(outW) : rect.w;
  const outH = Math.max(1, Math.round((target * rect.h) / Math.max(1, rect.w)));

  const save = async () => {
    if (!src || !file) return;
    const c = render(src, target, outH, { crop: rect, fill: format === "image/jpeg" ? "white" : undefined });
    const blob = await encode(c, format, 0.92);
    downloadBlob(renameExt(file.name, EXT[format], "-crop"), blob);
  };

  const pct = (n: number, of: number) => `${(n / of) * 100}%`;
  const pill = (active: boolean) => `rounded-md border px-3 py-1.5 text-sm ${active ? "border-ink bg-ink text-bg" : "border-line bg-bg hover:border-ink"}`;

  if (!src)
    return (
      <div className="space-y-3">
        <FileDrop onFiles={(f) => open(f[0])} accept="image/*" title="Pilih gambar yang mau dipotong" hint="Geser kotak untuk memindah, tarik sudutnya untuk mengubah ukuran." />
        {error && <p className="text-sm text-maroon">{error}</p>}
      </div>
    );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
      <div className="space-y-3">
        <div
          ref={box}
          className="relative mx-auto w-full touch-none select-none overflow-hidden rounded-lg border border-line bg-bg"
          style={{ aspectRatio: `${src.width} / ${src.height}`, maxHeight: "70vh", maxWidth: `calc(70vh * ${src.width / src.height})` }}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Gambar yang dipotong" className="absolute inset-0 h-full w-full" draggable={false} />
          )}
          <div
            className="absolute cursor-move border-2 border-bg outline outline-1 outline-ink shadow-[0_0_0_9999px_rgb(var(--ink)/0.55)]"
            style={{ left: pct(rect.x, src.width), top: pct(rect.y, src.height), width: pct(rect.w, src.width), height: pct(rect.h, src.height) }}
            onPointerDown={(e) => onDown(e, "move")}
          >
            {(["nw", "ne", "sw", "se"] as Corner[]).map((c) => (
              <span
                key={c}
                onPointerDown={(e) => onDown(e, c)}
                className={`absolute h-5 w-5 border-2 border-ink bg-bg ${c.includes("n") ? "-top-2.5" : "-bottom-2.5"} ${c.includes("w") ? "-left-2.5" : "-right-2.5"} ${
                  c === "nw" || c === "se" ? "cursor-nwse-resize" : "cursor-nesw-resize"
                }`}
              />
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-tool" onClick={() => transform("left")}>
            <RotateCcw size={15} /> Putar kiri
          </button>
          <button className="btn-tool" onClick={() => transform("right")}>
            <RotateCw size={15} /> Putar kanan
          </button>
          <button className="btn-tool" onClick={() => transform("flip")}>
            <FlipHorizontal2 size={15} /> Cermin
          </button>
          <button
            className="btn-tool ml-auto"
            onClick={() => {
              setSrc(null);
              setFile(null);
            }}
          >
            <X size={15} /> Ganti gambar
          </button>
        </div>
      </div>

      <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
        <div>
          <p className="mb-2 text-sm font-semibold">Rasio</p>
          <div className="flex flex-wrap gap-2">
            {RATIOS.map((r) => (
              <button key={r.label} className={pill(ratio === r.r)} onClick={() => pickRatio(r.r)}>
                {r.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Format</p>
          <div className="flex flex-wrap gap-2">
            {FORMATS.map((f) => (
              <button key={f.key} className={pill(format === f.key)} onClick={() => setFormat(f.key)}>
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Lebar hasil (px)</span>
          <input inputMode="numeric" placeholder={String(rect.w)} value={outW} onChange={(e) => setOutW(e.target.value.replace(/\D/g, ""))} className="w-full rounded-lg border border-line bg-bg px-3 py-2 focus:border-ink focus:outline-none" />
          <span className="mt-1 block text-xs text-muted">
            Hasil: {target} x {outH} px. Kosongkan untuk ukuran asli potongan.
          </span>
        </label>
        <button className="btn-tool-solid w-full" onClick={save}>
          <Download size={16} /> Unduh potongan
        </button>
        {file && <p className="text-xs text-muted">Asli: {file.name}, {fmtBytes(file.size)}, {src.width} x {src.height} px</p>}
      </div>
    </div>
  );
}
