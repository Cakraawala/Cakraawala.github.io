"use client";
import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, ExternalLink, Wifi } from "lucide-react";
import FileDrop from "@/components/FileDrop";
import CopyButton from "@/components/CopyButton";
import { parseScan, type Scan } from "@/lib/qr";

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string; format: string }[]> };
declare global {
  interface Window {
    BarcodeDetector?: new (o?: { formats: string[] }) => Detector;
  }
}

const loadJsQr = () => import("jsqr").then((m) => m.default);

/** Read a QR (or, where the browser supports it, a barcode) from a canvas. */
async function readCanvas(c: HTMLCanvasElement, detector: Detector | null): Promise<{ text: string; format: string } | null> {
  if (detector) {
    try {
      const r = await detector.detect(c);
      if (r[0]) return { text: r[0].rawValue, format: r[0].format };
    } catch {
      /* fall back to jsQR */
    }
  }
  const jsQR = await loadJsQr();
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const r = jsQR(img.data, img.width, img.height, { inversionAttempts: "attemptBoth" });
  return r ? { text: r.data, format: "qr_code" } : null;
}

function makeDetector(): Detector | null {
  if (typeof window === "undefined" || !window.BarcodeDetector) return null;
  try {
    return new window.BarcodeDetector({ formats: ["qr_code", "ean_13", "ean_8", "upc_a", "code_128", "code_39"] });
  } catch {
    return null;
  }
}

export default function Scanner() {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [on, setOn] = useState(false);
  const [result, setResult] = useState<{ text: string; format: string } | null>(null);
  const [error, setError] = useState("");

  const stop = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setOn(false);
  };
  useEffect(() => stop, []);

  // scan loop: ~5 frames per second is plenty and keeps phones cool
  useEffect(() => {
    if (!on) return;
    let alive = true;
    const c = document.createElement("canvas");
    const detector = makeDetector();
    const tick = async () => {
      const v = video.current;
      if (!alive || !v) return;
      if (v.readyState >= 2 && v.videoWidth) {
        const scale = Math.min(1, 800 / v.videoWidth);
        c.width = Math.round(v.videoWidth * scale);
        c.height = Math.round(v.videoHeight * scale);
        c.getContext("2d", { willReadFrequently: true })!.drawImage(v, 0, 0, c.width, c.height);
        const r = await readCanvas(c, detector);
        if (r && alive) {
          setResult(r);
          navigator.vibrate?.(80);
          stop();
          return;
        }
      }
      setTimeout(tick, 200);
    };
    tick();
    return () => {
      alive = false;
    };
  }, [on]);

  const start = async () => {
    setError("");
    setResult(null);
    if (!navigator.mediaDevices?.getUserMedia) return setError("Browser ini tidak bisa membuka kamera. Pakai scan dari gambar di bawah.");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      stream.current = s;
      setOn(true);
      requestAnimationFrame(() => {
        if (video.current) {
          video.current.srcObject = s;
          video.current.play().catch(() => {});
        }
      });
    } catch (e) {
      const name = (e as Error).name;
      setError(name === "NotAllowedError" ? "Izin kamera ditolak. Aktifkan lewat ikon gembok di address bar, lalu coba lagi." : name === "NotFoundError" ? "Kamera tidak ditemukan." : "Kamera gagal dibuka. Mungkin sedang dipakai aplikasi lain.");
    }
  };

  const fromFile = async (f: File) => {
    setError("");
    setResult(null);
    const url = URL.createObjectURL(f);
    try {
      const img = await new Promise<HTMLImageElement>((ok, bad) => {
        const i = new Image();
        i.onload = () => ok(i);
        i.onerror = bad;
        i.src = url;
      });
      const c = document.createElement("canvas");
      const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      c.width = Math.round(img.naturalWidth * scale);
      c.height = Math.round(img.naturalHeight * scale);
      c.getContext("2d", { willReadFrequently: true })!.drawImage(img, 0, 0, c.width, c.height);
      const r = await readCanvas(c, makeDetector());
      if (r) setResult(r);
      else setError("Tidak ada QR yang terbaca di gambar ini. Coba foto yang lebih dekat dan tidak buram.");
    } catch {
      setError("Gambar tidak bisa dibuka.");
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <div className="space-y-3">
        <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl border-2 border-ink bg-ink/5">
          {on ? (
            <>
              <video ref={video} playsInline muted className="h-full w-full object-cover" />
              <div className="pointer-events-none absolute inset-[18%] rounded-xl border-2 border-bg shadow-[0_0_0_9999px_rgb(var(--ink)/0.35)]" />
            </>
          ) : (
            <div className="p-6 text-center">
              <Camera size={32} className="mx-auto text-muted" />
              <p className="mt-2 text-sm text-muted">Kamera dipakai di perangkat ini saja. Gambarnya tidak dikirim ke mana pun.</p>
            </div>
          )}
        </div>
        {on ? (
          <button className="btn-tool w-full" onClick={stop}>
            <CameraOff size={16} /> Matikan kamera
          </button>
        ) : (
          <button className="btn-tool-solid w-full" onClick={start}>
            <Camera size={16} /> Buka kamera
          </button>
        )}
        <FileDrop compact accept="image/*" onFiles={(f) => fromFile(f[0])} title="Atau scan dari gambar" hint="Screenshot atau foto yang berisi QR." />
        {error && <p className="text-sm text-maroon">{error}</p>}
      </div>
      <div>{result ? <ResultCard r={result} /> : <p className="rounded-xl border border-line bg-surface p-5 text-sm text-muted">Hasil scan muncul di sini. Di Chrome Android, barcode produk (EAN) juga bisa terbaca.</p>}</div>
    </div>
  );
}

