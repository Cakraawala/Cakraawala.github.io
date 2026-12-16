"use client";

/**
 * Number input for calculators. "money" shows thousand dots while typing (1.500.000),
 * "decimal" accepts one comma or dot (2,5). The value is kept as a plain string; parse with `num()`.
 */
export default function NumberField({
  label,
  value,
  onChange,
  kind = "money",
  prefix,
  suffix,
  hint,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  kind?: "money" | "decimal" | "int";
  prefix?: string;
  suffix?: string;
  hint?: React.ReactNode;
  placeholder?: string;
}) {
  const shown = kind === "money" || kind === "int" ? (value ? Number(value).toLocaleString("id-ID") : "") : value;
  const clean = (s: string) => {
    if (kind !== "decimal") return s.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 15);
    const t = s.replace(/[^\d.,]/g, "").replace(".", ",");
    const [a, ...rest] = t.split(",");
    return rest.length ? `${a},${rest.join("").slice(0, 4)}` : a;
  };
  return (
    <label className="block">
      <span className="mb-1 block text-sm text-muted">{label}</span>
      <span className="flex items-center rounded-lg border border-line bg-bg focus-within:border-ink">
        {prefix && <span className="pl-3 text-sm text-muted">{prefix}</span>}
        <input
          inputMode={kind === "decimal" ? "decimal" : "numeric"}
          value={shown}
          placeholder={placeholder ?? "0"}
          onChange={(e) => onChange(clean(e.target.value))}
          className="w-full min-w-0 bg-transparent px-3 py-2.5 tabular-nums placeholder:text-muted/60 focus:outline-none"
        />
        {suffix && <span className="pr-3 text-sm text-muted">{suffix}</span>}
      </span>
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}
