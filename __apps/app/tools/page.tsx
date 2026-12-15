"use client";

import Link from "next/link";
import { useState, useMemo } from "react";
import { X } from "lucide-react";
import Decrypt from "@/components/Decrypt";
import { TOOLS, ALL_TAGS, type Category, type Tag } from "@/data/tools";

type Tab = "all" | Category;

const tabs: { label: string; value: Tab }[] = [
  { label: "01_all", value: "all" },
  { label: "02_tool", value: "tool" },
  { label: "03_game", value: "minigame" },
];

// Stable index per tool (position in the registry), shown as #01, #02, ...
const indexOf = new Map(TOOLS.map((t, i) => [t.href, String(i + 1).padStart(2, "0")]));

export default function ToolsPage() {
  const [active, setActive] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [selectedTags, setSelectedTags] = useState<Tag[]>([]);

  const toggleTag = (tag: Tag) =>
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));

  const clearFilters = () => {
    setSearch("");
    setSelectedTags([]);
    setActive("all");
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return TOOLS.filter((item) => {
      const matchCat = active === "all" || item.category === active;
      const matchSearch =
        q === "" ||
        item.label.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.tags.some((t) => t.includes(q));
      const matchTags = selectedTags.length === 0 || selectedTags.some((t) => item.tags.includes(t));
      return matchCat && matchSearch && matchTags;
    });
  }, [active, search, selectedTags]);

  const hasFilter = search !== "" || selectedTags.length > 0 || active !== "all";
  const readyCount = TOOLS.filter((i) => i.status === "ready").length;

  return (
    <main className="min-h-screen">
      {/* Header */}
      <header className="section-pad pt-10 md:pt-14 pb-8 border-b border-ink">
        <div className="mb-6 flex items-center justify-between gap-4 font-mono text-[11px] uppercase text-muted">
          <span>{"cakra.dev // tools_index"}</span>
          <span className="hidden sm:inline tabular-nums">
            {`${readyCount} ready // ${TOOLS.length - readyCount} in progress`}
          </span>
        </div>
        <p className="font-mono text-xs text-maroon mb-3">&gt; ls ./tools</p>
        <h1 data-decrypt-scope className="mb-3 text-4xl md:text-6xl font-bold uppercase tracking-tight leading-none">
          <Decrypt text="Tools & Games" auto />
          <span className="term-cursor" />
        </h1>
        <p className="max-w-lg text-muted">Kumpulan tools ringan dan mini-games. Semua jalan 100% di browser, tanpa backend.</p>
      </header>

      {/* Controls */}
      <div className="section-pad py-5 border-b border-ink space-y-4 bg-surface">
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-maroon pointer-events-none">&gt;</span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="search --name --desc --tag ..."
            aria-label="Cari tool"
            className="w-full bg-bg border border-ink pl-8 pr-10 py-2.5 text-sm font-mono focus:outline-none focus:shadow-[3px_3px_0_#8B1E1E] transition-shadow placeholder:text-muted/60"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-maroon transition-colors"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setActive(tab.value)}
              className={`px-3 py-1.5 text-xs font-mono uppercase border border-ink transition-colors ${
                active === tab.value ? "bg-ink text-bg" : "bg-bg hover:bg-ink hover:text-bg"
              }`}
            >
              [{tab.label}]
              <span className="ml-1.5 opacity-60 tabular-nums">
                {tab.value === "all" ? TOOLS.length : TOOLS.filter((i) => i.category === tab.value).length}
              </span>
            </button>
          ))}
          {hasFilter && (
            <button
              onClick={clearFilters}
              className="ml-auto flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono uppercase border border-maroon text-maroon hover:bg-maroon hover:text-bg transition-colors"
            >
              <X size={11} /> reset
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ALL_TAGS.map((tag) => {
            const isActive = selectedTags.includes(tag);
            return (
              <button
                key={tag}
                onClick={() => toggleTag(tag)}
                aria-pressed={isActive}
                className={`px-2 py-0.5 text-[11px] font-mono border transition-colors ${
                  isActive ? "bg-maroon border-maroon text-bg" : "border-line text-muted hover:border-ink hover:text-ink"
                }`}
              >
                #{tag}
              </button>
            );
          })}
        </div>

        {hasFilter && (
          <p className="text-xs text-muted font-mono">
            <span className="text-maroon tabular-nums">{filtered.length}</span> / {TOOLS.length} results
          </p>
        )}
      </div>

      {/* Grid: gap-px over ink draws the 1px cell lines */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 font-mono border-b border-ink">
          <p className="text-muted text-sm">
            <span className="text-maroon">error:</span> tidak ada tool yang cocok.
          </p>
          <button onClick={clearFilters} className="mt-3 text-xs hover:text-maroon underline underline-offset-4">
            &gt; reset filter
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-ink border-b border-ink">
          {filtered.map((item) => {
            const Icon = item.icon;
            const ready = item.status === "ready";
            return (
              <Link
                key={item.href}
                href={ready ? item.href : "#"}
                aria-disabled={!ready}
                data-decrypt-scope
                className={`group relative bg-bg p-5 flex flex-col gap-3 transition-colors before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-maroon before:origin-top before:scale-y-0 before:transition-transform ${
                  ready ? "hover:bg-surface hover:before:scale-y-100" : "pointer-events-none text-muted"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] uppercase">
                  <span className="text-muted tabular-nums">
                    #{indexOf.get(item.href)}
                    {item.category === "minigame" && <span className="ml-2 border border-dashed border-muted px-1">game</span>}
                  </span>
                  {ready ? (
                    <span className="flex items-center gap-1.5 text-term">
                      <span className="status-dot" aria-hidden="true" />
                      ready
                    </span>
                  ) : (
                    <span>[soon]</span>
                  )}
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 border border-ink flex items-center justify-center flex-shrink-0 transition-colors group-hover:bg-ink group-hover:text-bg">
                    <Icon size={17} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="font-mono uppercase text-sm font-bold tracking-tight mb-1 group-hover:text-maroon transition-colors">
                      {ready ? <Decrypt text={item.label} /> : item.label}
                    </h2>
                    <p className="text-muted text-xs leading-relaxed">{item.desc}</p>
                  </div>
                </div>

                <div className="flex items-end justify-between gap-2 mt-auto pt-1">
                  <div className="flex flex-wrap gap-1">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className={`text-[9px] font-mono px-1.5 py-0.5 border ${
                          selectedTags.includes(tag) ? "text-maroon border-maroon" : "text-muted border-line"
                        }`}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  {ready && (
                    <span className="font-mono text-[10px] text-muted group-hover:text-maroon transition-colors whitespace-nowrap">
                      open →
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
