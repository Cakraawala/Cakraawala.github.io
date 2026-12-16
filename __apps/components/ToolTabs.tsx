"use client";
import type { LucideIcon } from "lucide-react";

/** Pill tabs used by multi-tab tools. Active tab = solid ink. */
export default function ToolTabs<K extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: { key: K; label: string; icon?: LucideIcon }[];
  value: K;
  onChange: (k: K) => void;
  label: string;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label={label}>
      {tabs.map(({ key, label: l, icon: Icon }) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={value === key}
          onClick={() => onChange(key)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
            value === key ? "border-ink bg-ink text-bg" : "border-line bg-surface hover:border-ink"
          }`}
        >
          {Icon && <Icon size={15} />}
          {l}
        </button>
      ))}
    </div>
  );
}
