"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import Decrypt from "../Decrypt";
import { PROFILE } from "@/data/profile";
import { READY_TOOLS } from "@/data/tools";

const IMG_W = 720;
const IMG_H = 899;
const pad4 = (n: number) => String(Math.max(0, Math.round(n))).padStart(4, "0");

export default function Hero() {
  const [cursor, setCursor] = useState<string | null>(null);

  const onMove = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setCursor(`${pad4(((e.clientX - r.left) / r.width) * IMG_W)} ${pad4(((e.clientY - r.top) / r.height) * IMG_H)}`);
  };

  const summary = [
    ["Location", PROFILE.location],
    ["Focus", PROFILE.focus],
    ["Role", PROFILE.currentRole],
    ["Active", `${PROFILE.activeSince} - ${new Date().getFullYear()}`],
  ];

  return (
    <section id="top" className="grid grid-cols-1 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] border-b border-ink">
      {/* Left 60%: headline */}
      <div className="section-pad flex flex-col py-12 md:py-20 border-b md:border-b-0 md:border-r border-ink">
        <p className="label-mono mb-5">{"// 00_INDEX - "}{PROFILE.role}</p>

        <h1
          aria-label="Engineering systems and web architecture"
          className="mb-8 font-bold uppercase leading-[0.95] tracking-[-0.03em] text-[clamp(1.9rem,10.5vw,2.6rem)] md:text-[clamp(2.6rem,6.2vw,5.4rem)]"
        >
          {["ENGINEERING", "SYSTEMS &", "WEB"].map((line, i) => (
            <span key={line} className="block whitespace-nowrap" data-decrypt-scope>
              <Decrypt text={line} auto delay={150 + i * 160} duration={700} />
            </span>
          ))}
          <span className="block whitespace-nowrap" data-decrypt-scope>
            <Decrypt text="ARCHITECTURE" auto delay={630} duration={700} />
            <span className="text-maroon">.</span>
          </span>
        </h1>

        <p className="mb-9 max-w-xl text-muted text-base md:text-lg leading-relaxed">
          Saya {PROFILE.name} - membangun aplikasi web yang cepat, rapi, dan bisa dirawat. Laravel &amp; PHP di
          backend, React &amp; Next.js di frontend, SQL dan NoSQL di bawahnya.
        </p>

        <div className="flex flex-wrap gap-3">
          <a href="#work" className="btn-zine-solid">View_Work →</a>
          <Link href="/tools/" className="btn-zine">Open_Tools ↗</Link>
        </div>

        <div className="mt-12 md:mt-auto pt-0 md:pt-12">
          <div className="flex flex-wrap border-t border-ink font-mono text-[11px] uppercase text-muted">
            {["3+ yrs", "10+ projects", `${READY_TOOLS.length} tools shipped`].map((s) => (
              <span key={s} className="pt-3 pr-4 mr-4 border-r border-grid last:border-r-0">{s}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Right 40%: photo + summary */}
      <aside aria-label="Profil singkat" className="section-pad py-8 md:py-10 flex flex-col gap-6">
        <figure
          onMouseMove={onMove}
          onMouseLeave={() => setCursor(null)}
          className="group relative aspect-[4/5] overflow-hidden border border-ink bg-ink cursor-crosshair"
        >
          <Image
            src="/images/me.webp"
            alt={`Foto ${PROFILE.name}`}
            fill
            priority
            sizes="(min-width: 768px) 40vw, 100vw"
            className="object-cover object-[50%_38%] scale-[1.45] origin-[50%_46%] grayscale contrast-[1.28] brightness-105 transition-transform duration-700 group-hover:scale-[1.52]"
          />
          {/* crosshair ticks */}
          {["top-1/4 left-1/4", "top-1/4 right-1/4", "bottom-1/4 left-1/4", "bottom-1/4 right-1/4"].map((pos) => (
            <span
              key={pos}
              aria-hidden="true"
              className={`absolute ${pos} h-3.5 w-3.5 before:absolute before:left-1/2 before:inset-y-0 before:w-px before:bg-bg/75 after:absolute after:top-1/2 after:inset-x-0 after:h-px after:bg-bg/75`}
            />
          ))}
          <span className="absolute top-0 left-0 bg-ink text-bg font-mono text-[10px] px-1.5 py-0.5">X:0000 Y:0000</span>
          <span className="absolute top-0 right-0 bg-ink text-bg font-mono text-[10px] px-1.5 py-0.5">{IMG_W}×{IMG_H}</span>
          <span className="absolute bottom-0 left-0 bg-ink text-bg font-mono text-[10px] px-1.5 py-0.5 tabular-nums">
            CURSOR: {cursor ?? "---- ----"}
          </span>
          <span className="absolute bottom-0 right-0 bg-maroon text-bg font-mono text-[10px] px-1.5 py-0.5">IMG_01.WEBP</span>
        </figure>

        <dl className="border border-ink bg-bg font-mono text-xs uppercase">
          {summary.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[6.5rem_1fr] border-b border-grid last:border-b-0">
              <dt className="px-3 py-2.5 text-muted border-r border-grid">{k}</dt>
              <dd className="px-3 py-2.5 font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </aside>
    </section>
  );
}
