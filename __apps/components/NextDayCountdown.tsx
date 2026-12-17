"use client";
import { useEffect, useState } from "react";
import { msToNextDay } from "@/lib/harian";

/** "Kuis berikutnya dalam 5 jam 12 menit" - counts down to the next WIB midnight. */
export default function NextDayCountdown({ label, className = "" }: { label: string; className?: string }) {
  const [ms, setMs] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setMs(msToNextDay());
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);
  if (ms === null) return null;
  const min = Math.ceil(ms / 60_000);
  const h = Math.floor(min / 60);
  const m = min % 60;
  return (
    <p className={className}>
      {label} {h > 0 ? `${h} jam ` : ""}
      {m} menit (pukul 00.00 WIB)
    </p>
  );
}
