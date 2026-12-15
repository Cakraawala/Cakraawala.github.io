"use client";
import { useEffect, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import CopyButton from "@/components/CopyButton";
import { CATEGORIES, UNITS, format, type Category } from "@/lib/units";

export default function UnitConverterPage() {
  const [category, setCategory] = useState<Category>("panjang");
  const [value, setValue] = useState("1");
  const [fromKey, setFromKey] = useState("m");

  // Deep link: /tools/unit-converter/#berat (old weight/temperature links land here)
  useEffect(() => {
    const h = window.location.hash.slice(1) as Category;
    if (h in UNITS) {
      setCategory(h);
      setFromKey(CATEGORIES.find((c) => c.key === h)!.defaultUnit);
    }
  }, []);

  const switchCategory = (c: Category) => {
    setCategory(c);
    setFromKey(CATEGORIES.find((x) => x.key === c)!.defaultUnit);
    setValue("1");
    history.replaceState(null, "", `#${c}`);
  };

  const units = UNITS[category];
  const from = units.find((u) => u.key === fromKey) ?? units[0];
  const num = parseFloat(value.replace(",", "."));
  const base = isNaN(num) ? NaN : from.toBase(num);
  const belowAbsoluteZero = category === "suhu" && !isNaN(base) && base < -273.15;
  const cat = CATEGORIES.find((c) => c.key === category)!;

  return (
    <ToolLayout title="Unit Converter">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Jenis satuan">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              role="tab"
              aria-selected={category === c.key}
              onClick={() => switchCategory(c.key)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                category === c.key ? "border-ink bg-ink text-bg" : "border-line bg-surface hover:border-ink"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-line bg-surface p-5 grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <label className="block">
            <span className="mb-1.5 block text-sm text-muted">Nilai</span>
            <input
              inputMode="decimal"
              value={value}
              onChange={(e) => setValue(e.target.value.replace(/[^\d.,-]/g, ""))}
              className="w-full rounded-lg border border-line bg-bg px-4 py-3 text-2xl focus:border-ink focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm text-muted">Dari satuan</span>
            <select
              value={from.key}
              onChange={(e) => setFromKey(e.target.value)}
              className="w-full rounded-lg border border-line bg-bg px-4 py-3 focus:border-ink focus:outline-none"
            >
              {units.map((u) => (
                <option key={u.key} value={u.key}>
                  {u.label} ({u.symbol})
                </option>
              ))}
            </select>
          </label>
          {cat.presets && (
            <div className="sm:col-span-2 flex flex-wrap gap-2">
              {cat.presets.map((p) => (
                <button
                  key={p.label}
                  onClick={() => {
                    setValue(String(p.value));
                    setFromKey(p.unit);
                  }}
                  className="rounded-full border border-line px-3 py-1 text-xs hover:border-ink"
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {belowAbsoluteZero && <p className="text-sm text-maroon">Di bawah nol mutlak (-273,15 °C). Suhu ini tidak mungkin ada.</p>}

        <div className="grid gap-3 sm:grid-cols-2">
          {units.map((u) => {
            const out = isNaN(base) ? "" : format(u.fromBase(base));
            const isSource = u.key === from.key;
            return (
              <div
                key={u.key}
                className={`flex items-center justify-between gap-3 rounded-xl border p-4 ${isSource ? "border-ink bg-ink/5" : "border-line bg-surface"}`}
              >
                <button
                  disabled={isSource || !out}
                  onClick={() => {
                    setValue(out);
                    setFromKey(u.key);
                  }}
                  className="min-w-0 flex-1 text-left disabled:cursor-default group"
                  title={isSource ? undefined : "Jadikan satuan asal"}
                >
                  <span className="block text-sm text-muted">{u.label}</span>
                  <span className="block truncate text-xl font-semibold tabular-nums">
                    {out || "-"} <span className="text-sm font-normal text-muted">{u.symbol}</span>
                  </span>
                </button>
                <div className="flex items-center gap-2">
                  {!isSource && out && <ArrowLeftRight size={14} className="text-muted" aria-hidden="true" />}
                  <CopyButton text={out} />
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-center text-xs text-muted">Klik salah satu hasil untuk menjadikannya satuan asal. Satuan volume Amerika (US).</p>
      </div>
    </ToolLayout>
  );
}
