"use client";
import { useEffect, useRef, useState } from "react";
import { Pointer, RotateCcw } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import Arena, { ZONE_BG, ZONE_NAME, useStartCountdown, zoneLayout } from "@/components/Arena";
import { pill } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { beep, buzz, unlockAudio } from "@/lib/sound";

type Phase = "count" | "go" | "over";

export default function AduTapPage() {
  const [n, setN] = useLocalStorage("tap-players", 2);
  const [secs, setSecs] = useLocalStorage("tap-secs", 10);
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>("count");
  const [counts, setCounts] = useState<number[]>([]);
  const [left, setLeft] = useState(0);
  const endAt = useRef(0);
  const cd = useStartCountdown(() => {
    endAt.current = Date.now() + secs * 1000;
    setLeft(secs * 1000);
    setPhase("go");
    beep(880, 200);
  });

  useEffect(() => {
    if (phase !== "go") return;
    const id = setInterval(() => {
      const ms = endAt.current - Date.now();
      if (ms <= 0) {
        clearInterval(id);
        setLeft(0);
        setPhase("over");
        beep(440, 500, "square", 0.2);
        buzz(300);
      } else setLeft(ms);
    }, 50);
    return () => clearInterval(id);
  }, [phase]);

  const play = () => {
    unlockAudio();
    setCounts(Array(n).fill(0));
    setPhase("count");
    cd.start();
  };
  const tap = (i: number) => {
    if (phase !== "go") return;
    setCounts((c) => c.map((v, j) => (j === i ? v + 1 : v)));
  };
  const max = Math.max(0, ...counts);
  const layout = zoneLayout(n);

  return (
    <ToolLayout title="Adu Tap">
      <div className="mx-auto max-w-xl space-y-5 rounded-xl border border-line bg-surface p-5">
        <div className="space-y-2">
          <p className="text-sm font-medium">Jumlah pemain</p>
          <div className="flex flex-wrap gap-2">
            {[2, 3, 4].map((k) => (
              <button key={k} onClick={() => setN(k)} className={pill(n === k)}>
                {k} orang
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium">Durasi</p>
          <div className="flex flex-wrap gap-2">
            {[5, 10, 15].map((k) => (
              <button key={k} onClick={() => setSecs(k)} className={pill(secs === k)}>
                {k} detik
              </button>
            ))}
          </div>
        </div>
        <p className="text-sm text-muted">Taruh HP di meja. Tiap orang dapat satu bagian layar berwarna. Setelah hitungan mundur, ketuk bagianmu secepat mungkin.</p>
        <button
          onClick={() => {
            setOpen(true);
            play();
          }}
          className="btn-tool-solid w-full py-3.5"
        >
          <Pointer size={16} /> Mulai
        </button>
      </div>

      {open && (
        <Arena onExit={() => setOpen(false)}>
          <div className={`grid h-full w-full gap-1 bg-neutral-950 ${layout.grid}`}>
            {layout.cells.slice(0, n).map((c, i) => (
              <button key={i} onPointerDown={() => tap(i)} className={`relative flex items-center justify-center ${ZONE_BG[i]} ${c.area} text-neutral-950`}>
                <div className={`flex flex-col items-center gap-1 ${c.flip ? "rotate-180" : ""}`}>
                  <span className="text-sm font-semibold uppercase tracking-wide opacity-70">{ZONE_NAME[i]}</span>
                  {phase === "count" && <span className="text-6xl font-bold">{cd.count ?? ""}</span>}
                  {phase === "go" && (
                    <>
                      <span className="text-6xl font-bold tabular-nums">{counts[i]}</span>
                      <span className="text-sm tabular-nums opacity-70">{(left / 1000).toFixed(1)} dtk</span>
                    </>
                  )}
                  {phase === "over" && (
                    <>
                      <span className="text-6xl font-bold tabular-nums">{counts[i]}</span>
                      <span className="text-lg font-semibold">{counts[i] === max ? (counts.filter((x) => x === max).length > 1 ? "SERI" : "MENANG") : ""}</span>
                    </>
                  )}
                </div>
              </button>
            ))}
          </div>
          {phase === "over" && (
            <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
              <button onClick={play} className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-5 py-3 font-semibold text-neutral-50">
                <RotateCcw size={16} /> Lagi
              </button>
            </div>
          )}
        </Arena>
      )}
    </ToolLayout>
  );
}
