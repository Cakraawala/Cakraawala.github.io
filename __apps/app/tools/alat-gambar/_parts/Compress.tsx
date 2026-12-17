"use client";
import { useEffect, useRef, useState } from "react";
import { Download, LoaderCircle, X } from "lucide-react";
import FileDrop from "@/components/FileDrop";
import { EXT, fitWithin, renameExt, searchQuality, type ImgFormat } from "@/lib/image";
import { downloadBlob, fmtBytes } from "@/lib/format";
import { FORMATS, encode, loadImage, render } from "./canvas";

type Out = "same" | ImgFormat;
const WIDTHS = [0, 2560, 1920, 1280, 800];

interface Item {
  id: number;
  file: File;
  status: "wait" | "busy" | "done" | "error";
  result?: { blob: Blob; url: string; name: string; w: number; h: number; quality?: number; tooBig?: boolean };
  error?: string;
}

let nextId = 1;

export default function Compress() {
  const [items, setItems] = useState<Item[]>([]);
  const [format, setFormat] = useState<Out>("image/webp");
  const [quality, setQuality] = useState(80);
  const [maxW, setMaxW] = useState(1920);
  const [target, setTarget] = useState("");
  const [running, setRunning] = useState(false);

  // preview URLs, freed on unmount
  const urls = useRef(new Set<string>());
  useEffect(() => {
    const set = urls.current;
    return () => set.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const add = (files: File[]) => {
    const imgs = files.filter((f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(f.name));
    setItems((x) => [...x, ...imgs.map((file) => ({ id: nextId++, file, status: "wait" as const }))]);
  };

  const track = (u: string) => (urls.current.add(u), u);
  const targetBytes = Number(target) > 0 ? Number(target) * 1024 : 0;

  const processOne = async (it: Item): Promise<Item> => {
    try {
      const img = await loadImage(it.file);
      const type: ImgFormat =
        format !== "same" ? format : (["image/jpeg", "image/png", "image/webp"] as string[]).includes(it.file.type) ? (it.file.type as ImgFormat) : "image/jpeg";
      const { w, h } = fitWithin(img.naturalWidth, img.naturalHeight, maxW || undefined);
      const canvas = render(img, w, h, { fill: type === "image/jpeg" ? "white" : undefined });
      URL.revokeObjectURL(img.src);
      let q = quality / 100;
      let tooBig = false;
      if (targetBytes && type !== "image/png") {
        const found = await searchQuality(async (x) => (await encode(canvas, type, x)).size, targetBytes);
        if (found === null) {
          q = 0.05;
          tooBig = true;
        } else q = found;
      }
      const blob = await encode(canvas, type, q);
      return {
        ...it,
        status: "done",
        result: {
          blob,
          url: track(URL.createObjectURL(blob)),
          name: renameExt(it.file.name, EXT[type], "-cakra"),
          w,
          h,
          quality: type === "image/png" ? undefined : Math.round(q * 100),
          tooBig: tooBig || (targetBytes > 0 && blob.size > targetBytes),
        },
      };
    } catch (e) {
      return { ...it, status: "error", error: (e as Error).message };
    }
  };

  const run = async () => {
    setRunning(true);
    for (const it of items) {
      setItems((x) => x.map((y) => (y.id === it.id ? { ...y, status: "busy" } : y)));
      const done = await processOne(it);
      setItems((x) => x.map((y) => (y.id === it.id ? done : y)));
    }
    setRunning(false);
  };

  const remove = (id: number) => setItems((x) => x.filter((y) => y.id !== id));
  const done = items.filter((i) => i.result);
  const before = done.reduce((s, i) => s + i.file.size, 0);
  const after = done.reduce((s, i) => s + i.result!.blob.size, 0);

  const pill = (active: boolean) => `rounded-md border px-3 py-1.5 text-sm ${active ? "border-ink bg-ink text-bg" : "border-line bg-bg hover:border-ink"}`;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
      <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
        <div>
          <p className="mb-2 text-sm font-semibold">Format hasil</p>
          <div className="flex flex-wrap gap-2">
            <button className={pill(format === "same")} onClick={() => setFormat("same")}>
              Sama
            </button>
            {FORMATS.map((f) => (
              <button key={f.key} className={pill(format === f.key)} onClick={() => setFormat(f.key)}>
                {f.label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">WebP biasanya paling kecil. PNG tidak bisa dikompres dengan kualitas, cocok untuk logo dan screenshot.</p>
        </div>

        <label className="block">
          <span className="mb-1 flex justify-between text-sm font-semibold">
            Kualitas <span className="font-normal tabular-nums text-muted">{quality}%</span>
          </span>
          <input type="range" min={10} max={95} value={quality} onChange={(e) => setQuality(Number(e.target.value))} disabled={!!targetBytes || format === "image/png"} className="w-full accent-ink disabled:opacity-40" />
        </label>

        <div>
          <p className="mb-2 text-sm font-semibold">Lebar maksimal</p>
          <div className="flex flex-wrap gap-2">
            {WIDTHS.map((w) => (
              <button key={w} className={pill(maxW === w)} onClick={() => setMaxW(w)}>
                {w ? `${w} px` : "Asli"}
              </button>
            ))}
          </div>
        </div>

        <label className="block">
          <span className="mb-1 block text-sm font-semibold">Target ukuran (opsional)</span>
          <div className="flex items-center gap-2">
            <input inputMode="numeric" placeholder="mis. 200" value={target} onChange={(e) => setTarget(e.target.value.replace(/\D/g, ""))} className="w-full rounded-lg border border-line bg-bg px-3 py-2 focus:border-ink focus:outline-none" />
            <span className="text-sm text-muted">KB</span>
          </div>
          <span className="mt-1 block text-xs text-muted">Kualitas dicari otomatis supaya file di bawah angka ini. Berguna untuk upload berkas yang dibatasi, misalnya maks 200 KB.</span>
        </label>

        <button onClick={run} disabled={!items.length || running} className="btn-tool-solid w-full">
          {running ? <LoaderCircle size={16} className="animate-spin" /> : null}
          {running ? "Memproses..." : `Proses ${items.length || ""} gambar`}
        </button>
      </div>

      <div className="space-y-4">
        <FileDrop onFiles={add} accept="image/*" multiple title="Pilih gambar atau seret ke sini" hint="JPG, PNG, WebP, GIF. Bisa banyak sekaligus." compact={items.length > 0} />

        {done.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-ink bg-surface p-4">
            <p className="text-sm">
              {fmtBytes(before)} jadi <b>{fmtBytes(after)}</b>{" "}
              <span className={after <= before ? "text-term" : "text-maroon"}>({after <= before ? "-" : "+"}{Math.abs(Math.round((1 - after / before) * 100))}%)</span>
            </p>
            {done.length > 1 && (
              <button className="btn-tool" onClick={() => done.forEach((i, k) => setTimeout(() => downloadBlob(i.result!.name, i.result!.blob), k * 300))}>
                <Download size={15} /> Unduh semua
              </button>
            )}
          </div>
        )}

        <ul className="space-y-2">
          {items.map((it) => (
            <li key={it.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
              <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-md border border-line bg-bg">
                {it.result && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.result.url} alt="" className="h-full w-full object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <p className="truncate font-medium">{it.result?.name ?? it.file.name}</p>
                {it.status === "done" && it.result && (
                  <p className="text-muted">
                    {fmtBytes(it.file.size)} → <b className="text-ink">{fmtBytes(it.result.blob.size)}</b> · {it.result.w}x{it.result.h}
                    {it.result.quality !== undefined && ` · kualitas ${it.result.quality}%`}
                  </p>
                )}
                {it.result?.tooBig && <p className="text-xs text-maroon">Belum bisa di bawah target. Coba kecilkan lebar maksimal.</p>}
                {it.result && !it.result.tooBig && it.result.blob.size > it.file.size && <p className="text-xs text-maroon">Hasilnya lebih besar dari aslinya. Pakai file asli saja, atau pilih WebP.</p>}
                {it.status === "wait" && <p className="text-muted">{fmtBytes(it.file.size)} · menunggu</p>}
                {it.status === "busy" && <p className="text-muted">Memproses...</p>}
                {it.status === "error" && <p className="text-xs text-maroon">{it.error}</p>}
              </div>
              {it.result && (
                <button className="btn-tool px-3" onClick={() => downloadBlob(it.result!.name, it.result!.blob)} aria-label={`Unduh ${it.result.name}`}>
                  <Download size={15} />
                </button>
              )}
              <button onClick={() => remove(it.id)} disabled={running} className="p-1 text-muted hover:text-maroon disabled:opacity-40" aria-label="Hapus dari daftar">
                <X size={16} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
