"use client";
import { useState, useEffect, useMemo } from "react";
import { Plus, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { useLocalStorage } from "@/lib/useLocalStorage";

const allTimezones: string[] =
  typeof Intl !== "undefined" && "supportedValuesOf" in Intl
    ? (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf("timeZone")
    : ["UTC", "America/New_York", "America/Los_Angeles", "Europe/London", "Europe/Paris", "Asia/Tokyo", "Asia/Singapore", "Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura", "Australia/Sydney"];

const DEFAULT_ZONES = ["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura", "Asia/Singapore", "Asia/Tokyo", "Europe/London", "America/New_York"];

const fmt = (tz: string, d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("id-ID", { timeZone: tz, ...o }).format(d);
const timeOf = (tz: string, d: Date, sec = true) =>
  fmt(tz, d, { hour: "2-digit", minute: "2-digit", ...(sec ? { second: "2-digit" } : {}), hour12: false });
const dateOf = (tz: string, d: Date) => fmt(tz, d, { weekday: "short", day: "2-digit", month: "short" });

function offsetLabel(tz: string, d: Date) {
  return new Intl.DateTimeFormat("en", { timeZone: tz, timeZoneName: "shortOffset" }).formatToParts(d).find((p) => p.type === "timeZoneName")?.value ?? "";
}

/** Offset of tz at instant `ms`, in ms (local wall time minus UTC). */
function tzOffsetMs(tz: string, ms: number) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(new Date(ms))
      .map((x) => [x.type, x.value])
  );
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000;
}

/** Wall-clock "YYYY-MM-DDTHH:mm" in zone tz → real instant. */
function zonedToInstant(local: string, tz: string) {
  const [d, t] = local.split("T");
  const [y, m, day] = d.split("-").map(Number);
  const [h, min] = t.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, day, h, min);
  let ms = guess - tzOffsetMs(tz, guess);
  ms = guess - tzOffsetMs(tz, ms); // second pass handles DST edges
  return new Date(ms);
}

function hourIn(tz: string, d: Date) {
  return Number(fmt(tz, d, { hour: "2-digit", hour12: false }).replace(/\D/g, "")) % 24;
}
function dayPart(h: number) {
  if (h >= 9 && h < 17) return { label: "jam kerja", cls: "text-term border-term" };
  if (h >= 7 && h < 22) return { label: "santai", cls: "text-amber-700 border-amber-700" };
  return { label: "tidur", cls: "text-muted border-line" };
}

