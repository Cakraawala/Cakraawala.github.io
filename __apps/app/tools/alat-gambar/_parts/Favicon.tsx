"use client";
import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import FileDrop from "@/components/FileDrop";
import CopyButton from "@/components/CopyButton";
import { buildIco, centerCrop } from "@/lib/image";
import { downloadBlob } from "@/lib/format";
import { canvasToBlob, loadImage, render } from "./canvas";

type Fit = "crop" | "pad";
interface Asset {
  name: string;
  label: string;
  blob: Blob;
  url: string;
}

const HTML = `<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">`;

/** Square canvas of `size` from the image: crop the middle, or fit it whole with empty edges. */
function square(img: HTMLImageElement, size: number, fit: Fit, fill?: string) {
  const W = img.naturalWidth;
  const H = img.naturalHeight;
  if (fit === "crop") return render(img, size, size, { crop: centerCrop(W, H, 1), fill });
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, size, size);
  }
  const s = size / Math.max(W, H);
  const inner = render(img, Math.max(1, Math.round(W * s)), Math.max(1, Math.round(H * s)));
  ctx.drawImage(inner, (size - inner.width) / 2, (size - inner.height) / 2);
  return c;
}

export default function Favicon() {
  const [file, setFile] = useState<File | null>(null);
  const [fit, setFit] = useState<Fit>("crop");
  const [assets, setAssets] = useState<Asset[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) return;
    let alive = true;
    const made: Asset[] = [];
    (async () => {
      try {
        const img = await loadImage(file);
        const png = async (size: number, fill?: string) => canvasToBlob(square(img, size, fit, fill), "image/png");
        const icoParts = await Promise.all([16, 32, 48].map(async (s) => ({ size: s, png: new Uint8Array(await (await png(s)).arrayBuffer()) })));
        const list: [string, string, Blob][] = [
          ["favicon.ico", "16, 32, 48 px (tab browser)", new Blob([buildIco(icoParts) as BlobPart], { type: "image/x-icon" })],
          ["icon-192.png", "192 x 192 (Android)", await png(192)],
          ["icon-512.png", "512 x 512 (PWA)", await png(512)],
          // iOS fills transparency with black, so this one gets a white base
          ["apple-touch-icon.png", "180 x 180 (iPhone)", await png(180, "white")],
        ];
        URL.revokeObjectURL(img.src);
        for (const [name, label, blob] of list) made.push({ name, label, blob, url: URL.createObjectURL(blob) });
        if (alive) {
          setError("");
          setAssets(made);
        }
      } catch (e) {
        if (alive) setError((e as Error).message);
      }
    })();
    return () => {
      alive = false;
      made.forEach((a) => URL.revokeObjectURL(a.url));
    };
  }, [file, fit]);

  const pill = (active: boolean) => `rounded-md border px-3 py-1.5 text-sm ${active ? "border-ink bg-ink text-bg" : "border-line bg-bg hover:border-ink"}`;

  return (
    <div className="space-y-5">
      <FileDrop compact={!!file} onFiles={(f) => setFile(f[0])} accept="image/*,.svg" title="Pilih logo" hint="Paling bagus gambar persegi minimal 512 px. SVG juga bisa." />
      {error && <p className="text-sm text-maroon">{error}</p>}
      {file && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">Kalau tidak persegi:</span>
          <button className={pill(fit === "crop")} onClick={() => setFit("crop")}>
            Potong tengah
          </button>
          <button className={pill(fit === "pad")} onClick={() => setFit("pad")}>
            Utuh, sisi kosong
          </button>
        </div>
      )}
      {assets.length > 0 && (
        <>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {assets.map((a) => (
              <li key={a.name} className="flex flex-col items-center gap-3 rounded-xl border border-line bg-surface p-4 text-center">
                <div className="flex h-24 items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.url} alt="" className={a.name === "favicon.ico" ? "h-8 w-8 [image-rendering:pixelated]" : "h-20 w-20 rounded-lg"} />
                </div>
                <div className="text-sm">
                  <p className="font-mono font-medium">{a.name}</p>
                  <p className="text-xs text-muted">{a.label}</p>
                </div>
                <button className="btn-tool w-full" onClick={() => downloadBlob(a.name, a.blob)}>
                  <Download size={15} /> Unduh
                </button>
              </li>
            ))}
          </ul>
          <div className="rounded-xl border border-line bg-surface p-4">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-semibold">Pasang di &lt;head&gt;</span>
              <CopyButton text={HTML} label="Salin" />
            </div>
            <pre className="overflow-x-auto rounded-lg bg-bg p-3 font-mono text-xs">{HTML}</pre>
            <p className="mt-2 text-xs text-muted">Taruh keempat file di folder paling atas situs (misalnya folder public).</p>
          </div>
        </>
      )}
    </div>
  );
}
