"use client";

import { useState } from "react";
import { Dices, RotateCcw, Shuffle } from "lucide-react";
import { pill } from "@/components/CalcParts";
import CopyButton from "@/components/CopyButton";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { cryptoInt } from "@/lib/random";
import { parseOptions, randomInts, wheelRotation } from "@/lib/picker";

const inputCls = "w-full rounded-md border border-line bg-bg px-3 py-2 focus:border-ink focus:outline-none";
// fixed 500 shades: same look in light and dark mode; labels use fill-black for contrast on all of them
const SLICE_FILLS = ["fill-sky-500", "fill-amber-500", "fill-emerald-500", "fill-rose-500", "fill-violet-500", "fill-orange-500", "fill-teal-500", "fill-pink-500"];

/* ---------- Roda putar ---------- */

export function Wheel() {
  const [text, setText] = useLocalStorage("picker-wheel", "Nasi goreng\nBakso\nMie ayam\nSate\nSoto\nGado-gado");
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [removeWinner, setRemoveWinner] = useLocalStorage("picker-wheel-remove", false);
  const options = parseOptions(text);
  const n = options.length;

  const spin = (list: string[]) => {
    if (list.length < 2 || spinning) return;
    const idx = cryptoInt(list.length);
    setWinner(null);
    setSpinning(true);
    setRotation((r) => wheelRotation(r, idx, list.length, 6, cryptoInt(1000) / 1000));
    setTimeout(() => {
      setSpinning(false);
      setWinner(list[idx]);
    }, 4200);
  };
  /** Removes the last winner from the text and returns the options that remain. */
  const dropWinner = () => {
    if (!winner) return options;
    const lines = text.split("\n");
    const i = lines.findIndex((l) => l.trim() === winner);
    const next = i >= 0 ? lines.filter((_, k) => k !== i).join("\n") : text;
    setText(next);
    setWinner(null);
    return parseOptions(next);
  };

  const R = 150;
  const slice = (2 * Math.PI) / Math.max(n, 1);
  const pt = (a: number, r = R) => [160 + r * Math.sin(a), 160 - r * Math.cos(a)];
  const fontSize = n > 24 ? 9 : n > 12 ? 11 : 14;

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-start">
      <div className="space-y-3">
        <label className="block text-sm">
          <span className="font-medium">Pilihan, satu per baris ({n})</span>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={9} className={`mt-1 ${inputCls}`} />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={removeWinner} onChange={(e) => setRemoveWinner(e.target.checked)} />
          Hapus pilihan yang keluar setelah diputar
        </label>
      </div>
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-full max-w-[340px]">
          <svg viewBox="0 0 320 320" className="w-full" role="img" aria-label="Roda putar">
            <g style={{ transform: `rotate(${rotation}deg)`, transformOrigin: "160px 160px", transition: spinning ? "transform 4.2s cubic-bezier(0.17, 0.67, 0.12, 1)" : "none" }}>
              {n < 2 ? (
                <circle cx="160" cy="160" r={R} className="fill-surface stroke-line" strokeWidth="2" />
              ) : (
                options.map((o, i) => {
                  const a0 = i * slice;
                  const a1 = a0 + slice;
                  const [x0, y0] = pt(a0);
                  const [x1, y1] = pt(a1);
                  const mid = a0 + slice / 2;
                  const [tx, ty] = pt(mid, R * 0.6);
                  const label = o.length > 16 ? o.slice(0, 15) + "..." : o;
                  return (
                    <g key={i}>
                      <path d={`M160 160 L${x0} ${y0} A${R} ${R} 0 ${slice > Math.PI ? 1 : 0} 1 ${x1} ${y1} Z`} className={`${SLICE_FILLS[i % SLICE_FILLS.length]} stroke-bg`} strokeWidth="2" />
                      <text
                        x={tx}
                        y={ty}
                        fontSize={fontSize}
                        fontWeight={600}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        className="fill-black"
                        transform={`rotate(${(mid * 180) / Math.PI - 90} ${tx} ${ty})`}
                      >
                        {label}
                      </text>
                    </g>
                  );
                })
              )}
            </g>
            <circle cx="160" cy="160" r="16" className="fill-ink" />
          </svg>
          <div className="absolute left-1/2 top-0 h-0 w-0 -translate-x-1/2 -translate-y-1 border-x-[12px] border-t-[22px] border-x-transparent border-t-maroon" aria-hidden="true" />
        </div>
        <p className="min-h-8 text-center text-2xl font-bold" aria-live="polite">
          {winner ?? (spinning ? "..." : "")}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            onClick={() => spin(removeWinner && winner ? dropWinner() : options)}
            disabled={n < 2 || spinning}
            className="btn-tool-solid px-6 py-3 disabled:opacity-50"
          >
            <RotateCcw size={16} /> {n < 2 ? "Isi minimal 2 pilihan" : "Putar"}
          </button>
          {winner && !removeWinner && (
            <button onClick={dropWinner} className="btn-tool">
              Hapus &quot;{winner}&quot;
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- Angka acak ---------- */

export function Numbers() {
  const [cfg, setCfg] = useLocalStorage("picker-numbers", { min: "1", max: "100", count: "1", unique: true, sorted: false });
  const [result, setResult] = useState<number[]>([]);
  const set = (p: Partial<typeof cfg>) => setCfg({ ...cfg, ...p });
  const roll = () => {
    const r = randomInts(Number(cfg.min), Number(cfg.max), Number(cfg.count), cfg.unique, cryptoInt);
    setResult(cfg.sorted ? [...r].sort((a, b) => a - b) : r);
  };
  const size = Math.floor(Math.max(Number(cfg.min), Number(cfg.max))) - Math.ceil(Math.min(Number(cfg.min), Number(cfg.max))) + 1;
  const capped = cfg.unique && Number(cfg.count) > size;

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {(
          [
            ["min", "Dari"],
            ["max", "Sampai"],
            ["count", "Jumlah"],
          ] as const
        ).map(([k, l]) => (
          <label key={k} className="text-sm">
            <span className="text-muted">{l}</span>
            <input value={cfg[k]} onChange={(e) => set({ [k]: e.target.value.replace(/[^\d-]/g, "") })} inputMode="numeric" className={`mt-1 ${inputCls}`} />
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => set({ unique: !cfg.unique })} aria-pressed={cfg.unique} className={pill(cfg.unique)}>
          Tanpa angka kembar
        </button>
        <button onClick={() => set({ sorted: !cfg.sorted })} aria-pressed={cfg.sorted} className={pill(cfg.sorted)}>
          Urutkan hasil
        </button>
      </div>
      {capped && <p className="text-sm text-maroon">Rentangnya cuma {Math.max(size, 0)} angka, jadi hasilnya dibatasi segitu.</p>}
      <button onClick={roll} className="btn-tool-solid w-full py-3.5">
        <Shuffle size={16} /> Acak angka
      </button>
      {result.length > 0 && (
        <div className="space-y-2 rounded-xl border-2 border-ink bg-surface p-5 text-center">
          <p className={`font-bold tabular-nums ${result.length === 1 ? "text-6xl" : "text-2xl leading-relaxed"}`}>{result.join(", ")}</p>
          <CopyButton text={result.join(", ")} label="Salin" />
        </div>
      )}
    </div>
  );
}

/* ---------- Koin ---------- */

export function Coin() {
  const [side, setSide] = useState<"Angka" | "Gambar" | null>(null);
  const [flips, setFlips] = useState(0);
  const [tally, setTally] = useState({ Angka: 0, Gambar: 0 });
  const [busy, setBusy] = useState(false);
  const flip = () => {
    if (busy) return;
    setBusy(true);
    setSide(null);
    setFlips((f) => f + 1);
    setTimeout(() => {
      const s = cryptoInt(2) === 0 ? "Angka" : "Gambar";
      setSide(s);
      setTally((t) => ({ ...t, [s]: t[s] + 1 }));
      setBusy(false);
    }, 700);
  };
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-5">
      <div
        key={flips}
        className={`flex h-40 w-40 items-center justify-center rounded-full border-4 border-ink bg-surface text-2xl font-bold ${busy ? "animate-[spin_0.35s_linear_2]" : ""}`}
        aria-live="polite"
      >
        {side ?? (busy ? "" : "?")}
      </div>
      <button onClick={flip} disabled={busy} className="btn-tool-solid w-full py-3.5">
        Lempar koin
      </button>
      <p className="text-sm text-muted">
        Angka {tally.Angka}x · Gambar {tally.Gambar}x{" "}
        {tally.Angka + tally.Gambar > 0 && (
          <button onClick={() => setTally({ Angka: 0, Gambar: 0 })} className="ml-1 underline underline-offset-4 hover:text-ink">
            reset
          </button>
        )}
      </p>
    </div>
  );
}

/* ---------- Dadu ---------- */

const SIDES = [4, 6, 8, 10, 12, 20];
const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]],
};

