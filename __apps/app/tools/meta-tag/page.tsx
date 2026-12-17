"use client";

import { useEffect, useState } from "react";
import { Check, ClipboardPaste, ImageOff, PenLine, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ToolTabs from "@/components/ToolTabs";
import CopyButton from "@/components/CopyButton";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { buildTags, checkMeta, EMPTY_META, hostOf, parseMetaHtml, type MetaFields } from "@/lib/meta";

const SAMPLE: MetaFields = {
  title: "Kopi Kita - Kopi lokal sangrai sendiri",
  description: "Biji kopi dari petani Gayo, Toraja, dan Flores. Disangrai tiap minggu, kirim ke seluruh Indonesia.",
  url: "https://kopikita.id/",
  image: "",
  siteName: "Kopi Kita",
  twitter: "",
  type: "website",
};
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "..." : s);

function Img({ src, className, onSize }: { src: string; className: string; onSize?: (s: { w: number; h: number } | null) => void }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  if (!src || bad)
    return (
      <div className={`flex items-center justify-center bg-line/40 text-muted ${className}`}>
        <ImageOff size={22} />
      </div>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className={`object-cover ${className}`}
      onLoad={(e) => onSize?.({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
      onError={() => {
        setBad(true);
        onSize?.(null);
      }}
    />
  );
}

function Field({ label, value, onChange, max, area, placeholder }: { label: string; value: string; onChange: (v: string) => void; max?: number; area?: boolean; placeholder?: string }) {
  const cls = "mt-1 w-full rounded-md border border-line bg-bg px-3 py-2 focus:border-ink focus:outline-none";
  return (
    <label className="block text-sm">
      <span className="flex justify-between">
        <span className="font-medium">{label}</span>
        {max && <span className={value.length > max ? "text-maroon" : "text-muted"}>{value.length}/{max}</span>}
      </span>
      {area ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} placeholder={placeholder} className={cls} />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cls} />
      )}
    </label>
  );
}

