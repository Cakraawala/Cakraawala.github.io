"use client";

import { useState } from "react";
import ToolLayout from "@/components/ToolLayout";
import CopyButton from "@/components/CopyButton";

type Std = "iec" | "si";
const PREFIX = ["", "K", "M", "G", "T", "P"];
const NAMES = ["Byte", "Kilo", "Mega", "Giga", "Tera", "Peta"];

/** Unit list for the chosen standard. index -1 = bit. */
function units(std: Std) {
  const base = std === "iec" ? 1024 : 1000;
  return [
    { key: "bit", short: "bit", label: "Bit", bytes: 1 / 8 },
    ...PREFIX.map((p, i) => ({
      key: `${i}`,
      short: i === 0 ? "B" : std === "iec" ? `${p}iB` : `${p}B`,
      label: i === 0 ? "Byte" : std === "iec" ? `${NAMES[i]}bi­byte` : `${NAMES[i]}byte`,
      bytes: base ** i,
    })),
  ];
}

function prettyNum(n: number): string {
  if (n === 0) return "0";
  if (!isFinite(n)) return "∞";
  const abs = Math.abs(n);
  if (abs >= 1e15 || abs < 0.0001) return n.toExponential(4);
  return parseFloat(n.toPrecision(10)).toLocaleString("id-ID", { maximumFractionDigits: 6 });
}

function duration(sec: number) {
  if (!isFinite(sec)) return "-";
  if (sec < 1) return `${Math.round(sec * 1000)} ms`;
  if (sec < 60) return `${sec.toFixed(1)} detik`;
  if (sec < 3600) return `${Math.floor(sec / 60)} mnt ${Math.round(sec % 60)} dtk`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} jam ${Math.round((sec % 3600) / 60)} mnt`;
  return `${(sec / 86400).toFixed(1)} hari`;
}

const QUICK = [
  { label: "Foto HP", value: "3", unit: 2 },
  { label: "Lagu MP3", value: "4", unit: 2 },
  { label: "Film HD", value: "4", unit: 3 },
  { label: "Game PC", value: "80", unit: 3 },
  { label: "SSD 512 GB", value: "512", unit: 3 },
  { label: "HDD 1 TB", value: "1", unit: 4 },
];
const SPEEDS = [10, 50, 100, 1000];

export default function FileSizeConverterPage() {
  const [value, setValue] = useState("1");
  const [unitIdx, setUnitIdx] = useState(3); // GB / GiB (index in PREFIX)
  const [std, setStd] = useState<Std>("si");

  const list = units(std);
  const from = list.find((u) => u.key === String(unitIdx)) ?? list[1];
  const bytes = (parseFloat(value) || 0) * from.bytes;

  return (
    <ToolLayout title="File Size Converter" description="Konversi ukuran file dengan standar SI (1000) atau IEC (1024), plus estimasi waktu download.">
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Standard */}
        <div className="flex flex-wrap gap-2 text-xs">
          {(
            [
              ["si", "SI · 1 KB = 1000 B", "dipakai pabrik disk, macOS, kecepatan internet"],
              ["iec", "IEC · 1 KiB = 1024 B", "dipakai Windows (walau labelnya KB), RAM"],
            ] as const
          ).map(([k, label, hint]) => (
            <button
              key={k}
              onClick={() => setStd(k)}
              title={hint}
              className={`px-3 py-1.5 border border-ink transition-colors ${std === k ? "bg-ink text-bg" : "hover:bg-ink hover:text-bg"}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="bg-surface rounded-xl p-5 border border-line">
          <label htmlFor="fs-value" className="text-xs text-muted mb-2 block">Masukkan ukuran</label>
          <div className="flex gap-3">
            <input
              id="fs-value"
              type="number"
              min="0"
              className="flex-1 min-w-0 bg-bg border border-line rounded-lg px-4 py-3 text-2xl font-semibold text-soft focus:outline-none focus:border-ink"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
            <select
              aria-label="Satuan"
              className="bg-bg border border-line rounded-lg px-4 py-3 text-soft font-medium focus:outline-none focus:border-ink text-sm"
              value={unitIdx}
              onChange={(e) => setUnitIdx(Number(e.target.value))}
            >
              {list.slice(1).map((u, i) => (
                <option key={u.key} value={i}>
                  {u.short}
                </option>
              ))}
            </select>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {QUICK.map((q) => (
              <button
                key={q.label}
                onClick={() => {
                  setValue(q.value);
                  setUnitIdx(q.unit);
                }}
                className="text-xs px-3 py-1.5 bg-bg border border-line rounded-full text-muted hover:border-ink hover:text-soft transition-colors"
              >
                {q.label} ({q.value} {list[q.unit + 1].short})
              </button>
            ))}
          </div>
        </div>

        <div className="bg-surface rounded-xl border border-line overflow-hidden">
          {list.map((u) => {
            const display = prettyNum(bytes / u.bytes);
            const isCurrent = u.key === String(unitIdx);
            return (
              <div
                key={u.key}
                className={`flex items-center justify-between px-5 py-3 border-b border-line last:border-0 ${isCurrent ? "bg-ink/5" : ""}`}
              >
                <div className="min-w-0">
                  <span className={`text-sm font-semibold tabular-nums ${isCurrent ? "text-maroon" : "text-soft"}`}>{display}</span>
                  <span className="text-xs text-muted ml-2">
                    {u.short} <span className="opacity-60">({u.label})</span>
                  </span>
                </div>
                <CopyButton text={display} />
              </div>
            );
          })}
        </div>

        {/* Download time */}
        <div className="bg-surface rounded-xl p-5 border border-line">
          <h3 className="text-sm font-semibold text-soft mb-3">Estimasi waktu download</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {SPEEDS.map((mbps) => (
              <div key={mbps} className="bg-bg border border-line px-3 py-2">
                <p className="text-muted">{mbps >= 1000 ? "1 Gbps" : `${mbps} Mbps`}</p>
                <p className="text-soft font-semibold mt-0.5">{duration((bytes * 8) / (mbps * 1e6))}</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted">Kecepatan ideal tanpa overhead; kenyataannya biasanya 10-20% lebih lama.</p>
        </div>

        {/* Explainer */}
        <div className="bg-surface rounded-xl p-5 border border-line text-sm text-muted space-y-2">
          <h3 className="font-semibold text-soft">Kenapa HDD 1 TB cuma kebaca 931 GB?</h3>
          <p>
            Pabrik menghitung 1 TB = 1.000.000.000.000 byte (SI). Windows membaginya dengan 1024³ lalu tetap menulis
            &quot;GB&quot;, padahal itu sebenarnya GiB: 10¹² / 1024³ ≈ <b className="text-soft">931,3 GiB</b>. Tidak ada yang hilang,
            cuma beda satuan.
          </p>
        </div>
      </div>
    </ToolLayout>
  );
}
