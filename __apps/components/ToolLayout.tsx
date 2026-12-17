"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { TOOLS } from "@/data/tools";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import PlayersBadge from "@/components/PlayersBadge";

interface ToolLayoutProps {
  /** Tool name, e.g. "Calculator" */
  title: string;
  /** One short sentence under the title */
  description?: string;
  /** Breadcrumb category slug, default "tools" */
  category?: string;
  children: React.ReactNode;
}

/**
 * Shared shell for every tool page.
 * Same palette as the home page, but plain and easy to use: no terminal styling here
 * (that look is reserved for the home hero).
 */
export default function ToolLayout({ title: titleProp, description: descProp, category = "tools", children }: ToolLayoutProps) {
  // The registry is the single source for names and descriptions (keeps hub and page in sync).
  const pathname = usePathname();
  const entry = TOOLS.find((t) => pathname.replace(/\/$/, "") === t.href);
  const title = entry?.label ?? titleProp;
  const description = entry?.desc ?? descProp;
  return (
    <main className="min-h-screen flex flex-col">
      <header className="section-pad pt-6 md:pt-8 pb-6 border-b border-ink">
        <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-sm">
          <Link
            href={`/${category}/`}
            className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 font-medium hover:border-ink transition-colors"
          >
            <ArrowLeft size={15} /> Semua tools
          </Link>
          <span className="hidden sm:inline text-muted">/</span>
          <span className="hidden sm:inline text-muted truncate">{title}</span>
        </nav>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-muted">{description}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          {entry && <PlayersBadge item={entry} />}
          <p className="inline-flex items-center gap-1.5 text-xs text-term">
            <ShieldCheck size={14} /> Gratis, tanpa login, diproses di browser kamu.
          </p>
        </div>
      </header>

      {/* Tool body on a plain (grid-free) background so the controls read clearly.
          CSS entrance animation keeps content visible even before JS hydrates. */}
      <div className="flex-1 bg-bg">
        <div className="tool-enter max-w-5xl mx-auto px-5 md:px-10 py-8 md:py-10">{children}</div>
      </div>
    </main>
  );
}
