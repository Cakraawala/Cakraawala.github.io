"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

/**
 * Layar penuh untuk game layar bagi. Lewat portal karena wrapper halaman memakai transform
 * (fixed di dalamnya tidak menempel ke layar). Fullscreen diminta kalau browser mendukung.
 */
export default function Arena({ children, onExit, className = "" }: { children: React.ReactNode; onExit: () => void; className?: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);
  if (!ready) return null;
  return createPortal(
    <div className={`fixed inset-0 z-[70] flex select-none flex-col overflow-hidden bg-bg text-ink ${className}`} style={{ touchAction: "none" }}>
      {children}
      <button onClick={onExit} className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full border border-line bg-surface p-2 text-muted hover:text-ink" aria-label="Keluar">
        <X size={18} />
      </button>
    </div>,
    document.body,
  );
}

/** Hitung mundur 3-2-1 sebelum mulai. */
export function useStartCountdown(onGo: () => void) {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    if (n === null) return;
    if (n === 0) {
      setN(null);
      onGo();
      return;
    }
    const t = setTimeout(() => setN(n - 1), 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  return { count: n, start: () => setN(3) };
}

// shade 500 tetap di dua mode; teks gelap di atasnya
export const ZONE_BG = ["bg-sky-500", "bg-rose-500", "bg-emerald-500", "bg-amber-500"];
export const ZONE_NAME = ["Biru", "Merah", "Hijau", "Kuning"];

/** Susunan zona: pemain yang duduk di seberang (baris atas) layarnya diputar 180 derajat. */
export function zoneLayout(n: number): { grid: string; cells: { area: string; flip: boolean }[] } {
  if (n === 2) return { grid: "grid-rows-2", cells: [{ area: "", flip: true }, { area: "", flip: false }] };
  if (n === 3)
    return {
      grid: "grid-cols-2 grid-rows-2",
      cells: [
        { area: "col-span-2", flip: true },
        { area: "", flip: false },
        { area: "", flip: false },
      ],
    };
  return { grid: "grid-cols-2 grid-rows-2", cells: [0, 1, 2, 3].map((i) => ({ area: "", flip: i < 2 })) };
}