export function Dice() {
  const [cfg, setCfg] = useLocalStorage("picker-dice", { count: 2, sides: 6 });
  const [vals, setVals] = useState<number[]>([]);
  const [rolls, setRolls] = useState(0);
  const roll = () => {
    setVals(Array.from({ length: cfg.count }, () => 1 + cryptoInt(cfg.sides)));
    setRolls((r) => r + 1);
  };
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">Jumlah dadu:</span>
        {[1, 2, 3, 4, 5, 6].map((c) => (
          <button key={c} onClick={() => setCfg({ ...cfg, count: c })} className={pill(cfg.count === c)}>
            {c}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">Sisi:</span>
        {SIDES.map((s) => (
          <button key={s} onClick={() => setCfg({ ...cfg, sides: s })} className={pill(cfg.sides === s)}>
            d{s}
          </button>
        ))}
      </div>
      <button onClick={roll} className="btn-tool-solid w-full py-3.5">
        <Dices size={16} /> Lempar dadu
      </button>
      {vals.length > 0 && (
        <div className="space-y-3 rounded-xl border-2 border-ink bg-surface p-5 text-center">
          <div key={rolls} className="flex flex-wrap justify-center gap-3">
            {vals.map((v, i) =>
              cfg.sides === 6 ? (
                <svg key={i} viewBox="0 0 100 100" className="h-16 w-16 animate-[spin_0.3s_ease-out]" role="img" aria-label={String(v)}>
                  <rect x="4" y="4" width="92" height="92" rx="16" className="fill-bg stroke-ink" strokeWidth="4" />
                  {PIPS[v].map(([x, y], k) => (
                    <circle key={k} cx={x} cy={y} r="8" className="fill-ink" />
                  ))}
                </svg>
              ) : (
                <span key={i} className="flex h-16 w-16 animate-[spin_0.3s_ease-out] items-center justify-center rounded-xl border-4 border-ink bg-bg text-2xl font-bold tabular-nums">
                  {v}
                </span>
              )
            )}
          </div>
          {vals.length > 1 && <p className="text-muted">Total {vals.reduce((a, b) => a + b, 0)}</p>}
        </div>
      )}
    </div>
  );
}
