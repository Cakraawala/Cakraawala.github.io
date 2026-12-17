"use client";

import { useEffect, useMemo, useState } from "react";
import { FileType, ListTree, Search, Signal } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ToolTabs from "@/components/ToolTabs";
import CopyButton from "@/components/CopyButton";
import { pill } from "@/components/CalcParts";
import { HEADERS, MIMES, STATUS, STATUS_GROUPS } from "@/data/devref";

const TABS = [
  { key: "status", label: "Kode status HTTP", icon: Signal },
  { key: "header", label: "Header HTTP", icon: ListTree },
  { key: "mime", label: "Tipe MIME", icon: FileType },
] as const;
type Tab = (typeof TABS)[number]["key"];

const has = (q: string, ...xs: string[]) => xs.some((x) => x.toLowerCase().includes(q));
const tone = (code: number) => (code >= 500 ? "text-maroon" : code >= 400 ? "text-amber-700" : code >= 300 ? "text-sky-700" : code >= 200 ? "text-term" : "text-muted");

export default function ReferensiDevPage() {
  const [tab, setTab] = useState<Tab>("status");
  const [q, setQ] = useState("");
  const [cls, setCls] = useState<number | "sering" | null>(null);
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (TABS.some((t) => t.key === h)) setTab(h as Tab);
  }, []);
  const pick = (k: Tab) => {
    setTab(k);
    setQ("");
    history.replaceState(null, "", `#${k}`);
  };
  const s = q.trim().toLowerCase();

  const status = useMemo(
    () =>
      STATUS.filter(
        (x) => (cls === null || (cls === "sering" ? x.common : Math.floor(x.code / 100) === cls)) && (!s || has(s, String(x.code), x.name, x.desc))
      ),
    [s, cls]
  );
  const headers = useMemo(() => HEADERS.filter((h) => !s || has(s, h.name, h.desc, h.example)), [s]);
  const mimes = useMemo(() => MIMES.filter((m) => !s || has(s, m.ext, m.type, m.note ?? "")), [s]);
  const count = tab === "status" ? status.length : tab === "header" ? headers.length : mimes.length;

  return (
    <ToolLayout title="Referensi Developer">
      <div className="space-y-5">
        <ToolTabs tabs={[...TABS]} value={tab} onChange={pick} label="Pilih referensi" />
        <div className="relative max-w-xl">
          <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tab === "status" ? "Cari: 404, timeout, redirect" : tab === "header" ? "Cari: cors, cache, cookie" : "Cari: .webp, pdf, excel"}
            aria-label="Cari"
            className="w-full rounded-lg border border-line bg-bg py-2.5 pl-10 pr-3 focus:border-ink focus:outline-none"
          />
        </div>

        {tab === "status" && (
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setCls(null)} className={pill(cls === null)}>
              Semua
            </button>
            <button onClick={() => setCls("sering")} className={pill(cls === "sering")}>
              Yang sering muncul
            </button>
            {Object.entries(STATUS_GROUPS).map(([k, l]) => (
              <button key={k} onClick={() => setCls(Number(k))} className={pill(cls === Number(k))}>
                {k}xx {l}
              </button>
            ))}
          </div>
        )}

        <p className="text-sm text-muted">{count} hasil</p>

        {tab === "status" && (
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {status.map((x) => (
              <li key={x.code} className="flex gap-4 p-4">
                <span className={`w-12 shrink-0 font-mono text-xl font-bold tabular-nums ${tone(x.code)}`}>{x.code}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {x.name}
                    {x.common && <span className="ml-2 rounded-full border border-line px-2 py-0.5 align-middle text-[11px] font-normal text-muted">sering</span>}
                  </p>
                  <p className="text-sm text-muted">{x.desc}</p>
                </div>
                <CopyButton text={`${x.code} ${x.name}`} className="self-start" />
              </li>
            ))}
          </ul>
        )}

        {tab === "header" && (
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
            {headers.map((h) => (
              <li key={h.name} className="space-y-1.5 p-4">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold">{h.name}</span>
                  <span className="rounded-full border border-line px-2 py-0.5 text-[11px] text-muted">{h.dir}</span>
                </p>
                <p className="text-sm text-muted">{h.desc}</p>
                <div className="flex items-center gap-2">
                  <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded-md bg-bg px-2.5 py-1.5 font-mono text-xs">{h.example}</code>
                  <CopyButton text={h.example} />
                </div>
              </li>
            ))}
          </ul>
        )}

        {tab === "mime" && (
          <div className="overflow-x-auto rounded-xl border border-line bg-surface">
            <table className="w-full text-sm">
              <thead className="text-left text-muted">
                <tr className="border-b border-line">
                  <th className="p-3 font-normal">Ekstensi</th>
                  <th className="p-3 font-normal">Tipe MIME</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody>
                {mimes.map((m) => (
                  <tr key={m.type + m.ext} className="border-b border-line/60 last:border-0">
                    <td className="p-3 font-mono">{m.ext}</td>
                    <td className="p-3">
                      <span className="break-all font-mono">{m.type}</span>
                      {m.note && <span className="block text-xs text-muted">{m.note}</span>}
                    </td>
                    <td className="p-3 text-right">
                      <CopyButton text={m.type} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {count === 0 && <p className="py-8 text-center text-muted">Tidak ada yang cocok dengan &quot;{q}&quot;.</p>}
      </div>
    </ToolLayout>
  );
}
