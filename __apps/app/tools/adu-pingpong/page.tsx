"use client";
import { useEffect, useRef, useState } from "react";
import { Bot, RotateCcw, Users } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import Arena, { useStartCountdown } from "@/components/Arena";
import { pill } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { paddleBounce } from "@/lib/arcade";
import { beep, unlockAudio } from "@/lib/sound";

type Mode = "2p" | "cpu";
type Level = "mudah" | "sedang" | "sulit";
const TARGET = 7;
const AI_SPEED: Record<Level, number> = { mudah: 0.45, sedang: 0.75, sulit: 1.1 }; // lebar layar per detik
const AI_ERR: Record<Level, number> = { mudah: 0.35, sedang: 0.18, sulit: 0.06 };

export default function AduPingpongPage() {
  const [mode, setMode] = useLocalStorage<Mode>("pong-mode", "cpu");
  const [level, setLevel] = useLocalStorage<Level>("pong-level", "sedang");
  const [open, setOpen] = useState(false);

  return (
    <ToolLayout title="Adu Pingpong">
      <div className="mx-auto max-w-xl space-y-5 rounded-xl border border-line bg-surface p-5">
        <div className="space-y-2">
          <p className="text-sm font-medium">Lawan</p>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setMode("cpu")} className={pill(mode === "cpu")}>
              <Bot size={14} className="mr-1 inline" /> Komputer
            </button>
            <button onClick={() => setMode("2p")} className={pill(mode === "2p")}>
              <Users size={14} className="mr-1 inline" /> Teman di HP yang sama
            </button>
          </div>
        </div>
        {mode === "cpu" && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Level komputer</p>
            <div className="flex flex-wrap gap-2">
              {(["mudah", "sedang", "sulit"] as const).map((l) => (
                <button key={l} onClick={() => setLevel(l)} className={pill(level === l)}>
                  {l[0].toUpperCase() + l.slice(1)}
                </button>
              ))}
            </div>
          </div>
        )}
        <p className="text-sm text-muted">
          Geser jari di bagian layarmu untuk menggerakkan bet. {mode === "2p" ? "HP ditaruh datar di antara dua orang, masing-masing pegang separuh layar." : "Kamu di bawah, komputer di atas."} Yang duluan {TARGET} poin menang.
        </p>
        <button onClick={() => setOpen(true)} className="btn-tool-solid w-full py-3.5">
          Mulai
        </button>
      </div>
      {open && (
        <Arena onExit={() => setOpen(false)}>
          <Game mode={mode} level={level} />
        </Arena>
      )}
    </ToolLayout>
  );
}

