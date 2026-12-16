/** Small building blocks shared by the calculator tools (Kalkulator Jualan, Kalkulator Iklan). */

export const Panel = ({ children }: { children: React.ReactNode }) => <div className="space-y-4 rounded-xl border border-line bg-surface p-5">{children}</div>;

/** Main result: big number in a thick-bordered box. */
export const Big = ({ label, value, sub, tone }: { label: string; value: string; sub?: React.ReactNode; tone?: "good" | "bad" }) => (
  <div className="rounded-xl border-2 border-ink bg-surface p-5">
    <p className="text-sm text-muted">{label}</p>
    <p className={`text-3xl font-bold tabular-nums sm:text-4xl ${tone === "bad" ? "text-maroon" : tone === "good" ? "text-term" : ""}`}>{value}</p>
    {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
  </div>
);

/** Label/value list. Third item true = shown as a deduction. */
export const Rows = ({ rows }: { rows: [string, string, boolean?][] }) => (
  <div className="rounded-xl border border-line bg-surface p-5 text-sm">
    {rows.map(([k, v, minus]) => (
      <div key={k} className="flex justify-between gap-4 border-b border-line/70 py-1.5 last:border-0">
        <span className="text-muted">{k}</span>
        <span className={`text-right tabular-nums ${minus ? "text-maroon" : ""}`}>{v}</span>
      </div>
    ))}
  </div>
);

export const Warn = ({ children }: { children: React.ReactNode }) => <p className="rounded-xl border-2 border-maroon bg-surface p-4 text-sm text-maroon">{children}</p>;

/** Inputs left, results right (stacked on phones). */
export const CalcGrid = ({ children }: { children: React.ReactNode }) => <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">{children}</div>;

export const pill = (active: boolean) => `rounded-md border px-3 py-1.5 text-sm ${active ? "border-ink bg-ink text-bg" : "border-line bg-bg hover:border-ink"}`;
