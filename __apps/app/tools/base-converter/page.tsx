"use client";
import { useState } from "react";
import ToolLayout from "@/components/ToolLayout";
import CopyButton from "@/components/CopyButton";

type Base = 2 | 8 | 10 | 16;

const BASES: { key: Base; label: string; prefix: string; digits: RegExp; group: number }[] = [
  { key: 2, label: "Binary", prefix: "0b", digits: /^[01]+$/, group: 4 },
  { key: 8, label: "Octal", prefix: "0o", digits: /^[0-7]+$/, group: 3 },
  { key: 10, label: "Decimal", prefix: "", digits: /^[0-9]+$/, group: 3 },
  { key: 16, label: "Hexadecimal", prefix: "0x", digits: /^[0-9A-F]+$/, group: 4 },
];

const EMPTY: Record<Base, string> = { 2: "", 8: "", 10: "", 16: "" };

/** Parse digits in any base into a BigInt (exact, no 2^53 limit). */
function parseBig(digits: string, base: Base): bigint {
  const b = BigInt(base);
  let n = BigInt(0);
  for (const ch of digits) n = n * b + BigInt(parseInt(ch, 16));
  return n;
}

/** Group digits from the right, e.g. 1011 0110. */
const grouped = (s: string, size: number, sep = " ") => {
  const neg = s.startsWith("-");
  const body = neg ? s.slice(1) : s;
  const out: string[] = [];
  for (let i = body.length; i > 0; i -= size) out.unshift(body.slice(Math.max(0, i - size), i));
  return (neg ? "-" : "") + out.join(sep);
};

export default function BaseConverterPage() {
  const [values, setValues] = useState<Record<Base, string>>(EMPTY);
  const [value, setValue] = useState<bigint | null>(null);
  const [error, setError] = useState<{ base: Base; msg: string } | null>(null);

  const handleChange = (base: Base, raw: string) => {
    const cfg = BASES.find((b) => b.key === base)!;
    let s = raw.trim().replace(/[\s_.,]/g, "").toUpperCase();
    const neg = s.startsWith("-");
    if (neg) s = s.slice(1);
    // accept pasted prefixes like 0xFF / 0b1010 / 0o17
    if (cfg.prefix && s.startsWith(cfg.prefix.toUpperCase())) s = s.slice(2);

    if (s === "") {
      setValues({ ...EMPTY, [base]: neg ? "-" : "" });
      setValue(null);
      setError(null);
      return;
    }
    if (!cfg.digits.test(s)) {
      setValues((v) => ({ ...v, [base]: raw }));
      setError({ base, msg: `Karakter tidak valid untuk basis ${base}` });
      return;
    }

    const n = parseBig(s, base) * (neg ? BigInt(-1) : BigInt(1));
    setError(null);
    setValue(n);
    setValues({
      2: n.toString(2),
      8: n.toString(8),
      10: n.toString(10),
      16: n.toString(16).toUpperCase(),
    });
  };

  const quickValues = ["0", "1", "42", "255", "1024", "65535", "4294967295", "9007199254740993", "18446744073709551615"];

  const abs = value !== null && value < BigInt(0) ? -value : value;
  const bits = abs !== null ? (abs === BigInt(0) ? 1 : abs.toString(2).length) : 0;
  const fits = [8, 16, 32, 53, 64, 128].find((w) => bits <= (value !== null && value < BigInt(0) ? w - 1 : w));

  return (
    <ToolLayout title="Base Converter" description="Konversi biner, oktal, desimal, dan heksadesimal. Presisi penuh untuk angka sebesar apa pun (BigInt).">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="space-y-3">
          {BASES.map(({ key, label, prefix, group }) => (
            <div key={key} className="bg-surface border border-line rounded-2xl p-5">
              <div className="flex items-center justify-between mb-2">
                <label htmlFor={`base-${key}`} className="text-xs text-muted font-mono uppercase">
                  {label} <span className="opacity-60">/ base {key}</span>
                </label>
                <CopyButton text={values[key] === "-" ? "" : values[key]} label="Salin" />
              </div>
              <div className="flex items-center gap-2">
                {prefix && <span className="text-sm font-mono px-2 py-1 border border-ink">{prefix}</span>}
                <input
                  id={`base-${key}`}
                  type="text"
                  value={values[key]}
                  onChange={(e) => handleChange(key, e.target.value)}
                  placeholder={`Masukkan nilai ${label.toLowerCase()}...`}
                  spellCheck={false}
                  autoComplete="off"
                  className={`flex-1 min-w-0 bg-bg border rounded-xl px-4 py-3 text-soft text-lg font-mono focus:outline-none focus:border-ink transition-colors placeholder:text-muted/70 ${
                    error?.base === key ? "border-maroon" : "border-line"
                  }`}
                />
              </div>
              {error?.base === key ? (
                <p className="mt-2 text-xs text-maroon font-mono">{error.msg}</p>
              ) : (
                values[key] &&
                values[key] !== "-" &&
                values[key].length > group && (
                  <p className="mt-2 text-xs text-muted font-mono break-all">{grouped(values[key], group, key === 10 ? "." : " ")}</p>
                )
              )}
            </div>
          ))}
        </div>

        <div>
          <p className="text-xs text-muted font-mono mb-3">Nilai cepat (desimal)</p>
          <div className="flex flex-wrap gap-2">
            {quickValues.map((n) => (
              <button
                key={n}
                onClick={() => handleChange(10, n)}
                className="px-3 py-1.5 rounded-xl bg-surface border border-line text-muted text-xs font-mono hover:text-soft hover:border-ink/40 transition-all"
              >
                {n.length > 12 ? `${n.slice(0, 6)}…${n.slice(-3)}` : n}
              </button>
            ))}
          </div>
        </div>

        {value !== null && (
          <div className="bg-surface border border-line rounded-2xl p-5">
            <p className="text-xs text-muted font-mono mb-3">Info</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div>
                <span className="text-muted block">Bits</span>
                <span className="text-soft text-base">{bits}</span>
              </div>
              <div>
                <span className="text-muted block">Bytes</span>
                <span className="text-soft text-base">{Math.ceil(bits / 8)}</span>
              </div>
              <div>
                <span className="text-muted block">Muat di</span>
                <span className="text-soft text-base">{fits ? `${value < BigInt(0) ? "int" : "uint"}${fits === 53 ? " (JS safe)" : fits}` : ">128 bit"}</span>
              </div>
              <div>
                <span className="text-muted block">JS Number aman?</span>
                <span className={`text-base ${bits <= 53 ? "text-emerald-400" : "text-red-400"}`}>{bits <= 53 ? "Ya" : "Tidak"}</span>
              </div>
            </div>
            {bits > 53 && (
              <p className="mt-3 text-[11px] text-muted">
                Di atas 2^53, <code>Number</code> JavaScript mulai membulatkan. Tool ini pakai <code>BigInt</code> jadi hasilnya tetap persis.
              </p>
            )}
          </div>
        )}
      </div>
    </ToolLayout>
  );
}
