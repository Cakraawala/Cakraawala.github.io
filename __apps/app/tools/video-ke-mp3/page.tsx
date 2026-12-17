"use client";
import { useEffect, useRef, useState } from "react";
import { Download, LoaderCircle, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import FileDrop from "@/components/FileDrop";
import { downloadBlob, fmtBytes } from "@/lib/format";
import { renameExt } from "@/lib/image";
import { fmtClock } from "@/lib/timer";
import { BITRATES, MAX_BYTES, MAX_MINUTES, SAMPLE_RATE, checkLimits, mixDown, mp3Size, type Bitrate } from "@/lib/mp3";

interface Item {
  id: number;
  file: File;
  status: "wait" | "read" | "decode" | "encode" | "done" | "error";
  pct?: number;
  seconds?: number;
  result?: { blob: Blob; url: string; name: string };
  error?: string;
}

let nextId = 1;

/** Durasi dari metadata, tanpa membaca seluruh file. null kalau browser tidak bisa membacanya. */
function probeDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const el = document.createElement("video");
    const done = (v: number | null) => {
      clearTimeout(t);
      el.removeAttribute("src");
      el.load();
      URL.revokeObjectURL(url);
      resolve(v);
    };
    const t = setTimeout(() => done(null), 8000);
    el.preload = "metadata";
    el.muted = true;
    el.onloadedmetadata = () => done(Number.isFinite(el.duration) ? el.duration : null);
    el.onerror = () => done(null);
    el.src = url;
  });
}

