"use client";
import Link from "next/link";
import { useState } from "react";
import Decrypt from "../Decrypt";
import SectionHead from "./SectionHead";
import { PROJECTS } from "@/data/profile";
import { READY_TOOLS } from "@/data/tools";

export default function Work() {
  const [open, setOpen] = useState<Set<number>>(new Set());
  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  const cols = "md:grid-cols-[4.5rem_minmax(0,1.4fr)_minmax(0,1.3fr)_4.5rem_2rem]";

  return (
    <section id="work" aria-label="Selected tools" className="border-b border-ink">
      <SectionHead num="02" title="Selected Tools" meta={`${PROJECTS.length} of ${READY_TOOLS.length} tools / click to expand`} />

      <div className={`hidden md:grid ${cols} gap-4 section-pad py-3 border-b border-ink font-mono text-[11px] uppercase text-muted`} aria-hidden="true">
        <span>No.</span>
        <span>Project</span>
        <span>Category / Tech</span>
        <span>Year</span>
        <span />
      </div>

      <ul>
        {PROJECTS.map((p, i) => {
          const isOpen = open.has(i);
          const panelId = `project-${i}`;
          return (
            <li key={p.name} className="border-b border-grid last:border-b-0">
              <button
                type="button"
                data-decrypt-scope
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(i)}
                className={`group relative grid w-full grid-cols-[3rem_minmax(0,1fr)_2rem] ${cols} items-center gap-x-4 gap-y-1 section-pad py-4 md:py-5 text-left transition-colors hover:bg-surface before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-maroon before:origin-top before:transition-transform ${
                  isOpen ? "before:scale-y-100" : "before:scale-y-0 hover:before:scale-y-100"
                }`}
              >
                <span className="font-mono text-xs">{String(i + 1).padStart(3, "0")}</span>
                <span className="text-lg md:text-2xl font-bold tracking-tight uppercase">
                  <Decrypt text={p.name} />
                </span>
                <span className="col-start-2 row-start-2 md:col-start-auto md:row-start-auto font-mono text-[11px] uppercase text-muted">
                  {p.category}
                </span>
                <span className="col-start-2 row-start-3 md:col-start-auto md:row-start-auto font-mono text-[11px] md:text-xs text-muted md:text-ink">
                  {p.year}
                </span>
                <span
                  aria-hidden="true"
                  className={`col-start-3 row-start-1 md:col-start-auto md:row-start-auto justify-self-end font-mono text-lg transition-transform duration-300 ${
                    isOpen ? "rotate-45 text-maroon" : ""
                  }`}
                >
                  +
                </span>
              </button>

              {/* grid-rows trick: animates to the content's natural height */}
              <div
                id={panelId}
                className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
              >
                <div className="overflow-hidden">
                  <div className="section-pad pb-6 md:pl-[calc(2.5rem+5.5rem)]">
                    <p className="max-w-2xl text-muted mb-3">{p.desc}</p>
                    <ul className="mb-4 grid gap-1 font-mono text-[11px] uppercase">
                      {p.arch.map((a) => (
                        <li key={a}>
                          <span className="text-maroon">→ </span>
                          {a}
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap gap-2">
                      {p.links.map((l) =>
                        l.href.startsWith("http") ? (
                          <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="btn-zine py-2 px-3 text-[11px]">
                            {l.label} ↗
                          </a>
                        ) : (
                          <Link key={l.label} href={l.href} className="btn-zine py-2 px-3 text-[11px]">
                            {l.label} ↗
                          </Link>
                        )
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="section-pad py-4 border-t border-ink flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] uppercase">
        <span className="text-muted">{`// ${READY_TOOLS.length} tools & games live di hub`}</span>
        <Link href="/tools/" className="hover:text-maroon transition-colors">
          Lihat semua tools →
        </Link>
      </div>
    </section>
  );
}