function ResultCard({ r }: { r: { text: string; format: string } }) {
  const s: Scan = r.format === "qr_code" ? parseScan(r.text) : { kind: "text", text: r.text };
  const label: Record<Scan["kind"], string> = { url: "Link", wa: "Link WhatsApp", wifi: "WiFi", vcard: "Kontak", tel: "Nomor telepon", email: "Email", text: r.format === "qr_code" ? "Teks" : `Barcode ${r.format.replace("_", "-").toUpperCase()}` };
  return (
    <div className="space-y-4 rounded-xl border-2 border-ink bg-surface p-5 text-sm">
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-bg">{label[s.kind]}</span>
        <CopyButton text={r.text} label="Salin isi" />
      </div>
      {(s.kind === "url" || s.kind === "wa") && (
        <>
          <p className="break-all font-mono">{s.url}</p>
          {s.kind === "wa" && (
            <p className="text-muted">
              Ke nomor {s.phone || "-"}
              {s.text && `, pesan: "${s.text}"`}
            </p>
          )}
          <p className="text-xs text-maroon">Cek alamatnya dulu. QR palsu sering ditempel di atas QR asli untuk mengarahkan ke situs penipuan.</p>
          <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="btn-tool">
            <ExternalLink size={15} /> Buka link
          </a>
        </>
      )}
      {s.kind === "wifi" && (
        <dl className="space-y-1">
          <div className="flex items-center gap-2 font-semibold">
            <Wifi size={16} /> {s.ssid || "(tanpa nama)"}
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Keamanan</dt>
            <dd>{s.auth === "nopass" ? "Tanpa password" : s.auth}</dd>
          </div>
          {s.password && (
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted">Password</dt>
              <dd className="flex items-center gap-2 font-mono">
                {s.password} <CopyButton text={s.password} />
              </dd>
            </div>
          )}
        </dl>
      )}
      {s.kind === "vcard" && (
        <dl className="space-y-1">
          {(
            [
              ["Nama", s.name],
              ["Telepon", s.phone],
              ["Email", s.email],
            ] as const
          )
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
        </dl>
      )}
      {(s.kind === "tel" || s.kind === "email") && <p className="font-mono">{s.kind === "tel" ? s.phone : s.email}</p>}
      {s.kind === "text" && <p className="whitespace-pre-wrap break-words font-mono">{s.text}</p>}
    </div>
  );
}
