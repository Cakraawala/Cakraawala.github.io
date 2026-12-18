"use client";
import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import Arena, { useStartCountdown } from "@/components/Arena";
import { capSpeed, hitMallet, inGoal, type Body } from "@/lib/arcade";
import { beep, buzz, unlockAudio } from "@/lib/sound";

const TARGET = 7;

export default function HokiMejaPage() {
  const [open, setOpen] = useState(false);
  return (
    <ToolLayout title="Hoki Meja">
      <div className="mx-auto max-w-xl space-y-4 rounded-xl border border-line bg-surface p-5">
        <p className="text-sm text-muted">
          Untuk dua orang di satu HP atau tablet. Taruh perangkat datar di antara kalian. Geser pemukul di separuh layarmu, pantulkan puck ke gawang lawan. Yang duluan {TARGET} gol menang.
        </p>
        <button onClick={() => setOpen(true)} className="btn-tool-solid w-full py-3.5">
          Mulai
        </button>
      </div>
      {open && (
        <Arena onExit={() => setOpen(false)}>
          <Rink />
        </Arena>
      )}
    </ToolLayout>
  );
}

function Rink() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState([0, 0]); // [atas, bawah]
  const [over, setOver] = useState(false);
  const running = useRef(false);
  const scoreRef = useRef([0, 0]);
  const g = useRef({
    W: 0,
    H: 0,
    puck: { x: 0, y: 0, vx: 0, vy: 0, r: 0 } as Body,
    mallets: [0, 1].map(() => ({ x: 0, y: 0, vx: 0, vy: 0, r: 0 }) as Body),
    target: [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ],
    owner: new Map<number, number>(),
    pause: 0,
  });

  const place = (toward: 0 | 1 | null) => {
    const s = g.current;
    const { W, H } = s;
    s.puck = { x: W / 2, y: toward === null ? H / 2 : toward === 0 ? H * 0.3 : H * 0.7, vx: 0, vy: 0, r: W * 0.045 };
    s.mallets.forEach((m, i) => {
      m.r = W * 0.08;
      m.x = W / 2;
      m.y = i === 0 ? H * 0.12 : H * 0.88;
      m.vx = m.vy = 0;
      s.target[i] = { x: m.x, y: m.y };
    });
    s.pause = 0.5;
  };
  const cd = useStartCountdown(() => {
    running.current = true;
  });
  const restart = () => {
    unlockAudio();
    scoreRef.current = [0, 0];
    setScore([0, 0]);
    setOver(false);
    running.current = false;
    place(null);
    cd.start();
  };

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const ink = getComputedStyle(el).color;
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      g.current.W = el.clientWidth;
      g.current.H = el.clientHeight;
      el.width = el.clientWidth * dpr;
      el.height = el.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      place(null);
    };
    fit();
    restart();
    window.addEventListener("resize", fit);
    let last = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.025, (now - last) / 1000);
      last = now;
      const s = g.current;
      const { W, H, puck } = s;
      const goalW = W * 0.38;

      // pemukul mengikuti jari, kecepatannya dihitung dari perpindahan
      s.mallets.forEach((m, i) => {
        const t = s.target[i];
        const nx = Math.max(m.r, Math.min(W - m.r, t.x));
        const ny = i === 0 ? Math.max(m.r, Math.min(H / 2 - m.r, t.y)) : Math.max(H / 2 + m.r, Math.min(H - m.r, t.y));
        m.vx = dt ? (nx - m.x) / dt : 0;
        m.vy = dt ? (ny - m.y) / dt : 0;
        m.x = nx;
        m.y = ny;
      });

      if (running.current) {
        if (s.pause > 0) s.pause -= dt;
        else {
          // beberapa langkah kecil supaya puck cepat tidak menembus pemukul
          const steps = 4;
          for (let k = 0; k < steps; k++) {
            puck.x += (puck.vx * dt) / steps;
            puck.y += (puck.vy * dt) / steps;
            for (const m of s.mallets) if (hitMallet(puck, m)) beep(500, 30);
            if (puck.x < puck.r) {
              puck.x = puck.r;
              puck.vx = Math.abs(puck.vx) * 0.9;
            }
            if (puck.x > W - puck.r) {
              puck.x = W - puck.r;
              puck.vx = -Math.abs(puck.vx) * 0.9;
            }
            const scored = puck.y < -puck.r ? 1 : puck.y > H + puck.r ? 0 : -1;
            if (scored >= 0) {
              const next = scoreRef.current.map((v, i) => (i === scored ? v + 1 : v));
              scoreRef.current = next;
              setScore(next);
              buzz(150);
              beep(330, 250, "square", 0.15);
              if (next[scored] >= TARGET) {
                running.current = false;
                setOver(true);
              }
              place(scored === 1 ? 0 : 1);
              break;
            }
            if (puck.y < puck.r && !inGoal(puck.x, W, goalW)) {
              puck.y = puck.r;
              puck.vy = Math.abs(puck.vy) * 0.9;
            }
            if (puck.y > H - puck.r && !inGoal(puck.x, W, goalW)) {
              puck.y = H - puck.r;
              puck.vy = -Math.abs(puck.vy) * 0.9;
            }
          }
          const f = Math.pow(0.6, dt); // gesekan
          puck.vx *= f;
          puck.vy *= f;
          capSpeed(puck, H * 2.4);
        }
      }

      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, H / 2);
      ctx.lineTo(W, H / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, W * 0.15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 6;
      for (const y of [1, H - 1]) {
        ctx.beginPath();
        ctx.moveTo(W / 2 - goalW / 2, y);
        ctx.lineTo(W / 2 + goalW / 2, y);
        ctx.stroke();
      }
      for (const m of s.mallets) {
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(puck.x, puck.y, puck.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.4;
      ctx.fill();
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const point = (e: React.PointerEvent, isDown: boolean) => {
    const rect = canvas.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const s = g.current;
    if (isDown) s.owner.set(e.pointerId, y < rect.height / 2 ? 0 : 1);
    const who = s.owner.get(e.pointerId);
    if (who === undefined) return;
    s.target[who] = { x, y };
  };

  return (
    <div className="relative h-full w-full">
      <canvas
        ref={canvas}
        onPointerDown={(e) => point(e, true)}
        onPointerMove={(e) => point(e, false)}
        onPointerUp={(e) => g.current.owner.delete(e.pointerId)}
        onPointerCancel={(e) => g.current.owner.delete(e.pointerId)}
        className="h-full w-full text-ink"
      />
      <div className="pointer-events-none absolute left-4 top-1/2 flex -translate-y-1/2 flex-col gap-6 text-4xl font-bold tabular-nums">
        <span className="rotate-180 opacity-60">{score[0]}</span>
        <span className="opacity-60">{score[1]}</span>
      </div>
      {cd.count !== null && <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-7xl font-bold">{cd.count}</p>}
      {over && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-bg/80">
          <p className={`text-3xl font-bold ${score[0] >= TARGET ? "rotate-180" : ""}`}>MENANG</p>
          <button onClick={restart} className="btn-tool-solid px-5 py-3">
            <RotateCcw size={16} /> Lagi
          </button>
        </div>
      )}
    </div>
  );
}
