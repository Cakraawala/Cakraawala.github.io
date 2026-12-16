"use client";
import { ArrowDown, ArrowUp, X } from "lucide-react";

/** Reorderable file list (buttons, works on touch screens). */
export default function OrderList<T extends { id: number }>({
  items,
  onChange,
  render,
  thumb,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  render: (item: T) => React.ReactNode;
  thumb?: (item: T) => React.ReactNode;
}) {
  const move = (i: number, d: number) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <ol className="space-y-2">
      {items.map((it, i) => (
        <li key={it.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
          <span className="w-6 text-center text-sm font-semibold tabular-nums text-muted">{i + 1}</span>
          {thumb && <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-md border border-line bg-bg">{thumb(it)}</div>}
          <div className="min-w-0 flex-1 text-sm">{render(it)}</div>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="rounded-md border border-line p-1.5 hover:border-ink disabled:opacity-30" aria-label="Naikkan">
              <ArrowUp size={15} />
            </button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} className="rounded-md border border-line p-1.5 hover:border-ink disabled:opacity-30" aria-label="Turunkan">
              <ArrowDown size={15} />
            </button>
            <button type="button" onClick={() => onChange(items.filter((x) => x.id !== it.id))} className="p-1.5 text-muted hover:text-maroon" aria-label="Hapus dari daftar">
              <X size={16} />
            </button>
          </div>
        </li>
      ))}
    </ol>
  );
}
