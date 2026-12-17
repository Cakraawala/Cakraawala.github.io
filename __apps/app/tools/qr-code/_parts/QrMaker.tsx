"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { pill } from "@/components/CalcParts";
import { downloadBlob } from "@/lib/format";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { contrast, darkOnLight, normalizeUrl, vcardPayload, waPayload, wifiPayload, type WifiAuth } from "@/lib/qr";

type Kind = "link" | "text" | "wifi" | "contact" | "wa";
type Level = "L" | "M" | "Q" | "H";

const KINDS: [Kind, string][] = [
  ["link", "Link"],
  ["text", "Teks"],
  ["wifi", "WiFi"],
  ["contact", "Kontak"],
  ["wa", "WhatsApp"],
];
const LEVELS: [Level, string][] = [
  ["L", "Rendah (7%)"],
  ["M", "Sedang (15%)"],
  ["Q", "Tinggi (25%)"],
  ["H", "Maks (30%)"],
];
const SIZES = [256, 512, 1024, 2048];

// QR output colours are the user's choice (black on white scans best), not UI theme colours.
const DEFAULT = {
  kind: "link" as Kind,
  url: "",
  text: "",
  ssid: "",
  pass: "",
  auth: "WPA" as WifiAuth,
  hidden: false,
  name: "",
  phone: "",
  email: "",
  org: "",
  title: "",
  site: "",
  waPhone: "",
  waText: "",
  level: "M" as Level,
  size: 1024,
  margin: 2,
  fg: "#000000",
  bg: "#ffffff",
};
type S = typeof DEFAULT;

const loadQr = () => import("qrcode").then((m) => (m as unknown as { default: typeof import("qrcode") }).default ?? m);

function payloadOf(s: S) {
  switch (s.kind) {
    case "link":
      return normalizeUrl(s.url);
    case "text":
      return s.text;
    case "wifi":
      return s.ssid.trim() ? wifiPayload({ ssid: s.ssid, password: s.pass, auth: s.auth, hidden: s.hidden }) : "";
    case "contact":
      return s.name.trim() ? vcardPayload({ name: s.name, phone: s.phone, email: s.email, org: s.org, title: s.title, url: s.site }) : "";
    case "wa":
      return s.waPhone.replace(/\D/g, "").length >= 8 ? waPayload(s.waPhone, s.waText) : "";
  }
}

const input = "w-full rounded-lg border border-line bg-bg px-3 py-2.5 focus:border-ink focus:outline-none";

