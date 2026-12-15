"use client";
import { useState, useRef, useCallback } from "react";
import { Wifi, RefreshCw, Activity, ArrowDown, ArrowUp } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ShareResultButton from "@/components/ShareResultButton";
import { useLocalStorage } from "@/lib/useLocalStorage";

type Phase = "idle" | "latency" | "download" | "upload" | "done";

interface Results {
  latency: number | null;      // ms
  jitter: number | null;       // ms
  download: number | null;     // Mbps
  upload: number | null;       // Mbps
}

// Cloudflare speed test endpoints - CORS-enabled
const CF_LATENCY = "https://speed.cloudflare.com/__down?bytes=100";
const CF_DOWNLOAD_SIZES = [
  { bytes: 102_400,    label: "100KB"  },
  { bytes: 1_048_576,  label: "1MB"   },
  { bytes: 10_485_760, label: "10MB"  },
];
const CF_UPLOAD = "https://speed.cloudflare.com/__up";

function bpsToMbps(bytes: number, ms: number): number {
  return (bytes * 8) / (ms / 1000) / 1_000_000;
}

function formatSpeed(mbps: number | null): string {
  if (mbps === null) return "-";
  if (mbps >= 1000) return `${(mbps / 1000).toFixed(2)} Gbps`;
  if (mbps >= 1) return `${mbps.toFixed(2)} Mbps`;
  return `${(mbps * 1000).toFixed(0)} Kbps`;
}

function speedColor(mbps: number | null, type: "dl" | "ul"): string {
  if (mbps === null) return "text-muted";
  const threshold = type === "dl" ? [10, 50, 100] : [5, 20, 50];
  if (mbps < threshold[0]) return "text-red-400";
  if (mbps < threshold[1]) return "text-amber-400";
  if (mbps < threshold[2]) return "text-blue-400";
  return "text-emerald-400";
}

function latencyColor(ms: number | null): string {
  if (ms === null) return "text-muted";
  if (ms < 20)  return "text-emerald-400";
  if (ms < 50)  return "text-blue-400";
  if (ms < 100) return "text-amber-400";
  return "text-red-400";
}

function qualityLabel(dl: number | null): string {
  if (dl === null) return "Belum diuji";
  if (dl >= 100) return "Sangat Cepat";
  if (dl >= 50)  return "Cepat";
  if (dl >= 25)  return "Baik";
  if (dl >= 10)  return "Sedang";
  if (dl >= 5)   return "Lambat";
  return "Sangat Lambat";
}

interface HistoryEntry {
  at: number;
  download: number;
  upload: number;
  latency: number;
}

/** What a connection can handle: needs download, upload and latency. */
const USE_CASES = [
  { label: "Browsing & chat", dl: 1, ul: 0.5, ping: 300 },
  { label: "Video call (Zoom/Meet)", dl: 3, ul: 3, ping: 150 },
  { label: "Streaming HD", dl: 5, ul: 0, ping: 500 },
  { label: "Streaming 4K", dl: 25, ul: 0, ping: 500 },
  { label: "Game online", dl: 5, ul: 1, ping: 60 },
  { label: "Live streaming 1080p", dl: 5, ul: 6, ping: 150 },
  { label: "Upload file besar / kerja remote", dl: 20, ul: 10, ping: 200 },
];

