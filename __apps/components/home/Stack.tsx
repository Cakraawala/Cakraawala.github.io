"use client";
import { useEffect, useRef, useState } from "react";
import SectionHead from "./SectionHead";
import { STACK, type Skill } from "@/data/profile";

const SEGMENTS = 10;

/** Segmented proficiency bar: 10 blocks, fills in when scrolled into view. */
function SkillBar({ skill, show, delay }: { skill: Skill & { level: number }; show: boolean; delay: number }) {
  const filled = Math.round(skill.level / 10);
  return (
    <li className="group">
      <div className="mb-1.5 flex items-baseline justify-between font-mono text-[11px] uppercase">
        <span className="group-hover:text-maroon transition-colors">{skill.name}</span>
        <span className="tabular-nums text-muted">{skill.level}</span>
      </div>
      <div className="grid grid-cols-10 gap-[3px]" role="meter" aria-valuenow={skill.level} aria-valuemin={0} aria-valuemax={100} aria-label={skill.name}>
        {Array.from({ length: SEGMENTS }).map((_, i) => (
          <span
            key={i}
            className={`h-2.5 border border-ink transition-colors duration-300 ${show && i < filled ? "bg-ink group-hover:bg-maroon group-hover:border-maroon" : "bg-transparent"
              }`}
            style={{ transitionDelay: show ? `${delay + i * 40}ms` : "0ms" }}
          />
        ))}
      </div>
    </li>
  );
}

export default function Stack() {
  const ref = useRef<HTMLDivElement>(null);
  // Fill the bars once the grid scrolls into view (plain IntersectionObserver, no animation library)
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -80px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [inView]);

  // Average of rated skills per module, for the overview chart
  const overview = STACK.map((m) => {
    const rated = m.skills.filter((s) => s.level !== undefined);
    const avg = rated.length ? Math.round(rated.reduce((a, s) => a + (s.level ?? 0), 0) / rated.length) : null;
    return { id: m.id, title: m.title, avg, count: m.skills.length };
  });

  return (
    <section id="stack" aria-label="Tech stack">
      <SectionHead num="01" title="System Specification" meta={`Tools & tech stack / ${STACK.length} modules`} />

      {/* gap-px over an ink background draws the 1px grid lines between cells */}
      <div ref={ref} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-ink border-b border-ink">
        {STACK.map((m, mi) => {
          const bars = m.skills.filter((s): s is Skill & { level: number } => s.level !== undefined);
          const tags = m.skills.filter((s) => s.level === undefined);
          return (
            <article key={m.id} className="bg-bg hover:bg-surface transition-colors section-pad py-6 flex flex-col gap-5">
              <header className="flex justify-between gap-2 border-b border-dashed border-muted pb-2.5 font-mono text-[11px] uppercase">
                <span className="font-bold text-maroon">{m.id}</span>
                <span>{m.title}</span>
              </header>

              {bars.length > 0 && (
                <ul className="space-y-3.5">
                  {bars.map((s, i) => (
                    <SkillBar key={s.name} skill={s} show={inView} delay={mi * 120 + i * 60} />
                  ))}
                </ul>
              )}

              {tags.length > 0 && (
                <ul className="flex flex-wrap gap-1.5 font-mono text-[11px] uppercase">
                  {tags.map((s) => (
                    <li
                      key={s.name}
                      className={`border px-2 py-1 cursor-default transition-colors hover:bg-ink hover:text-bg ${s.note === "learning" ? "border-dashed border-muted text-muted" : "border-ink"
                        }`}
                    >
                      {s.name}
                      {s.note && <span className="ml-1.5 text-[10px] text-muted">{s.note}</span>}
                    </li>
                  ))}
                </ul>
              )}

              <p className="mt-auto text-sm text-muted">{m.summary}</p>
            </article>
          );
        })}

        {/* Overview chart cell */}
        <article className="bg-ink text-bg section-pad py-6 flex flex-col gap-4">
          <header className="flex justify-between gap-2 border-b border-dashed border-bg/40 pb-2.5 font-mono text-[11px] uppercase">
            <span className="font-bold">SYS.ALL</span>
            <span>Avg proficiency</span>
          </header>
          <ul className="space-y-3 font-mono text-[11px] uppercase">
            {overview.map((o, i) => (
              <li key={o.id}>
                <div className="mb-1 flex justify-between gap-2">
                  <span className="truncate">{o.title}</span>
                  <span className="tabular-nums opacity-70">{o.avg ?? "--"}</span>
                </div>
                <div className="h-1.5 bg-bg/15">
                  <div
                    className="h-full bg-bg transition-[width] duration-700 ease-out"
                    style={{ width: inView && o.avg ? `${o.avg}%` : "0%", transitionDelay: `${300 + i * 80}ms` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-auto font-mono text-[10px] uppercase opacity-60 leading-relaxed">
            {/* {"// Self-rated 0-100. Tag tanpa bar = belum ada rating."} */}
          </p>
        </article>
      </div>
    </section>
  );
}