export default function QrMaker() {
  const [v, setV] = useLocalStorage<S>("qr-code", DEFAULT);
  const s = useMemo(() => ({ ...DEFAULT, ...v }), [v]);
  const set = (p: Partial<S>) => setV((x) => ({ ...DEFAULT, ...x, ...p }));
  const [svg, setSvg] = useState("");
  const [error, setError] = useState("");

  const payload = useMemo(() => payloadOf(s), [s]);
  const opts = useMemo(() => ({ errorCorrectionLevel: s.level, margin: s.margin, color: { dark: s.fg, light: s.bg } }), [s.level, s.margin, s.fg, s.bg]);

  useEffect(() => {
    if (!payload) {
      setSvg("");
      setError("");
      return;
    }
    let alive = true;
    loadQr()
      .then((QR) => QR.toString(payload, { ...opts, type: "svg" }))
      .then((out) => {
        if (alive) {
          setSvg(out);
          setError("");
        }
      })
      .catch(() => alive && (setSvg(""), setError("Isinya terlalu panjang untuk satu QR. Pendekkan teksnya atau turunkan tingkat koreksi.")));
    return () => {
      alive = false;
    };
  }, [payload, opts]);

  const base = `qr-${s.kind}`;
  const savePng = async () => {
    const QR = await loadQr();
    const url = await QR.toDataURL(payload, { ...opts, width: s.size });
    downloadBlob(`${base}.png`, await (await fetch(url)).blob());
  };
  const saveSvg = () => downloadBlob(`${base}.svg`, new Blob([svg], { type: "image/svg+xml" }));

  const lowContrast = contrast(s.fg, s.bg) < 4;
  const inverted = !darkOnLight(s.fg, s.bg);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <div className="space-y-4 rounded-xl border border-line bg-surface p-5">
        <div className="flex flex-wrap gap-2">
          {KINDS.map(([k, l]) => (
            <button key={k} className={pill(s.kind === k)} onClick={() => set({ kind: k })}>
              {l}
            </button>
          ))}
        </div>

        {s.kind === "link" && (
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Alamat link</span>
            <input className={input} value={s.url} onChange={(e) => set({ url: e.target.value })} placeholder="tokoku.com/menu" inputMode="url" />
            <span className="mt-1 block text-xs text-muted">Contoh: menu, katalog, Google Maps toko, form pesanan.</span>
          </label>
        )}
        {s.kind === "text" && (
          <label className="block">
            <span className="mb-1 block text-sm text-muted">Teks</span>
            <textarea className={input} rows={4} value={s.text} onChange={(e) => set({ text: e.target.value })} />
            <span className="mt-1 block text-xs text-muted">{s.text.length} karakter. Makin panjang, makin rapat kotaknya.</span>
          </label>
        )}
        {s.kind === "wifi" && (
          <div className="space-y-3">
            <label className="block">
              <span className="mb-1 block text-sm text-muted">Nama WiFi (SSID)</span>
              <input className={input} value={s.ssid} onChange={(e) => set({ ssid: e.target.value })} />
            </label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["WPA", "WPA/WPA2/WPA3"],
                  ["WEP", "WEP"],
                  ["nopass", "Tanpa password"],
                ] as const
              ).map(([k, l]) => (
                <button key={k} className={pill(s.auth === k)} onClick={() => set({ auth: k })}>
                  {l}
                </button>
              ))}
            </div>
            {s.auth !== "nopass" && (
              <label className="block">
                <span className="mb-1 block text-sm text-muted">Password</span>
                <input className={input} value={s.pass} onChange={(e) => set({ pass: e.target.value })} autoComplete="off" />
              </label>
            )}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="accent-ink" checked={s.hidden} onChange={(e) => set({ hidden: e.target.checked })} />
              Jaringan tersembunyi
            </label>
            <p className="text-xs text-muted">Tamu tinggal arahkan kamera HP ke QR untuk tersambung, tanpa mengetik password.</p>
          </div>
        )}
        {s.kind === "contact" && (
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["name", "Nama"],
                ["phone", "Nomor HP"],
                ["email", "Email"],
                ["org", "Perusahaan / toko"],
                ["title", "Jabatan"],
                ["site", "Website"],
              ] as const
            ).map(([k, l]) => (
              <label key={k} className="block">
                <span className="mb-1 block text-sm text-muted">{l}</span>
                <input className={input} value={s[k]} onChange={(e) => set({ [k]: e.target.value })} inputMode={k === "phone" ? "tel" : k === "email" ? "email" : undefined} />
              </label>
            ))}
            <p className="text-xs text-muted sm:col-span-2">Saat di-scan, HP menawarkan simpan ke kontak. Cocok untuk kartu nama.</p>
          </div>
        )}
        {s.kind === "wa" && (
          <div className="space-y-3">
            <label className="block">
              <span className="mb-1 block text-sm text-muted">Nomor WhatsApp</span>
              <input className={input} value={s.waPhone} onChange={(e) => set({ waPhone: e.target.value })} placeholder="0812-3456-7890" inputMode="tel" />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm text-muted">Pesan otomatis (opsional)</span>
              <textarea className={input} rows={3} value={s.waText} onChange={(e) => set({ waText: e.target.value })} placeholder="Halo kak, mau pesan..." />
            </label>
            <p className="text-xs text-muted">
              Butuh template pesan yang lebih lengkap? Buka{" "}
              <Link href="/tools/whatsapp-link/" className="underline hover:text-maroon">
                WhatsApp Link & Template
              </Link>
              .
            </p>
          </div>
        )}

        <details className="rounded-lg border border-line p-3 text-sm">
          <summary className="cursor-pointer text-muted">Tampilan dan ukuran</summary>
          <div className="mt-3 space-y-3">
            <div>
              <span className="mb-1 block text-xs text-muted">Koreksi kesalahan (makin tinggi, makin tahan rusak atau tertutup stiker)</span>
              <div className="flex flex-wrap gap-2">
                {LEVELS.map(([k, l]) => (
                  <button key={k} className={pill(s.level === k)} onClick={() => set({ level: k })}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="mb-1 block text-xs text-muted">Ukuran PNG</span>
              <div className="flex flex-wrap gap-2">
                {SIZES.map((z) => (
                  <button key={z} className={pill(s.size === z)} onClick={() => set({ size: z })}>
                    {z} px
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2">
                <input type="color" value={s.fg} onChange={(e) => set({ fg: e.target.value })} className="h-8 w-10 cursor-pointer rounded border border-line bg-bg" />
                Warna kode
              </label>
              <label className="flex items-center gap-2">
                <input type="color" value={s.bg} onChange={(e) => set({ bg: e.target.value })} className="h-8 w-10 cursor-pointer rounded border border-line bg-bg" />
                Latar
              </label>
              <label className="flex items-center gap-2">
                Tepi
                <input type="number" min={0} max={8} value={s.margin} onChange={(e) => set({ margin: Math.min(8, Math.max(0, Number(e.target.value) || 0)) })} className="w-16 rounded-lg border border-line bg-bg px-2 py-1" />
              </label>
            </div>
            {(lowContrast || inverted) && <p className="text-xs text-maroon">{inverted ? "Kode lebih terang dari latarnya. Banyak aplikasi kamera gagal membaca QR terbalik." : "Kontras warnanya rendah, QR bisa susah dibaca. Pakai warna kode yang lebih gelap."}</p>}
          </div>
        </details>
      </div>

      <div className="space-y-3 lg:sticky lg:top-6">
        <div className="flex aspect-square items-center justify-center rounded-xl border-2 border-ink bg-surface p-4">
          {svg ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="QR code" className="h-full w-full" />
          ) : (
            <p className="px-6 text-center text-sm text-muted">{error || "Isi data di kiri, QR muncul di sini."}</p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-tool-solid" disabled={!svg} onClick={savePng}>
            <Download size={15} /> PNG
          </button>
          <button className="btn-tool" disabled={!svg} onClick={saveSvg}>
            <Download size={15} /> SVG
          </button>
        </div>
        <p className="text-xs text-muted">SVG tetap tajam berapa pun ukurannya, cocok untuk dicetak di banner atau stiker. Tes scan dulu sebelum cetak banyak.</p>
      </div>
    </div>
  );
}
