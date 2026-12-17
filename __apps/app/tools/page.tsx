"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import PlayersBadge from "@/components/PlayersBadge";
import { GROUPS, NEW_HIGHLIGHT, READY_TOOLS, isNewTool, newToolsByAudience, type Group, type ToolItem } from "@/data/tools";

type Filter = "all" | "new" | Group;

function ToolCard({ item, isNew }: { item: ToolItem; isNew: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={`${item.href}/`}
      className="group flex flex-col gap-3 rounded-lg border border-line bg-surface p-4 transition-all hover:border-ink hover:shadow-[3px_3px_0_rgb(var(--ink))] focus-visible:border-ink"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-md bg-ink text-bg">
          <Icon size={19} />
        </span>
        <div className="min-w-0">
          <h3 className="font-semibold leading-tight">
            {item.label}
            {isNew && <span className="ml-2 inline-block rounded-full bg-maroon px-2 py-0.5 align-middle text-[11px] font-semibold text-bg">Baru</span>}
          </h3>
          <p className="mt-1 text-sm text-muted leading-snug">{item.desc}</p>
          <PlayersBadge item={item} className="mt-2" />
        </div>
      </div>
      <span className="mt-auto inline-flex items-center gap-1 self-end text-sm font-medium text-ink group-hover:text-maroon transition-colors">
        Buka <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

export default function ToolsPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  // decided at build time so the static HTML already contains the "new" section (no layout shift);
  // badges expire on the first deploy after NEW_DAYS
  const now: number | null = Number(process.env.NEXT_PUBLIC_BUILD_TIME) || null;

  const tabsRef = useRef<HTMLDivElement>(null);
  const newTools = useMemo(() => (now === null ? [] : newToolsByAudience(READY_TOOLS, now)), [now]);

  const q = search.trim().toLowerCase();
  const matches = useMemo(() => {
    const pool = filter === "new" ? newTools : READY_TOOLS.filter((t) => filter === "all" || t.group === filter);
    return pool.filter((t) => q === "" || t.label.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q) || t.tags.some((tag) => tag.includes(q)));
  }, [filter, q, newTools]);

  const sections =
    filter === "new"
      ? matches.length
        ? [{ key: "new-all", label: "Baru ditambahkan", desc: "Urut dari yang paling umum", items: matches }]
        : []
      : GROUPS.map((g) => ({ ...g, items: matches.filter((t) => t.group === g.key) })).filter((g) => g.items.length);
  const highlight = filter === "all" && !q && newTools.length > 0;

  const tabs = [
    { key: "all" as const, label: "Semua", count: READY_TOOLS.length },
    ...(newTools.length ? [{ key: "new" as const, label: "Baru", count: newTools.length }] : []),
    ...GROUPS.map((g) => ({ key: g.key, label: g.label, count: READY_TOOLS.filter((t) => t.group === g.key).length })),
  ];

  const showAllNew = () => {
    setFilter("new");
    tabsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="min-h-screen">
      <header className="section-pad pt-8 md:pt-12 pb-6 border-b border-ink">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight">Tools &amp; Games</h1>
        <p className="mt-2 max-w-xl text-muted">
          {READY_TOOLS.length} alat kecil yang langsung jalan di browser. Tidak perlu daftar, tidak ada iklan.
        </p>

        <div className="mt-6 relative max-w-xl">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari tool, misalnya: cicilan, json, tim"
            aria-label="Cari tool"
            className="w-full rounded-lg border border-ink bg-bg py-3 pl-10 pr-10 text-base focus:outline-none focus:shadow-[3px_3px_0_rgb(var(--maroon))]"
          />
          {search && (
            <button onClick={() => setSearch("")} aria-label="Hapus pencarian" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink">
              <X size={16} />
            </button>
          )}
        </div>

        <div ref={tabsRef} className="mt-4 flex flex-wrap gap-2 scroll-mt-4" role="tablist" aria-label="Kategori">
          {tabs.map((g) => {
            const active = filter === g.key;
            return (
              <button
                key={g.key}
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(g.key)}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  active ? "border-ink bg-ink text-bg" : "border-line bg-surface hover:border-ink"
                }`}
              >
                {g.label} <span className={active ? "opacity-70" : "text-muted"}>{g.count}</span>
              </button>
            );
          })}
        </div>
      </header>

      <div className="section-pad py-8 space-y-10">
        {sections.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-muted">Tidak ada tool yang cocok dengan &quot;{search}&quot;.</p>
            <button
              onClick={() => {
                setSearch("");
                setFilter("all");
              }}
              className="mt-3 rounded-md border border-ink px-4 py-2 text-sm font-medium hover:bg-ink hover:text-bg transition-colors"
            >
              Tampilkan semua
            </button>
          </div>
        ) : (
          [
            ...(highlight ? [{ key: "new", label: "Baru ditambahkan", desc: "Tool dan game terbaru", items: newTools.slice(0, NEW_HIGHLIGHT) }] : []),
            ...sections,
          ].map((g) => (
            <section key={g.key} aria-labelledby={`g-${g.key}`}>
              <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-line pb-2">
                <h2 id={`g-${g.key}`} className="text-xl font-bold">
                  {g.label}
                </h2>
                <span className="text-sm text-muted">{g.desc}</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {g.items.map((t) => (
                  <ToolCard key={t.href} item={t} isNew={now !== null && isNewTool(t, now)} />
                ))}
              </div>
              {g.key === "new" && newTools.length > NEW_HIGHLIGHT && (
                <button onClick={showAllNew} className="btn-tool mt-3">
                  Lihat lainnya ({newTools.length - NEW_HIGHLIGHT}) <ArrowRight size={15} />
                </button>
              )}
            </section>
          ))
        )}
      </div>
    </main>
  );
}
