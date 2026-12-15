"use client";
import { useState, useEffect } from "react";
import ToolLayout from "@/components/ToolLayout";
import CopyButton from "@/components/CopyButton";

type Unit = "s" | "ms" | "us" | "ns";
const UNIT_LABEL: Record<Unit, string> = { s: "detik", ms: "milidetik", us: "mikrodetik", ns: "nanodetik" };
const TO_MS: Record<Unit, number> = { s: 1000, ms: 1, us: 1 / 1000, ns: 1 / 1e6 };

/** Guess the unit from digit count: 10 = s, 13 = ms, 16 = µs, 19 = ns. */
function detectUnit(raw: string): Unit {
  const digits = raw.replace(/^-/, "").split(".")[0].length;
  if (digits >= 18) return "ns";
  if (digits >= 15) return "us";
  if (digits >= 12) return "ms";
  return "s";
}

const longDate = (d: Date, timeZone?: string) =>
  d.toLocaleString("id-ID", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone,
    timeZoneName: "short",
  });

function relative(ms: number, now: number) {
  const diff = (ms - now) / 1000;
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat("id", { numeric: "auto" });
  const steps: [number, Intl.RelativeTimeFormatUnit][] = [
    [60, "second"],
    [3600, "minute"],
    [86400, "hour"],
    [604800, "day"],
    [2629800, "week"],
    [31557600, "month"],
    [Infinity, "year"],
  ];
  const div = [1, 60, 3600, 86400, 604800, 2629800, 31557600];
  const i = steps.findIndex(([lim]) => abs < lim);
  return rtf.format(Math.round(diff / div[i]), steps[i][1]);
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-line last:border-0">
      <span className="text-xs text-muted font-mono w-28 flex-shrink-0">{label}</span>
      <span className="flex-1 text-sm font-mono text-soft break-all">{value}</span>
      <CopyButton text={value} />
    </div>
  );
}

