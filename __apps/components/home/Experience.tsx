import SectionHead from "./SectionHead";
import { EXPERIENCE } from "@/data/profile";

/** Experience as a dated log: period | role @ org | description + tags. */
export default function Experience() {
  return (
    <section id="experience" aria-label="Experience">
      <SectionHead num="03" title="Experience Log" meta={`Work & education / ${EXPERIENCE.length} entries`} />

      <ol>
        {EXPERIENCE.map((e, i) => (
          <li
            key={`${e.role}-${e.period}`}
            className="group grid grid-cols-1 md:grid-cols-[11rem_minmax(0,1fr)] border-b border-grid last:border-b-ink"
          >
            <div className="section-pad pt-5 md:py-6 md:border-r border-ink font-mono text-[11px] uppercase flex md:flex-col gap-3 md:gap-2">
              <span className="tabular-nums font-bold">{e.period}</span>
              <span
                className={`w-fit border px-1.5 py-0.5 text-[10px] ${
                  e.type === "work" ? "border-ink" : "border-dashed border-muted text-muted"
                }`}
              >
                {e.type === "work" ? "Work" : "Education"}
              </span>
              {i === 0 && (
                <span className="flex items-center gap-1.5 text-term">
                  <span className="status-dot" aria-hidden="true" /> Current
                </span>
              )}
            </div>
            <div className="section-pad py-5 md:py-6 transition-colors group-hover:bg-surface">
              <h3 className="text-lg md:text-xl font-bold tracking-tight">
                {e.role} <span className="font-normal text-muted">@ {e.org}</span>
              </h3>
              <p className="mt-2 max-w-3xl text-muted">{e.desc}</p>
              <ul className="mt-3 flex flex-wrap gap-1.5 font-mono text-[10px] uppercase">
                {e.tags.map((t) => (
                  <li key={t} className="border border-ink px-1.5 py-0.5 transition-colors hover:bg-ink hover:text-bg">
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