export default function TimezoneConverterPage() {
  const [now, setNow] = useState<Date | null>(null);
  const [zones, setZones] = useLocalStorage<string[]>("timezones", DEFAULT_ZONES);
  const [search, setSearch] = useState("");
  const [showPicker, setShowPicker] = useState(false);
  const [mode, setMode] = useState<"live" | "pick">("live");
  const [srcZone, setSrcZone] = useState("Asia/Jakarta");
  const [pickLocal, setPickLocal] = useState("");
  const [localTz, setLocalTz] = useState("UTC");

  useEffect(() => {
    setNow(new Date());
    setLocalTz(Intl.DateTimeFormat().resolvedOptions().timeZone);
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // seed the picker with "now in source zone" the first time it opens
  useEffect(() => {
    if (mode === "pick" && !pickLocal && now) {
      const p = Object.fromEntries(
        new Intl.DateTimeFormat("en-CA", { timeZone: srcZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
          .formatToParts(now)
          .map((x) => [x.type, x.value])
      );
      setPickLocal(`${p.year}-${p.month}-${p.day}T${p.hour}:00`);
    }
  }, [mode, pickLocal, now, srcZone]);

  const instant = useMemo(() => {
    if (mode === "live") return now;
    if (!pickLocal) return null;
    const d = zonedToInstant(pickLocal, srcZone);
    return isNaN(d.getTime()) ? null : d;
  }, [mode, now, pickLocal, srcZone]);

  const filtered = allTimezones.filter((tz) => tz.toLowerCase().includes(search.toLowerCase().replace(/ /g, "_")) && !zones.includes(tz)).slice(0, 20);
  const addZone = (tz: string) => {
    setZones((z) => [...z, tz]);
    setSearch("");
    setShowPicker(false);
  };
  const removeZone = (tz: string) => setZones((z) => z.filter((x) => x !== tz));

  const setHour = (h: number) => setPickLocal((p) => (p ? `${p.slice(0, 11)}${String(h).padStart(2, "0")}${p.slice(13)}` : p));

  return (
    <ToolLayout title="Timezone Converter" description="Bandingkan waktu dunia secara live, atau pilih jam tertentu untuk cari waktu meeting.">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex gap-2 text-xs">
          {(["live", "pick"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-3 py-1.5 border border-ink transition-colors ${mode === m ? "bg-ink text-bg" : "hover:bg-ink hover:text-bg"}`}
            >
              {m === "live" ? "Sekarang (live)" : "Pilih jam"}
            </button>
          ))}
        </div>

        {mode === "pick" && (
          <div className="bg-surface border border-line rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              <input
                type="datetime-local"
                aria-label="Tanggal dan jam"
                value={pickLocal}
                onChange={(e) => setPickLocal(e.target.value)}
                className="bg-bg border border-line rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-ink"
              />
              <select
                aria-label="Zona sumber"
                value={srcZone}
                onChange={(e) => setSrcZone(e.target.value)}
                className="flex-1 min-w-[12rem] bg-bg border border-line rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-ink"
              >
                {Array.from(new Set([srcZone, localTz, ...zones])).map((z) => (
                  <option key={z} value={z}>
                    di {z}
                  </option>
                ))}
              </select>
            </div>
            {pickLocal && (
              <div>
                <input
                  type="range"
                  min={0}
                  max={23}
                  aria-label="Jam"
                  value={Number(pickLocal.slice(11, 13))}
                  onChange={(e) => setHour(Number(e.target.value))}
                  className="w-full accent-[#8B1E1E]"
                />
                <div className="flex justify-between text-[10px] text-muted">
                  <span>00</span>
                  <span>06</span>
                  <span>12</span>
                  <span>18</span>
                  <span>23</span>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="space-y-2">
          {zones.map((tz) => {
            const h = instant ? hourIn(tz, instant) : 0;
            const part = dayPart(h);
            return (
              <div key={tz} className="group bg-surface border border-line rounded-xl p-4 flex items-center justify-between gap-3 hover:border-ink/40 transition-colors">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs text-soft">{tz.replace(/_/g, " ")}</span>
                    {instant && <span className="text-[10px] text-muted px-1.5 py-0.5 border border-line">{offsetLabel(tz, instant)}</span>}
                    {tz === localTz && <span className="text-[10px] px-1.5 py-0.5 border border-ink">lokal</span>}
                  </div>
                  <span className="text-xl text-soft tabular-nums">{instant ? timeOf(tz, instant, mode === "live") : "--:--"}</span>
                  <span className="text-xs text-muted ml-3">{instant ? dateOf(tz, instant) : ""}</span>
                </div>
                <div className="flex items-center gap-2">
                  {instant && <span className={`hidden sm:inline text-[10px] px-1.5 py-0.5 border ${part.cls}`}>{part.label}</span>}
                  <button
                    onClick={() => removeZone(tz)}
                    aria-label={`Hapus ${tz}`}
                    className="sm:opacity-0 group-hover:opacity-100 focus:opacity-100 p-1.5 text-muted hover:text-red-400 transition-all"
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {mode === "pick" && instant && zones.length > 1 && (
          <p className="text-xs text-muted">
            {zones.filter((z) => dayPart(hourIn(z, instant)).label === "jam kerja").length} dari {zones.length} zona sedang jam kerja (09-17).
          </p>
        )}

        <div>
          {!showPicker ? (
            <button
              onClick={() => setShowPicker(true)}
              className="w-full flex items-center justify-center gap-2 p-3.5 rounded-xl border border-dashed border-line text-muted text-xs hover:text-soft hover:border-ink/40 transition-all"
            >
              <Plus size={13} /> Tambah timezone
            </button>
          ) : (
            <div className="bg-surface border border-line rounded-2xl p-4 space-y-3">
              <input
                autoFocus
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kota... (Tokyo, Paris, Makassar)"
                className="w-full bg-bg border border-line rounded-xl px-4 py-2.5 text-soft text-sm focus:outline-none focus:border-ink placeholder:text-muted/70"
              />
              {search && (
                <div className="max-h-48 overflow-y-auto space-y-1">
                  {filtered.length === 0 ? (
                    <p className="text-muted text-xs text-center py-3">Tidak ditemukan</p>
                  ) : (
                    filtered.map((tz) => (
                      <button key={tz} onClick={() => addZone(tz)} className="w-full text-left px-3 py-2 text-sm text-muted hover:text-soft hover:bg-ink/5 transition-colors">
                        {tz.replace(/_/g, " ")}
                        {now && <span className="ml-2 text-[10px] text-muted">{offsetLabel(tz, now)}</span>}
                      </button>
                    ))
                  )}
                </div>
              )}
              <button
                onClick={() => {
                  setShowPicker(false);
                  setSearch("");
                }}
                className="text-xs text-muted hover:text-soft transition-colors"
              >
                Batal
              </button>
            </div>
          )}
        </div>
      </div>
    </ToolLayout>
  );
}
