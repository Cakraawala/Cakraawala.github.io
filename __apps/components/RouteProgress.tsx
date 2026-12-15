"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Thin maroon bar at the top while navigating between pages.
 * Starts on click of an internal link (instant feedback), finishes when the pathname changes.
 */
export default function RouteProgress() {
  const pathname = usePathname();
  const [progress, setProgress] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimer = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };

  // Start on internal link click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      const norm = (p: string) => p.replace(/\/$/, "");
      if (norm(url.pathname) === norm(location.pathname)) return; // same page / hash link
      stopTimer();
      setProgress(8);
      // ease towards 90% until the route actually changes
      timer.current = setInterval(() => setProgress((p) => (p === null ? p : p + (90 - p) * 0.12)), 120);
      // safety: never hang if the navigation is cancelled
      setTimeout(() => {
        stopTimer();
        setProgress((p) => (p !== null && p < 100 ? null : p));
      }, 10000);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // Finish when the new route renders
  useEffect(() => {
    if (progress === null) return;
    stopTimer();
    setProgress(100);
    const t = setTimeout(() => setProgress(null), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to route changes
  }, [pathname]);

  useEffect(() => stopTimer, []);

  if (progress === null) return null;
  return (
    <div className="fixed inset-x-0 top-0 z-[100] h-[3px] pointer-events-none" aria-hidden="true">
      <div
        className="h-full bg-maroon shadow-[0_0_8px_rgb(var(--maroon))] transition-[width,opacity] duration-200 ease-out"
        style={{ width: `${progress}%`, opacity: progress >= 100 ? 0 : 1 }}
      />
    </div>
  );
}