function Game({ mode, level }: { mode: Mode; level: Level }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState([0, 0]); // [atas, bawah]
  const [over, setOver] = useState(false);
  const running = useRef(false);
  const st = useRef({ W: 0, H: 0, ball: { x: 0, y: 0, vx: 0, vy: 0 }, pad: [0.5, 0.5], speed: 0, pause: 0, aiTarget: 0.5, aiErr: 0 });
  const scoreRef = useRef([0, 0]);
  const cd = useStartCountdown(() => {
    serve(1);
    running.current = true;
  });

  const serve = (toward: 0 | 1) => {
    const s = st.current;
    s.speed = s.H * 0.55;
    s.ball = { x: s.W / 2, y: s.H / 2, vx: 0, vy: 0 };
    const ang = (Math.random() - 0.5) * 0.8;
    s.ball.vx = s.speed * Math.sin(ang);
    s.ball.vy = (toward === 1 ? 1 : -1) * s.speed * Math.cos(ang);
    s.pause = 0.6;
  };
  const restart = () => {
    scoreRef.current = [0, 0];
    setScore([0, 0]);
    setOver(false);
    running.current = false;
    unlockAudio();
    cd.start();
  };

  useEffect(() => {
    restart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const ink = getComputedStyle(el).color;
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      const s = st.current;
      s.W = el.clientWidth;
      s.H = el.clientHeight;
      el.width = s.W * dpr;
      el.height = s.H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    window.addEventListener("resize", fit);
    let last = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const s = st.current;
      const { W, H } = s;
      const pw = W * 0.24;
      const ph = 12;
      const yTop = 46;
      const yBot = H - 46;
      const r = Math.max(7, W * 0.022);
      const b = s.ball;

      if (running.current) {
        // komputer
        if (mode === "cpu") {
          // ikuti bola dengan meleset sedikit; meleset baru dipilih tiap bola berbalik arah
          if (b.vy < 0) s.aiTarget = b.x / W + s.aiErr;
          else {
            s.aiTarget = 0.5;
            s.aiErr = (Math.random() - 0.5) * AI_ERR[level];
          }
          const d = s.aiTarget - s.pad[0];
          const step = AI_SPEED[level] * dt;
          s.pad[0] += Math.max(-step, Math.min(step, d));
        }
        if (s.pause > 0) s.pause -= dt;
        else {
          const py = b.y;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.x < r) {
            b.x = r;
            b.vx = Math.abs(b.vx);
          }
          if (b.x > W - r) {
            b.x = W - r;
            b.vx = -Math.abs(b.vx);
          }
          const px = [s.pad[0] * W, s.pad[1] * W];
          if (b.vy > 0 && py + r <= yBot && b.y + r >= yBot && Math.abs(b.x - px[1]) <= pw / 2 + r) {
            s.speed = Math.min(s.speed * 1.05, H * 1.6);
            Object.assign(b, paddleBounce(b.x, px[1], pw, s.speed, true));
            b.y = yBot - r;
            beep(520, 40);
          }
          if (b.vy < 0 && py - r >= yTop + ph && b.y - r <= yTop + ph && Math.abs(b.x - px[0]) <= pw / 2 + r) {
            s.speed = Math.min(s.speed * 1.05, H * 1.6);
            Object.assign(b, paddleBounce(b.x, px[0], pw, s.speed, false));
            b.y = yTop + ph + r;
            beep(620, 40);
          }
          if (b.y < -r || b.y > H + r) {
            const scorer = b.y < 0 ? 1 : 0;
            const next = scoreRef.current.map((v, i) => (i === scorer ? v + 1 : v));
            scoreRef.current = next;
            setScore(next);
            beep(300, 200, "square", 0.15);
            if (next[scorer] >= TARGET) {
              running.current = false;
              setOver(true);
            } else serve(scorer === 1 ? 0 : 1);
          }
        }
      }

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = ink;
      ctx.globalAlpha = 0.25;
      for (let x = 0; x < W; x += 18) ctx.fillRect(x, H / 2 - 1, 10, 2);
      ctx.globalAlpha = 1;
      ctx.fillRect(s.pad[0] * W - pw / 2, yTop, pw, ph);
      ctx.fillRect(s.pad[1] * W - pw / 2, yBot, pw, ph);
      if (running.current) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
    };
  }, [mode, level]);

  const move = (e: React.PointerEvent) => {
    const rect = canvas.current!.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const top = e.clientY - rect.top < rect.height / 2;
    if (top && mode === "cpu") return;
    st.current.pad[top ? 0 : 1] = x;
  };

  const winner = score[0] >= TARGET ? 0 : 1;
  return (
    <div className="relative h-full w-full">
      <canvas ref={canvas} onPointerDown={move} onPointerMove={move} className="h-full w-full text-ink" />
      <div className="pointer-events-none absolute left-4 top-1/2 flex -translate-y-1/2 flex-col gap-6 text-4xl font-bold tabular-nums">
        <span className="rotate-180 opacity-60">{score[0]}</span>
        <span className="opacity-60">{score[1]}</span>
      </div>
      {cd.count !== null && <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-7xl font-bold">{cd.count}</p>}
      {over && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-bg/80">
          <p className={`text-3xl font-bold ${winner === 0 && mode === "2p" ? "rotate-180" : ""}`}>{mode === "cpu" ? (winner === 1 ? "Kamu menang" : "Komputer menang") : "MENANG"}</p>
          <button onClick={restart} className="btn-tool-solid px-5 py-3">
            <RotateCcw size={16} /> Lagi
          </button>
        </div>
      )}
    </div>
  );
}
