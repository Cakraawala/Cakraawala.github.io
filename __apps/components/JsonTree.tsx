"use client";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import CopyButton from "@/components/CopyButton";

export type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
export type Seg = string | number;

/** Default path format: $.a.b[0]["odd key"] */
export const dollarPath = (segs: Seg[]) =>
  "$" + segs.map((s) => (typeof s === "number" ? `[${s}]` : /^[A-Za-z_$][\w$]*$/.test(s) ? `.${s}` : `["${s}"]`)).join("");

/**
 * Collapsible JSON tree. Hover (or tap on touch) a value to copy its path.
 * `pathOf` decides how the path is written; `note` can add a hint next to a value (e.g. a readable date).
 */
export default function JsonTree({ value, pathOf = dollarPath, note, openDepth = 2 }: { value: Json; pathOf?: (segs: Seg[]) => string; note?: (v: Json) => string | null; openDepth?: number }) {
  return <Node k={null} v={value} segs={[]} depth={0} pathOf={pathOf} note={note} openDepth={openDepth} />;
}

function Node({
  k,
  v,
  segs,
  depth,
  pathOf,
  note,
  openDepth,
}: {
  k: string | null;
  v: Json;
  segs: Seg[];
  depth: number;
  pathOf: (segs: Seg[]) => string;
  note?: (v: Json) => string | null;
  openDepth: number;
}) {
  const [open, setOpen] = useState(depth < openDepth);
  const isObj = v !== null && typeof v === "object";
  const entries: [Seg, Json][] = isObj ? (Array.isArray(v) ? v.map((x, i) => [i, x]) : Object.entries(v)) : [];
  const label = k === null ? "root" : k;
  const path = pathOf(segs);

  if (!isObj) {
    const cls = typeof v === "string" ? "text-term" : typeof v === "number" ? "text-amber-700" : typeof v === "boolean" ? "text-blue-700" : "text-muted italic";
    const hint = note?.(v);
    return (
      <div className="group flex flex-wrap gap-x-2 py-0.5 pl-5" title={path}>
        <span className="text-maroon">{label}:</span>
        <span className={`${cls} break-all`}>{JSON.stringify(v)}</span>
        {hint && <span className="text-xs text-muted">({hint})</span>}
        <CopyButton text={path} label="path" className="opacity-60 group-hover:opacity-100" size={11} />
      </div>
    );
  }
  return (
    <div>
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-1 py-0.5 transition-colors hover:text-maroon">
        <ChevronRight size={13} className={`transition-transform ${open ? "rotate-90" : ""}`} />
        <span className="text-maroon">{label}</span>
        <span className="text-[11px] text-muted">{Array.isArray(v) ? `[${entries.length}]` : `{${entries.length}}`}</span>
      </button>
      {open && (
        <div className="ml-2 border-l border-line pl-2">
          {entries.map(([ck, cv]) => (
            <Node key={String(ck)} k={String(ck)} v={cv} segs={[...segs, ck]} depth={depth + 1} pathOf={pathOf} note={note} openDepth={openDepth} />
          ))}
        </div>
      )}
    </div>
  );
}
