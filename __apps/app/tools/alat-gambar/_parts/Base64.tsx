"use client";
import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import FileDrop from "@/components/FileDrop";
import CopyButton from "@/components/CopyButton";
import { bytesToBase64, parseBase64Image, sniffImage } from "@/lib/image";
import { downloadBlob, fmtBytes } from "@/lib/format";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif", "image/webp": "webp", "image/svg+xml": "svg", "image/bmp": "bmp", "image/x-icon": "ico" };

export default function Base64() {
  const [enc, setEnc] = useState<{ name: string; size: number; mime: string; b64: string } | null>(null);
  const [text, setText] = useState("");

  const toB64 = async (f: File) => {
    const bytes = new Uint8Array(await f.arrayBuffer());
    setEnc({ name: f.name, size: f.size, mime: sniffImage(bytes) ?? f.type ?? "image/png", b64: bytesToBase64(bytes) });
  };

  const dataUrl = enc ? `data:${enc.mime};base64,${enc.b64}` : "";
  const decoded = useMemo(() => parseBase64Image(text), [text]);
  const decodedUrl = useMemo(() => ("bytes" in decoded ? URL.createObjectURL(new Blob([decoded.bytes as BlobPart], { type: decoded.mime })) : ""), [decoded]);
  useEffect(() => () => {
    if (decodedUrl) URL.revokeObjectURL(decodedUrl);
  }, [decodedUrl]);

  const snippets: [string, string][] = enc
    ? [
        ["Data URL", dataUrl],
        ["Base64 saja", enc.b64],
        ["HTML", `<img src="${dataUrl}" alt="" />`],
        ["CSS", `background-image: url("${dataUrl}");`],
      ]
    : [];

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <section className="space-y-3">
        <h2 className="font-semibold">Gambar ke Base64</h2>
        <FileDrop onFiles={(f) => toB64(f[0])} accept="image/*,.svg,.ico" compact title="Pilih gambar" hint="Cocok untuk ikon kecil yang mau ditempel langsung di HTML, CSS, atau email." />
        {enc && (
          <div className="space-y-3 rounded-xl border border-line bg-surface p-4">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={dataUrl} alt="" className="h-14 w-14 rounded-md border border-line bg-bg object-contain" />
              <p className="text-sm">
                <span className="font-medium">{enc.name}</span>
                <br />
                <span className="text-muted">
                  {fmtBytes(enc.size)} jadi {fmtBytes(dataUrl.length)} teks (+{Math.round((dataUrl.length / enc.size - 1) * 100)}%)
                </span>
              </p>
            </div>
            {enc.size > 100 * 1024 && <p className="text-xs text-maroon">Gambar di atas 100 KB sebaiknya tetap jadi file biasa. Base64 membuat ukurannya sekitar sepertiga lebih besar dan tidak bisa di-cache terpisah.</p>}
            {snippets.map(([label, value]) => (
              <div key={label}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="text-muted">{label}</span>
                  <CopyButton text={value} label="Salin" />
                </div>
                <textarea readOnly value={value.length > 3000 ? `${value.slice(0, 3000)}...` : value} rows={2} className="w-full resize-none rounded-lg border border-line bg-bg px-3 py-2 font-mono text-xs text-muted" />
              </div>
            ))}
            <p className="text-xs text-muted">Teks yang panjang dipotong di tampilan saja. Tombol Salin menyalin semuanya.</p>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Base64 ke gambar</h2>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={7}
          placeholder="Tempel data:image/png;base64,... atau base64-nya saja"
          className="w-full rounded-xl border border-line bg-surface px-3 py-2 font-mono text-xs focus:border-ink focus:outline-none"
        />
        {"error" in decoded && decoded.error && <p className="text-sm text-maroon">{decoded.error}</p>}
        {"bytes" in decoded && (
          <div className="space-y-3 rounded-xl border border-line bg-surface p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={decodedUrl} alt="Hasil decode" className="mx-auto max-h-64 rounded-md border border-line bg-bg object-contain" />
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">
                {decoded.mime.replace("image/", "").toUpperCase()} · {fmtBytes(decoded.bytes.length)}
              </span>
              <button className="btn-tool" onClick={() => downloadBlob(`gambar.${EXT[decoded.mime] ?? "bin"}`, decoded.bytes, decoded.mime)}>
                <Download size={15} /> Unduh
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