export default function InternetSpeedPage() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [history, setHistory] = useLocalStorage<HistoryEntry[]>("speed-history", []);
  const [error, setError] = useState("");
  const [results, setResults] = useState<Results>({ latency: null, jitter: null, download: null, upload: null });
  const [progress, setProgress] = useState(0);
  const [currentSpeed, setCurrentSpeed] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const measureLatency = useCallback(async (): Promise<{ avg: number; jitter: number }> => {
    const pings: number[] = [];
    for (let i = 0; i < 8; i++) {
      const t0 = performance.now();
      await fetch(`${CF_LATENCY}&t=${Date.now()}`, { cache: "no-store", signal: abortRef.current?.signal });
      pings.push(performance.now() - t0);
    }
    // Remove outliers (min/max)
    pings.sort((a, b) => a - b);
    const trimmed = pings.slice(1, -1);
    const avg = trimmed.reduce((a, b) => a + b, 0) / trimmed.length;
    const jitter = trimmed.reduce((s, p) => s + Math.abs(p - avg), 0) / trimmed.length;
    return { avg: Math.round(avg), jitter: Math.round(jitter * 10) / 10 };
  }, []);

  const measureDownload = useCallback(async (): Promise<number> => {
    const speeds: number[] = [];

    for (let i = 0; i < CF_DOWNLOAD_SIZES.length; i++) {
      const { bytes } = CF_DOWNLOAD_SIZES[i];
      const url = `https://speed.cloudflare.com/__down?bytes=${bytes}&t=${Date.now()}`;
      const t0 = performance.now();
      const res = await fetch(url, { cache: "no-store", signal: abortRef.current?.signal });
      await res.arrayBuffer();
      const elapsed = performance.now() - t0;
      const mbps = bpsToMbps(bytes, elapsed);
      speeds.push(mbps);
      setCurrentSpeed(mbps);
      setProgress(20 + Math.round((i + 1) / CF_DOWNLOAD_SIZES.length * 40));
    }

    return speeds[speeds.length - 1]; // Use the largest file for accuracy
  }, []);

  const measureUpload = useCallback(async (): Promise<number> => {
    const sizes = [128_000, 512_000, 2_097_152];
    const speeds: number[] = [];

    for (let i = 0; i < sizes.length; i++) {
      const body = new Uint8Array(sizes[i]);
      crypto.getRandomValues(body.slice(0, Math.min(1024, sizes[i]))); // partial random for speed
      const t0 = performance.now();
      await fetch(CF_UPLOAD, {
        method: "POST",
        body,
        cache: "no-store",
        signal: abortRef.current?.signal,
      });
      const elapsed = performance.now() - t0;
      const mbps = bpsToMbps(sizes[i], elapsed);
      speeds.push(mbps);
      setCurrentSpeed(mbps);
      setProgress(65 + Math.round((i + 1) / sizes.length * 30));
    }

    return speeds[speeds.length - 1];
  }, []);

  const runTest = async () => {
    abortRef.current = new AbortController();
    setResults({ latency: null, jitter: null, download: null, upload: null });
    setCurrentSpeed(null);
    setProgress(0);
    setError("");

    try {
      // Latency
      setPhase("latency");
      setProgress(5);
      const { avg, jitter } = await measureLatency();
      setResults((r) => ({ ...r, latency: avg, jitter }));
      setProgress(20);

      // Download
      setPhase("download");
      const dl = await measureDownload();
      setResults((r) => ({ ...r, download: Math.round(dl * 100) / 100 }));
      setProgress(65);
      setCurrentSpeed(null);

      // Upload
      setPhase("upload");
      const ul = await measureUpload();
      setResults((r) => ({ ...r, upload: Math.round(ul * 100) / 100 }));
      setProgress(100);
      setCurrentSpeed(null);

      setPhase("done");
      setHistory((h) => [{ at: Date.now(), download: dl, upload: ul, latency: avg }, ...h].slice(0, 10));
    } catch (e: unknown) {
      if ((e as Error)?.name !== "AbortError") {
        console.error("Speed test error:", e);
        setError("Tes gagal. Cek koneksi, atau ad-blocker/VPN mungkin memblokir speed.cloudflare.com.");
        setPhase("idle");
      }
    }
  };

  const stopTest = () => {
    abortRef.current?.abort();
    setPhase("idle");
    setCurrentSpeed(null);
  };

  const isRunning = phase !== "idle" && phase !== "done";

  const phaseLabels: Record<Phase, string> = {
    idle: "",
    latency: "Mengukur latency...",
    download: "Mengukur download...",
    upload: "Mengukur upload...",
    done: "Selesai",
  };

  return (
    <ToolLayout
      title="Internet Speed Test"
      description="Cek kecepatan download, upload, dan latency koneksi internetmu."
    >
      <div className="max-w-xl mx-auto space-y-6">
        {/* Main gauge area */}
        <div className="bg-surface border border-line rounded-2xl p-8 text-center space-y-4">
          {/* Icon */}
          <div className={`w-16 h-16 mx-auto rounded-2xl border flex items-center justify-center transition-all ${
            isRunning ? "border-primary/40 bg-primary/10 text-primary" : "border-line bg-bg text-muted"
          }`}>
            <Wifi size={28} className={isRunning ? "animate-pulse" : ""} />
          </div>

          {/* Current live speed */}
          <div className="min-h-[60px] flex flex-col items-center justify-center">
            {isRunning && currentSpeed !== null ? (
              <>
                <span className="text-4xl font-bold text-primary">
                  {formatSpeed(currentSpeed)}
                </span>
                <span className="text-xs text-muted mt-1">
                  {phaseLabels[phase]}
                </span>
              </>
            ) : (
              <span className="text-sm text-muted">
                {phase === "done" ? qualityLabel(results.download) : isRunning ? phaseLabels[phase] : "Siap untuk diuji"}
              </span>
            )}
          </div>

          {/* Progress bar */}
          {isRunning && (
            <div className="h-1.5 bg-bg rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}

          {/* CTA */}
          <button
            onClick={isRunning ? stopTest : runTest}
            className={`px-8 py-3 rounded-xl font-semibold text-sm transition-all ${
              isRunning
                ? "bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20"
                : "bg-primary text-bg hover:bg-accent"
            }`}
          >
            {isRunning ? "Stop" : phase === "done" ? (
              <span className="flex items-center gap-2"><RefreshCw size={15}/> Uji Ulang</span>
            ) : (
              <span className="flex items-center gap-2"><Activity size={15}/> Mulai Tes</span>
            )}
          </button>
        </div>

        {/* Results cards */}
        <div className="grid grid-cols-2 gap-3">
          {/* Latency */}
          <div className="bg-surface border border-line rounded-2xl p-5 space-y-1">
            <p className="text-xs text-muted">Latency (Ping)</p>
            <p className={`text-3xl font-bold ${latencyColor(results.latency)}`}>
              {results.latency !== null ? `${results.latency}` : "-"}
              {results.latency !== null && <span className="text-sm ml-1">ms</span>}
            </p>
            {results.jitter !== null && (
              <p className="text-[11px] text-muted">jitter {results.jitter} ms</p>
            )}
          </div>

          {/* Download */}
          <div className="bg-surface border border-line rounded-2xl p-5 space-y-1">
            <div className="flex items-center gap-1.5">
              <ArrowDown size={12} className="text-blue-400" />
              <p className="text-xs text-muted">Download</p>
            </div>
            <p className={`text-3xl font-bold ${speedColor(results.download, "dl")}`}>
              {results.download !== null ? `${results.download.toFixed(1)}` : "-"}
              {results.download !== null && <span className="text-sm ml-1">Mbps</span>}
            </p>
          </div>

          {/* Upload - spans full if latency is being shown */}
          <div className="col-span-2 bg-surface border border-line rounded-2xl p-5 space-y-1">
            <div className="flex items-center gap-1.5">
              <ArrowUp size={12} className="text-emerald-400" />
              <p className="text-xs text-muted">Upload</p>
            </div>
            <p className={`text-3xl font-bold ${speedColor(results.upload, "ul")}`}>
              {results.upload !== null ? `${results.upload.toFixed(1)}` : "-"}
              {results.upload !== null && <span className="text-sm ml-1">Mbps</span>}
            </p>
          </div>
        </div>

        {error && <p className="border border-maroon text-maroon text-sm p-3">{error}</p>}

        {phase === "done" && results.download !== null && (
          <div className="flex justify-center">
            <ShareResultButton
              filename={`speedtest-${Math.round(results.download)}mbps`}
              card={{
                kicker: "Internet Speed Test",
                headline: `${results.download.toFixed(1)} Mbps`,
                sub: `Download · ${qualityLabel(results.download)}`,
                rows: [
                  ["Upload", results.upload !== null ? `${results.upload.toFixed(1)} Mbps` : "-"],
                  ["Ping", results.latency !== null ? `${Math.round(results.latency)} ms` : "-"],
                  ["Jitter", results.jitter !== null ? `${Math.round(results.jitter)} ms` : "-"],
                ],
                path: "/tools/internet-speed",
                tone: "term",
              }}
            />
          </div>
        )}

        {/* What this connection can handle */}
        <div className="bg-surface border border-line rounded-2xl p-5">
          <p className="text-xs text-muted mb-3">
            {phase === "done" ? "Koneksi ini cukup untuk:" : "Kebutuhan minimum (download / upload / ping)"}
          </p>
          <div className="space-y-1.5">
            {USE_CASES.map((u) => {
              const done = phase === "done" && results.download !== null && results.upload !== null && results.latency !== null;
              const ok = done && results.download! >= u.dl && results.upload! >= u.ul && results.latency! <= u.ping;
              return (
                <div key={u.label} className="flex items-center justify-between gap-3 text-xs">
                  <span className={done ? (ok ? "text-soft" : "text-muted line-through") : "text-muted"}>
                    {done ? (ok ? "✓ " : "✗ ") : ""}
                    {u.label}
                  </span>
                  <span className="text-muted/70 whitespace-nowrap">
                    {u.dl} / {u.ul || "-"} Mbps · &lt;{u.ping}ms
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* History */}
        {history.length > 0 && (
          <div className="bg-surface border border-line rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-line">
              <p className="text-xs text-muted">Riwayat tes (tersimpan di browser ini)</p>
              <button onClick={() => setHistory([])} className="text-[11px] text-muted hover:text-maroon">hapus</button>
            </div>
            <table className="w-full text-xs tabular-nums">
              <thead>
                <tr className="text-muted">
                  <th className="px-5 py-2 text-left font-normal">Waktu</th>
                  <th className="px-3 py-2 text-right font-normal">↓ Mbps</th>
                  <th className="px-3 py-2 text-right font-normal">↑ Mbps</th>
                  <th className="px-5 py-2 text-right font-normal">Ping</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.at} className="border-t border-line/60">
                    <td className="px-5 py-1.5">{new Date(h.at).toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                    <td className="px-3 py-1.5 text-right">{h.download.toFixed(1)}</td>
                    <td className="px-3 py-1.5 text-right">{h.upload.toFixed(1)}</td>
                    <td className="px-5 py-1.5 text-right">{Math.round(h.latency)} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {history.length > 1 && (
              <p className="px-5 py-2 border-t border-line text-[11px] text-muted">
                Rata-rata download {(history.reduce((a, h) => a + h.download, 0) / history.length).toFixed(1)} Mbps dari {history.length} tes.
              </p>
            )}
          </div>
        )}

        <p className="text-center text-muted text-xs">
          Menggunakan Cloudflare Speed Test · Hasil dapat bervariasi
        </p>
      </div>
    </ToolLayout>
  );
}
