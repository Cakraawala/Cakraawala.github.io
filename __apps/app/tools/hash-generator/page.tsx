"use client";
import { useEffect, useRef, useState } from "react";
import { FileUp, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import CopyButton from "@/components/CopyButton";

const ALGOS = [
  { label: "SHA-1", algo: "SHA-1", weak: true },
  { label: "SHA-256", algo: "SHA-256", weak: false },
  { label: "SHA-384", algo: "SHA-384", weak: false },
  { label: "SHA-512", algo: "SHA-512", weak: false },
] as const;

type Enc = "hex" | "base64";
const MAX_FILE = 512 * 1024 * 1024; // whole file is read into memory

const toHex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
const toB64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...Array.from(new Uint8Array(buf))));

async function compute(data: ArrayBuffer, algo: string, secret: string) {
  if (!secret) return crypto.subtle.digest(algo, data);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: algo }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", key, data);
}

export default function HashGeneratorPage() {
  const [mode, setMode] = useState<"text" | "file">("text");
  const [input, setInput] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [secret, setSecret] = useState("");
  const [useHmac, setUseHmac] = useState(false);
  const [enc, setEnc] = useState<Enc>("hex");
  const [upper, setUpper] = useState(false);
  const [expected, setExpected] = useState("");
  const [raw, setRaw] = useState<Record<string, ArrayBuffer>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const run = useRef(0);

  useEffect(() => {
    const id = ++run.current;
    const go = async () => {
      setError("");
      let data: ArrayBuffer | null = null;
      if (mode === "text") data = input ? new TextEncoder().encode(input).buffer as ArrayBuffer : null;
      else if (file) {
        if (file.size > MAX_FILE) {
          setError("File lebih dari 512 MB, terlalu besar untuk di-hash di browser.");
          setRaw({});
          return;
        }
        setBusy(true);
        data = await file.arrayBuffer();
      }
      if (!data) {
        setRaw({});
        setBusy(false);
        return;
      }
      const out: Record<string, ArrayBuffer> = {};
      await Promise.all(ALGOS.map(async (a) => (out[a.label] = await compute(data!, a.algo, useHmac ? secret : ""))));
      if (id === run.current) {
        setRaw(out);
        setBusy(false);
      }
    };
    go().catch(() => {
      setError("Gagal menghitung hash.");
      setBusy(false);
    });
  }, [mode, input, file, secret, useHmac]);

  const format = (buf: ArrayBuffer) => {
    const s = enc === "hex" ? toHex(buf) : toB64(buf);
    return enc === "hex" && upper ? s.toUpperCase() : s;
  };
  const exp = expected.trim();
  const matchLabel = exp ? ALGOS.find((a) => raw[a.label] && format(raw[a.label]).toLowerCase() === exp.toLowerCase())?.label : undefined;

  const tab = (active: boolean) => `px-3 py-1.5 border border-ink font-mono text-xs uppercase transition-colors ${active ? "bg-ink text-bg" : "hover:bg-ink hover:text-bg"}`;

  return (
    <ToolLayout title="Hash Generator" description="SHA-1/256/384/512 dan HMAC untuk teks atau file, plus cek checksum. Semua dihitung di browser.">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setMode("text")} className={tab(mode === "text")}>Teks</button>
          <button onClick={() => setMode("file")} className={tab(mode === "file")}>File</button>
        </div>

        {mode === "text" ? (
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ketik atau paste teks..."
            rows={5}
            aria-label="Teks yang di-hash"
            className="w-full bg-bg border border-line rounded-xl px-4 py-3 text-soft font-mono text-sm focus:outline-none focus:border-ink resize-y placeholder:text-muted/70"
          />
        ) : (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]);
            }}
            className="border-2 border-dashed border-line hover:border-ink transition-colors p-6 text-center"
          >
            <input ref={fileRef} type="file" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            {file ? (
              <div className="flex items-center justify-center gap-3 font-mono text-sm">
                <span className="truncate">{file.name}</span>
                <span className="text-muted">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                <button onClick={() => setFile(null)} aria-label="Hapus file" className="text-muted hover:text-maroon">
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 font-mono text-sm hover:text-maroon">
                <FileUp size={16} /> Pilih atau drop file (maks 512 MB)
              </button>
            )}
            <p className="mt-2 text-[11px] text-muted">File tidak di-upload ke mana pun.</p>
          </div>
        )}

        <div className="bg-surface border border-line rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={useHmac} onChange={(e) => setUseHmac(e.target.checked)} className="accent-[#111]" />
              HMAC (pakai secret key)
            </label>
            <span className="flex items-center gap-1">
              output:
              {(["hex", "base64"] as const).map((e) => (
                <button key={e} onClick={() => setEnc(e)} className={`px-2 py-0.5 border ${enc === e ? "bg-ink text-bg border-ink" : "border-line text-muted hover:border-ink"}`}>
                  {e}
                </button>
              ))}
            </span>
            {enc === "hex" && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} className="accent-[#111]" />
                UPPERCASE
              </label>
            )}
          </div>
          {useHmac && (
            <input
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder="Secret key (mis. app secret webhook)"
              aria-label="Secret key"
              className="w-full bg-bg border border-line rounded-lg px-3 py-2 font-mono text-sm focus:outline-none focus:border-ink"
            />
          )}
          <input
            value={expected}
            onChange={(e) => setExpected(e.target.value)}
            placeholder="Bandingkan: paste hash/checksum yang diharapkan"
            aria-label="Hash pembanding"
            className={`w-full bg-bg border rounded-lg px-3 py-2 font-mono text-sm focus:outline-none ${
              !exp ? "border-line focus:border-ink" : matchLabel ? "border-term" : "border-maroon"
            }`}
          />
          {exp && (
            <p className={`text-xs font-mono ${matchLabel ? "text-term" : "text-maroon"}`}>
              {matchLabel ? `✓ Cocok dengan ${matchLabel}` : "✗ Tidak cocok dengan hash mana pun"}
            </p>
          )}
        </div>

        {error && <p className="text-sm text-maroon font-mono">{error}</p>}
        {busy && <p className="text-xs text-muted font-mono">menghitung...</p>}

        <div className="space-y-2">
          {ALGOS.map(({ label, weak }) => {
            const val = raw[label] ? format(raw[label]) : "";
            return (
              <div
                key={label}
                className={`bg-surface border rounded-xl p-4 ${matchLabel === label ? "border-term" : "border-line"}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono font-bold">
                    {useHmac ? `HMAC-${label}` : label}
                    {weak && <span className="ml-2 font-normal text-amber-700">tidak aman untuk keamanan</span>}
                  </span>
                  <CopyButton text={val} />
                </div>
                <p className="font-mono text-xs text-soft break-all min-h-[1rem]">{val || <span className="text-muted">-</span>}</p>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-muted">MD5 tidak tersedia karena Web Crypto API tidak mendukungnya (dan MD5 sudah tidak aman).</p>
      </div>
    </ToolLayout>
  );
}
