"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import ThemeToggle from "./ThemeToggle";
import Decrypt from "./Decrypt";

const links = [
  { label: "[01_STACK]", href: "/#stack", id: "stack" },
  { label: "[02_WORK]", href: "/#work", id: "work" },
  { label: "[03_EXP]", href: "/#experience", id: "experience" },
  { label: "[04_CONTACT]", href: "/#contact", id: "contact" },
  { label: "[TOOLS]", href: "/tools/", id: "tools" },
];

const clockFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

function Clock() {
  // Rendered only on the client to avoid a hydration mismatch
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => setNow(clockFmt.format(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums">{now ?? "--:--:--"} WIB</span>;
}

export default function Navbar() {
  const pathname = usePathname();
  const onTools = pathname.startsWith("/tools");
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  // Highlight the section in view (home page only)
  useEffect(() => {
    if (onTools) return;
    const sections = links
      .map((l) => document.getElementById(l.id))
      .filter((el): el is HTMLElement => el !== null);
    if (!sections.length) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActiveId(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [pathname, onTools]);

  const isActive = (id: string) => (onTools ? id === "tools" : id === activeId);

  return (
    <header className="sticky top-0 z-40 border-b border-ink bg-bg/90 backdrop-blur-sm">
      <div className="section-pad flex h-14 items-center justify-between gap-6 font-mono text-xs">
        <div className="flex items-center gap-5 min-w-0">
          <Link href="/" className="font-bold text-sm whitespace-nowrap" data-decrypt-scope>
            <Decrypt text="CAKRA // DEV" />
          </Link>
          <span className="hidden lg:flex items-center gap-2 text-[11px] text-muted whitespace-nowrap">
            <span className="status-dot" aria-hidden="true" />
            SYSTEM: ONLINE
            <span className="border-l border-grid pl-2">
              <Clock />
            </span>
          </span>
        </div>

        <nav aria-label="Section index" className="hidden md:flex items-center gap-5">
          {links.map((l) => (
            <Link
              key={l.id}
              href={l.href}
              data-decrypt-scope
              className={`relative py-1 transition-colors hover:text-maroon after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:bg-maroon after:origin-left after:transition-transform after:duration-200 hover:after:scale-x-100 ${
                isActive(l.id) ? "text-maroon after:scale-x-100" : "after:scale-x-0"
              }`}
            >
              <Decrypt text={l.label} />
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <ThemeToggle />
        <button
          className="md:hidden font-mono text-xs"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "[CLOSE]" : "[MENU]"}
        </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Section index" className="md:hidden section-pad border-t border-grid py-3 flex flex-col gap-3 font-mono text-xs">
          {links.map((l) => (
            <Link key={l.id} href={l.href} onClick={() => setOpen(false)} className={isActive(l.id) ? "text-maroon" : ""}>
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