export default function TimestampPage() {
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [tsInput, setTsInput] = useState("");
  const [unitOverride, setUnitOverride] = useState<Unit | "auto">("auto");
  const [dateInput, setDateInput] = useState("");

  useEffect(() => {
    setNowMs(Date.now());
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const now = nowMs ?? 0;

  // timestamp -> date
  const trimmed = tsInput.trim();
  const unit: Unit = unitOverride === "auto" ? detectUnit(trimmed) : unitOverride;
  const tsMs = /^-?\d+(\.\d+)?$/.test(trimmed) ? Number(trimmed) * TO_MS[unit] : NaN;
  const tsDate = !isNaN(tsMs) && Math.abs(tsMs) < 8.64e15 ? new Date(tsMs) : null;

  // date -> timestamp (datetime-local or any string Date can parse, e.g. ISO 8601)
  const parsedMs = dateInput ? new Date(dateInput).getTime() : NaN;

  return (
    <ToolLayout title="Timestamp Converter" description="Unix timestamp ↔ tanggal. Deteksi otomatis detik, milidetik, mikro & nanodetik.">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="bg-surface border border-line rounded-2xl p-5">
          <span className="text-xs text-muted font-mono">Waktu sekarang</span>
          <div className="mt-2 grid sm:grid-cols-2 gap-3">
            {[
              ["detik", nowMs === null ? "-" : String(Math.floor(now / 1000))],
              ["milidetik", nowMs === null ? "-" : String(now)],
            ].map(([l, v]) => (
              <div key={l} className="flex items-center justify-between bg-bg border border-line px-3 py-2">
                <div>
                  <p className="text-[10px] text-muted font-mono uppercase">{l}</p>
                  <p className="text-xl font-mono text-soft tabular-nums">{v}</p>
                </div>
                <CopyButton text={v} />
              </div>
            ))}
          </div>
          {nowMs !== null && <p className="text-xs text-muted mt-2">{longDate(new Date(now))}</p>}
        </div>

        {/* Timestamp -> Date */}
        <div className="bg-surface border border-line rounded-2xl p-5 space-y-3">
          <p className="text-xs text-muted font-mono">Unix timestamp → tanggal</p>
          <input
            inputMode="numeric"
            value={tsInput}
            onChange={(e) => setTsInput(e.target.value.replace(/[^\d.-]/g, ""))}
            placeholder="1710000000 atau 1710000000000"
            aria-label="Unix timestamp"
            className="w-full bg-bg border border-line rounded-xl px-4 py-3 text-soft font-mono text-sm focus:outline-none focus:border-ink transition-colors placeholder:text-muted/70"
          />
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
            <span className="text-muted mr-1">satuan:</span>
            {(["auto", "s", "ms", "us", "ns"] as const).map((u) => (
              <button
                key={u}
                onClick={() => setUnitOverride(u)}
                className={`px-2 py-0.5 border transition-colors ${unitOverride === u ? "bg-ink text-bg border-ink" : "border-line text-muted hover:border-ink"}`}
              >
                {u === "auto" ? `auto${trimmed ? ` (${unit})` : ""}` : u}
              </button>
            ))}
            <span className="ml-auto flex gap-1.5">
              {[
                ["now", 0],
                ["-1j", -3600e3],
                ["-1h", -86400e3],
                ["-7h", -604800e3],
              ].map(([l, off]) => (
                <button
                  key={l}
                  onClick={() => {
                    setUnitOverride("auto");
                    setTsInput(String(Math.floor((Date.now() + Number(off)) / 1000)));
                  }}
                  className="px-2 py-0.5 border border-line text-muted hover:border-ink hover:text-soft transition-colors"
                >
                  {l}
                </button>
              ))}
            </span>
          </div>
          {trimmed &&
            (tsDate ? (
              <div className="bg-bg border border-line px-4 py-1">
                <Row label="Lokal" value={longDate(tsDate)} />
                <Row label="UTC" value={tsDate.toUTCString()} />
                <Row label="ISO 8601" value={tsDate.toISOString()} />
                <Row label="Relatif" value={nowMs === null ? "-" : relative(tsDate.getTime(), now)} />
                <p className="text-[11px] text-muted py-2">Dibaca sebagai {UNIT_LABEL[unit]}.</p>
              </div>
            ) : (
              <p className="text-sm text-maroon font-mono">Timestamp tidak valid.</p>
            ))}
        </div>

        {/* Date -> Timestamp */}
        <div className="bg-surface border border-line rounded-2xl p-5 space-y-3">
          <p className="text-xs text-muted font-mono">Tanggal → Unix timestamp</p>
          <div className="flex flex-wrap gap-2">
            <input
              type="datetime-local"
              step="1"
              aria-label="Tanggal dan jam"
              value={/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(dateInput) ? dateInput : ""}
              onChange={(e) => setDateInput(e.target.value)}
              className="bg-bg border border-line rounded-xl px-4 py-3 text-soft font-mono text-sm focus:outline-none focus:border-ink"
            />
            <input
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              placeholder="atau ketik: 2026-12-15T10:00:00+07:00"
              aria-label="Tanggal bebas"
              className="flex-1 min-w-[14rem] bg-bg border border-line rounded-xl px-4 py-3 text-soft font-mono text-sm focus:outline-none focus:border-ink placeholder:text-muted/70"
            />
          </div>
          {dateInput &&
            (isNaN(parsedMs) ? (
              <p className="text-sm text-maroon font-mono">Tanggal tidak dikenali.</p>
            ) : (
              <div className="bg-bg border border-line px-4 py-1">
                <Row label="Detik" value={String(Math.floor(parsedMs / 1000))} />
                <Row label="Milidetik" value={String(parsedMs)} />
                <Row label="ISO 8601" value={new Date(parsedMs).toISOString()} />
              </div>
            ))}
          <p className="text-[11px] text-muted">Tanpa zona waktu, tanggal dibaca sebagai waktu lokal browser.</p>
        </div>
      </div>
    </ToolLayout>
  );
}
