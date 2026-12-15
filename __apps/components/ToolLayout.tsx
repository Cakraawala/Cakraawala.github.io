"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";
import Decrypt from "./Decrypt";

interface ToolLayoutProps {
  /** Label tool, e.g. "Calculator" */
  title: string;
  /** Short description shown below title */
  description?: string;
  /** Breadcrumb category slug, default "tools" */
  category?: string;
  children: React.ReactNode;
}

/**
 * Shared shell for every tool page - light "zine terminal" theme:
 * ink-ruled header, mono breadcrumb, maroon accents. The paper grid comes from <body>.
 */
export default function ToolLayout({ title, description, category = "tools", children }: ToolLayoutProps) {
  const pathname = usePathname();
  const slug = pathname.split("/").filter(Boolean).pop() ?? category;

  return (
    <main className="min-h-screen">
      {/* Breadcrumb bar */}
      <div className="section-pad flex items-center justify-between gap-4 h-11 border-b border-ink font-mono text-[11px] uppercase">
        <Link href={`/${category}/`} className="group inline-flex items-center gap-2 hover:text-maroon transition-colors">
          <ArrowLeft size={13} className="group-hover:-translate-x-1 transition-transform" />
          cd ../{category}
        </Link>
        <span className="hidden sm:block text-muted truncate">
          {`cakra.dev // ${category} // `}<span className="text-ink">{slug}</span>
        </span>
      </div>

      {/* Header */}
      <header className="section-pad pt-8 md:pt-10 pb-7 border-b border-ink">
        <p className="font-mono text-xs text-maroon mb-3">&gt; ./{category}/{slug}</p>
        <h1 data-decrypt-scope className="mb-3 text-3xl md:text-5xl font-bold uppercase tracking-tight leading-none">
          <Decrypt text={title} auto />
          <span className="term-cursor" />
        </h1>
        {description && <p className="max-w-xl text-muted">{description}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase">
          <span className="flex items-center gap-1.5 border border-ink px-2 py-0.5 text-term">
            <span className="status-dot" aria-hidden="true" />
            status: ready
          </span>
          <span className="text-muted">runs 100% in your browser</span>
        </div>
      </header>

      {/* Tool content */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        className="max-w-5xl mx-auto px-5 md:px-10 py-10 md:py-12"
      >
        {children}
      </motion.div>
    </main>
  );
}