export default function MetaTagPage() {
  const [f, setF] = useLocalStorage<MetaFields>("meta-tag", SAMPLE);
  const [mode, setMode] = useState<"isi" | "tempel">("isi");
  const [html, setHtml] = useState("");
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [localImg, setLocalImg] = useState<string | null>(null);
  const v = { ...EMPTY_META, ...f };
  const set = (p: Partial<MetaFields>) => setF({ ...v, ...p });
  const img = localImg ?? v.image;
  const host = hostOf(v.url || "contoh.id");
  const checks = checkMeta(v, v.image && !localImg ? size : null);
  const tags = buildTags(v);

  useEffect(() => () => void (localImg && URL.revokeObjectURL(localImg)), [localImg]);

  return (
    <ToolLayout title="Meta Tag & Open Graph Previewer">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
        <div className="min-w-0 space-y-4">
          <ToolTabs
            tabs={[
              { key: "isi", label: "Isi manual", icon: PenLine },
              { key: "tempel", label: "Tempel HTML", icon: ClipboardPaste },
            ]}
            value={mode}
            onChange={setMode}
            label="Cara isi"
          />
          {mode === "tempel" ? (
            <div className="space-y-3 rounded-xl border border-line bg-surface p-5">
              <p className="text-sm text-muted">
                Buka halamanmu, tekan Ctrl+U (lihat sumber halaman), salin semua, lalu tempel di sini. Tag meta, judul, dan canonical akan diambil.
              </p>
              <textarea value={html} onChange={(e) => setHtml(e.target.value)} rows={8} spellCheck={false} placeholder="<head> ... </head>" className="w-full rounded-md border border-line bg-bg p-3 font-mono text-xs focus:border-ink focus:outline-none" />
              <button
                onClick={() => {
                  setF(parseMetaHtml(html));
                  setLocalImg(null);
                  setMode("isi");
                }}
                disabled={!html.trim()}
                className="btn-tool-solid w-full disabled:opacity-50"
              >
                Ambil tag dari HTML
              </button>
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-line bg-surface p-5">
              <Field label="Judul" value={v.title} onChange={(x) => set({ title: x })} max={60} />
              <Field label="Deskripsi" value={v.description} onChange={(x) => set({ description: x })} max={160} area />
              <Field label="URL halaman" value={v.url} onChange={(x) => set({ url: x })} placeholder="https://contoh.id/halaman" />
              <Field label="URL gambar (og:image)" value={v.image} onChange={(x) => set({ image: x })} placeholder="https://contoh.id/og.png, ukuran 1200x630" />
              <label className="block text-sm text-muted">
                Atau coba dulu pakai gambar dari perangkat (hanya untuk pratinjau, tidak diunggah):
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setLocalImg(URL.createObjectURL(file));
                  }}
                  className="mt-1 block w-full text-sm"
                />
              </label>
              {localImg && (
                <button onClick={() => setLocalImg(null)} className="btn-tool">
                  Pakai URL gambar lagi
                </button>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Nama situs" value={v.siteName} onChange={(x) => set({ siteName: x })} />
                <Field label="Akun X" value={v.twitter} onChange={(x) => set({ twitter: x })} placeholder="@akun" />
              </div>
            </div>
          )}

          <div className="space-y-1.5 rounded-xl border border-line bg-surface p-4 text-sm">
            <p className="mb-1 font-medium">Pemeriksaan</p>
            {checks.map((c) => (
              <p key={c.text} className="flex gap-2">
                {c.ok ? <Check size={16} className="mt-0.5 shrink-0 text-term" /> : <X size={16} className="mt-0.5 shrink-0 text-maroon" />}
                <span className={c.ok ? "" : "text-maroon"}>{c.text}</span>
              </p>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-medium">Tag untuk &lt;head&gt;</p>
              <CopyButton text={tags} label="Salin tag" />
            </div>
            <pre className="max-h-80 overflow-auto rounded-xl border border-line bg-surface p-4 font-mono text-xs leading-relaxed">{tags}</pre>
          </div>
        </div>

        <div className="min-w-0 space-y-6">
          <p className="text-sm text-muted">Perkiraan tampilan. Tiap aplikasi bisa sedikit berbeda dan menyimpan cache pratinjau lama.</p>

          <section className="space-y-2">
            <p className="text-sm font-medium">Hasil pencarian Google</p>
            <div className="rounded-xl border border-line bg-surface p-4">
              <p className="text-xs text-muted">{v.siteName || host}</p>
              <p className="truncate text-xs text-muted">{v.url || "https://contoh.id"}</p>
              <p className="mt-1 text-lg leading-snug text-sky-700 hover:underline">{clip(v.title || "Judul halaman", 60)}</p>
              <p className="text-sm text-muted">{clip(v.description || "Deskripsi halaman akan muncul di sini.", 158)}</p>
            </div>
          </section>

          <section className="space-y-2">
            <p className="text-sm font-medium">WhatsApp</p>
            <div className="max-w-sm rounded-xl bg-term/10 p-1.5">
              <div className="overflow-hidden rounded-lg bg-surface">
                <Img src={img} className="aspect-[1.91/1] w-full" onSize={localImg ? undefined : setSize} />
                <div className="space-y-0.5 p-2.5">
                  <p className="line-clamp-2 text-sm font-semibold">{v.title || "Judul halaman"}</p>
                  <p className="line-clamp-2 text-xs text-muted">{v.description}</p>
                  <p className="text-xs text-muted">{host}</p>
                </div>
              </div>
              <p className="px-1.5 py-1 text-sm text-sky-700">{v.url || "https://contoh.id"}</p>
            </div>
          </section>

          <section className="space-y-2">
            <p className="text-sm font-medium">Facebook</p>
            <div className="max-w-md overflow-hidden rounded-lg border border-line bg-surface">
              <Img src={img} className="aspect-[1.91/1] w-full" />
              <div className="border-t border-line bg-bg p-3">
                <p className="text-xs uppercase text-muted">{host}</p>
                <p className="line-clamp-2 font-semibold leading-snug">{v.title || "Judul halaman"}</p>
                <p className="line-clamp-1 text-sm text-muted">{v.description}</p>
              </div>
            </div>
          </section>

          <section className="space-y-2">
            <p className="text-sm font-medium">X (Twitter)</p>
            <div className="relative max-w-md overflow-hidden rounded-2xl border border-line">
              <Img src={img} className="aspect-[1.91/1] w-full" />
              <span className="absolute bottom-2 left-2 rounded bg-black/60 px-1.5 py-0.5 text-xs text-white">{clip(v.title || host, 50)}</span>
            </div>
            <p className="text-xs text-muted">Dari {host}</p>
          </section>
        </div>
      </div>
    </ToolLayout>
  );
}