export default function VideoKeMp3Page() {
  const [items, setItems] = useState<Item[]>([]);
  const [kbps, setKbps] = useState<Bitrate>(192);
  const [mono, setMono] = useState(false);
  const [running, setRunning] = useState(false);
  const worker = useRef<Worker | null>(null);
  const cancelled = useRef(false);
  const urls = useRef(new Set<string>());

  useEffect(() => {
    const set = urls.current;
    return () => {
      worker.current?.terminate();
      set.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const patch = (id: number, p: Partial<Item>) => setItems((x) => x.map((y) => (y.id === id ? { ...y, ...p } : y)));

  const add = (files: File[]) => {
    const media = files.filter((f) => f.type.startsWith("video/") || f.type.startsWith("audio/") || /\.(mp4|m4a|mov|webm|mkv|wav|ogg|aac)$/i.test(f.name));
    const fresh = media.map((file) => ({ id: nextId++, file, status: "wait" as const }));
    setItems((x) => [...x, ...fresh]);
    fresh.forEach(async (it) => {
      const tooBig = checkLimits(it.file.size, null);
      if (tooBig) return patch(it.id, { status: "error", error: tooBig });
      const s = await probeDuration(it.file);
      if (s === null) return;
      const err = checkLimits(it.file.size, s);
      patch(it.id, err ? { seconds: s, status: "error", error: err } : { seconds: s });
    });
  };

  const encode = (chans: Float32Array[], id: number) =>
    new Promise<Blob>((resolve, reject) => {
      const w = new Worker(new URL("./_parts/encode.worker.ts", import.meta.url), { type: "module" });
      worker.current = w;
      w.onmessage = (e) => {
        const m = e.data;
        if (m.type === "progress") patch(id, { pct: m.p });
        else {
          w.terminate();
          worker.current = null;
          if (m.type === "done") resolve(new Blob(m.parts, { type: "audio/mpeg" }));
          else reject(new Error(m.message));
        }
      };
      w.onerror = () => {
        w.terminate();
        worker.current = null;
        reject(new Error("Gagal mengubah ke MP3."));
      };
      w.postMessage({ chans, sampleRate: SAMPLE_RATE, kbps }, chans.map((c) => c.buffer));
    });

  const processOne = async (it: Item) => {
    patch(it.id, { status: "read", pct: undefined });
    const data = await it.file.arrayBuffer();
    if (cancelled.current) return;
    patch(it.id, { status: "decode" });
    let audio: AudioBuffer;
    try {
      audio = await new OfflineAudioContext(1, 1, SAMPLE_RATE).decodeAudioData(data);
    } catch {
      throw new Error("Tidak ada suara yang bisa dibaca. Videonya mungkin tanpa audio, atau formatnya tidak didukung browser ini.");
    }
    const err = checkLimits(it.file.size, audio.duration);
    if (err) throw new Error(err);
    if (cancelled.current) return;
    const raw = Array.from({ length: Math.min(audio.numberOfChannels, 2) }, (_, c) => audio.getChannelData(c));
    // salinan sendiri supaya bisa dipindah ke worker tanpa menyalin lagi
    const chans = mono || raw.length === 1 ? [mixDown(raw).slice()] : raw.map((c) => c.slice());
    patch(it.id, { status: "encode", pct: 0, seconds: audio.duration });
    const blob = await encode(chans, it.id);
    const url = URL.createObjectURL(blob);
    urls.current.add(url);
    patch(it.id, { status: "done", result: { blob, url, name: renameExt(it.file.name, "mp3") } });
  };

  const run = async () => {
    cancelled.current = false;
    setRunning(true);
    for (const it of items.filter((i) => i.status === "wait")) {
      if (cancelled.current) break;
      try {
        await processOne(it);
      } catch (e) {
        if (!cancelled.current) patch(it.id, { status: "error", error: (e as Error).message });
      }
    }
    setRunning(false);
  };

  const cancel = () => {
    cancelled.current = true;
    worker.current?.terminate();
    worker.current = null;
    setItems((x) => x.map((y) => (["read", "decode", "encode"].includes(y.status) ? { ...y, status: "wait", pct: undefined } : y)));
    setRunning(false);
  };

  const remove = (id: number) => setItems((x) => x.filter((y) => y.id !== id));
  const waiting = items.filter((i) => i.status === "wait").length;
  const done = items.filter((i) => i.result);
  const pill = (active: boolean) => `rounded-md border px-3 py-1.5 text-sm ${active ? "border-ink bg-ink text-bg" : "border-line bg-bg hover:border-ink"}`;

  const statusText = (it: Item) => {
    switch (it.status) {
      case "wait":
        return `${fmtBytes(it.file.size)}${it.seconds ? ` · ${fmtClock(it.seconds * 1000)} · hasil sekitar ${fmtBytes(mp3Size(it.seconds, kbps))}` : ""}`;
      case "read":
        return "Membaca file...";
      case "decode":
        return "Mengambil audio...";
      case "encode":
        return `Mengubah ke MP3... ${it.pct ?? 0}%`;
      case "done":
        return `${fmtBytes(it.file.size)} → ${fmtBytes(it.result!.blob.size)}${it.seconds ? ` · ${fmtClock(it.seconds * 1000)}` : ""}`;
      default:
        return "";
    }
  };

  return (
    <ToolLayout title="Video ke MP3">
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
          <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
            <div>
              <p className="mb-2 text-sm font-semibold">Kualitas</p>
              <div className="flex flex-wrap gap-2">
                {BITRATES.map((b) => (
                  <button key={b} className={pill(kbps === b)} onClick={() => setKbps(b)} disabled={running}>
                    {b} kbps
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">192 kbps sudah cukup untuk lagu. 128 lebih kecil, 320 paling jernih tapi file paling besar.</p>
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold">Channel</p>
              <div className="flex flex-wrap gap-2">
                <button className={pill(!mono)} onClick={() => setMono(false)} disabled={running}>
                  Stereo
                </button>
                <button className={pill(mono)} onClick={() => setMono(true)} disabled={running}>
                  Mono
                </button>
              </div>
              <p className="mt-2 text-xs text-muted">Mono cocok untuk rekaman suara atau podcast.</p>
            </div>

            {running ? (
              <button onClick={cancel} className="btn-tool w-full">
                <X size={16} /> Batal
              </button>
            ) : (
              <button onClick={run} disabled={!waiting} className="btn-tool-solid w-full">
                Ubah {waiting || ""} file ke MP3
              </button>
            )}
          </div>

          <div className="min-w-0 space-y-4">
            <FileDrop
              onFiles={add}
              accept="video/*,audio/*,.mp4,.m4a,.mov,.webm,.mkv"
              multiple
              title="Pilih video atau seret ke sini"
              hint={`MP4, MOV, WebM, M4A. Maks ${MAX_MINUTES} menit dan ${MAX_BYTES / 1024 / 1024} MB per file.`}
              compact={items.length > 0}
            />

            {done.length > 1 && (
              <div className="flex justify-end">
                <button className="btn-tool" onClick={() => done.forEach((i, k) => setTimeout(() => downloadBlob(i.result!.name, i.result!.blob), k * 300))}>
                  <Download size={15} /> Unduh semua
                </button>
              </div>
            )}

            <ul className="space-y-2">
              {items.map((it) => (
                <li key={it.id} className="rounded-xl border border-line bg-surface p-3">
                  <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="truncate font-medium">{it.result?.name ?? it.file.name}</p>
                      {it.status === "error" ? <p className="text-xs text-maroon">{it.error}</p> : <p className="text-muted">{statusText(it)}</p>}
                    </div>
                    {["read", "decode", "encode"].includes(it.status) && <LoaderCircle size={16} className="flex-shrink-0 animate-spin text-muted" />}
                    {it.result && (
                      <button className="btn-tool px-3" onClick={() => downloadBlob(it.result!.name, it.result!.blob)} aria-label={`Unduh ${it.result.name}`}>
                        <Download size={15} />
                      </button>
                    )}
                    <button onClick={() => remove(it.id)} disabled={running} className="p-1 text-muted hover:text-maroon disabled:opacity-40" aria-label="Hapus dari daftar">
                      <X size={16} />
                    </button>
                  </div>
                  {it.status === "encode" && (
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                      <div className="h-full bg-ink transition-[width]" style={{ width: `${it.pct ?? 0}%` }} />
                    </div>
                  )}
                  {it.result && <audio controls src={it.result.url} className="mt-2 w-full" />}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="text-xs text-muted">
          File diproses di browser kamu dan tidak dikirim ke server mana pun. Batas {MAX_MINUTES} menit supaya HP tidak kehabisan memori. Encoder MP3: lamejs (LGPL-3.0). Pakai hanya untuk file milikmu sendiri atau yang boleh kamu ubah.
        </p>
      </div>
    </ToolLayout>
  );
}
