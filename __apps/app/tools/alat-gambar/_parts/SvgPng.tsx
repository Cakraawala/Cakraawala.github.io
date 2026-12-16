"use client";
import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import FileDrop from "@/components/FileDrop";
import { renameExt, svgSize, withSvgSize } from "@/lib/image";
import { downloadBlob } from "@/lib/format";
import { canvasToBlob, loadImage } from "./canvas";

const SCALES = [1, 2, 4, 8];

export default function SvgPng() {
  const [code, setCode] = useState("");
  const [name, setName] = useState("gambar.svg");
  const [scale, setScale] = useState(2);
  const [bg, setBg] = useState<"none" | "white">("none");
  const [error, setError] = useState("");

  const size = useMemo(() => svgSize(code), [code]);
  const previewUrl = useMemo(() => (size ? URL.createObjectURL(new Blob([withSvgSize(code, size.w, size.h)], { type: "image/svg+xml" })) : ""), [code, size]);
  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const out = size ? { w: Math.round(size.w * scale), h: Math.round(size.h * scale) } : null;
  const tooBig = out ? out.w * out.h > 16_000_000 : false;

  const save = async () => {
    if (!size || !out) return;
    setError("");
    try {
      const url = URL.createObjectURL(new Blob([withSvgSize(code, out.w, out.h)], { type: "image/svg+xml" }));
      const img = await loadImage(url);
      URL.revokeObjectURL(url);
      const c = document.createElement("canvas");
      c.width = out.w;
      c.height = out.h;
      const ctx = c.getContext("2d")!;
      if (bg === "white") {
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, out.w, out.h);
      }
      ctx.drawImage(img, 0, 0, out.w, out.h);
      downloadBlob(renameExt(name, "png", scale > 1 ? `@${scale}x` : ""), await canvasToBlob(c, "image/png"));
    } catch {
      setError("SVG ini gagal digambar. Biasanya karena memakai font atau gambar dari luar file.");
    }
  };

  const pill = (active: boolean) => `rounded-md border px-3 py-1.5 text-sm ${active ? "border-ink bg-ink text-bg" : "border-line bg-bg hover:border-ink"}`;

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <div className="space-y-3">
        <FileDrop
          compact
          accept=".svg,image/svg+xml"
          title="Pilih file SVG"
          hint="Atau tempel kodenya di bawah."
          onFiles={async (f) => {
            setName(f[0].name);
            setCode(await f[0].text());
          }}
        />
        <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={10} placeholder='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">...</svg>' className="w-full rounded-xl border border-line bg-surface px-3 py-2 font-mono text-xs focus:border-ink focus:outline-none" />
        {code && !size && <p className="text-sm text-maroon">Ukuran SVG tidak terbaca. Pastikan tag &lt;svg&gt; punya width/height atau viewBox.</p>}
      </div>

      <div className="space-y-4 rounded-xl border border-line bg-surface p-5">
        <div className="flex min-h-40 items-center justify-center rounded-lg border border-line bg-[repeating-conic-gradient(rgb(var(--line))_0%_25%,transparent_0%_50%)] bg-[length:16px_16px] p-4">
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewUrl} alt="Pratinjau SVG" className="max-h-56 max-w-full" />
          ) : (
            <p className="text-sm text-muted">Pratinjau muncul di sini</p>
          )}
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Skala</p>
          <div className="flex flex-wrap gap-2">
            {SCALES.map((s) => (
              <button key={s} className={pill(scale === s)} onClick={() => setScale(s)}>
                {s}x
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Latar</p>
          <div className="flex gap-2">
            <button className={pill(bg === "none")} onClick={() => setBg("none")}>
              Transparan
            </button>
            <button className={pill(bg === "white")} onClick={() => setBg("white")}>
              Putih
            </button>
          </div>
        </div>
        {out && (
          <p className="text-sm text-muted">
            Hasil: {out.w} x {out.h} px{tooBig && <span className="text-maroon">. Terlalu besar untuk sebagian browser, turunkan skalanya.</span>}
          </p>
        )}
        <button className="btn-tool-solid w-full" disabled={!size || tooBig} onClick={save}>
          <Download size={16} /> Unduh PNG
        </button>
        {error && <p className="text-sm text-maroon">{error}</p>}
      </div>
    </div>
  );
}
