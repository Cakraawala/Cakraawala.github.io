"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Eraser, Undo2 } from "lucide-react";

/**
 * Kanvas gambar untuk game. Coretan disimpan dalam koordinat 0-1 supaya
 * bisa digambar ulang di ukuran layar mana pun (mis. saat ditunjukkan ke pemain lain).
 * Warna tinta diambil dari kelas Tailwind (shade tetap), dibaca lewat getComputedStyle.
 */
export const INKS = ["text-neutral-900", "text-red-500", "text-orange-500", "text-yellow-500", "text-emerald-500", "text-sky-500", "text-violet-500", "text-amber-800"] as const;
export const INK_NAMES = ["Hitam", "Merah", "Oranye", "Kuning", "Hijau", "Biru", "Ungu", "Cokelat"];
const INK_BG = ["bg-neutral-900", "bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-emerald-500", "bg-sky-500", "bg-violet-500", "bg-amber-800"];
export const SIZES = [0.006, 0.012, 0.024];

export interface Stroke {
  c: number; // indeks INKS
  w: number; // tebal relatif lebar kanvas
  p: number[]; // x0,y0,x1,y1,... dalam 0-1
}

function useInkColors() {
  const ref = useRef<HTMLDivElement>(null);
  const [colors, setColors] = useState<string[]>([]);
  useLayoutEffect(() => {
    const spans = ref.current?.querySelectorAll("span");
    if (spans) setColors([...spans].map((s) => getComputedStyle(s).color));
  }, []);
  const swatches = (
    <div ref={ref} className="hidden" aria-hidden>
      {INKS.map((c) => (
        <span key={c} className={c} />
      ))}
    </div>
  );
  return { colors, swatches };
}

function paint(ctx: CanvasRenderingContext2D, s: Stroke, W: number, H: number, colors: string[]) {
  if (s.p.length < 2) return;
  ctx.strokeStyle = colors[s.c] ?? colors[0] ?? "currentColor";
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = Math.max(1, s.w * W);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (s.p.length === 2) {
    ctx.beginPath();
    ctx.arc(s.p[0] * W, s.p[1] * H, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(s.p[0] * W, s.p[1] * H);
  for (let i = 2; i < s.p.length; i += 2) ctx.lineTo(s.p[i] * W, s.p[i + 1] * H);
  ctx.stroke();
}

export default function DrawCanvas({
  strokes,
  onStroke,
  color = 0,
  size = 1,
  disabled = false,
  className = "",
}: {
  strokes: readonly Stroke[];
  onStroke?: (s: Stroke) => void;
  color?: number;
  size?: number;
  disabled?: boolean;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<Stroke | null>(null);
  const { colors, swatches } = useInkColors();
  const [box, setBox] = useState({ w: 0, h: 0 });

  // ukuran mengikuti lebar wadah, rasio 4:3
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el || !box.w || !colors.length) return;
    const dpr = window.devicePixelRatio || 1;
    el.width = Math.round(box.w * dpr);
    el.height = Math.round(box.h * dpr);
    const ctx = el.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, box.w, box.h);
    for (const s of strokes) paint(ctx, s, box.w, box.h, colors);
  }, [strokes, box, colors]);

  const pos = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  };
  const down = (e: React.PointerEvent) => {
    if (disabled || !onStroke) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    live.current = { c: color, w: SIZES[size] ?? SIZES[1], p: pos(e) };
    const ctx = canvas.current!.getContext("2d")!;
    paint(ctx, live.current, box.w, box.h, colors);
  };
  const move = (e: React.PointerEvent) => {
    const s = live.current;
    if (!s) return;
    const [x, y] = pos(e);
    const px = s.p[s.p.length - 2];
    const py = s.p[s.p.length - 1];
    if (Math.hypot((x - px) * box.w, (y - py) * box.h) < 1.5) return;
    s.p.push(x, y);
    const ctx = canvas.current!.getContext("2d")!;
    ctx.strokeStyle = colors[s.c];
    ctx.lineWidth = Math.max(1, s.w * box.w);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(px * box.w, py * box.h);
    ctx.lineTo(x * box.w, y * box.h);
    ctx.stroke();
  };
  const up = () => {
    const s = live.current;
    live.current = null;
    if (s) onStroke?.({ ...s, p: s.p.map((v) => Math.round(v * 10000) / 10000) });
  };

  return (
    <>
      {swatches}
      <canvas
        ref={canvas}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className={`block aspect-[4/3] w-full touch-none rounded-xl border-2 border-ink bg-neutral-50 ${disabled ? "" : "cursor-crosshair"} ${className}`}
      />
    </>
  );
}

export function DrawTools({
  color,
  setColor,
  size,
  setSize,
  onUndo,
  onClear,
  colorsAllowed,
}: {
  color: number;
  setColor?: (c: number) => void;
  size: number;
  setSize: (s: number) => void;
  onUndo?: () => void;
  onClear?: () => void;
  colorsAllowed?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {colorsAllowed !== false &&
        setColor &&
        INK_BG.map((bg, i) => (
          <button key={i} onClick={() => setColor(i)} aria-label={INK_NAMES[i]} aria-pressed={color === i} className={`h-7 w-7 rounded-full border-2 ${bg} ${color === i ? "border-ink ring-2 ring-ink ring-offset-2 ring-offset-bg" : "border-line"}`} />
        ))}
      <span className="flex items-center gap-1 rounded-md border border-line p-1">
        {SIZES.map((_, i) => (
          <button key={i} onClick={() => setSize(i)} aria-label={`Tebal ${i + 1}`} aria-pressed={size === i} className={`flex h-7 w-7 items-center justify-center rounded ${size === i ? "bg-ink" : ""}`}>
            <span className={`block rounded-full ${size === i ? "bg-bg" : "bg-ink"}`} style={{ width: 4 + i * 5, height: 4 + i * 5 }} />
          </button>
        ))}
      </span>
      {onUndo && (
        <button onClick={onUndo} className="btn-tool px-3" aria-label="Batalkan coretan terakhir">
          <Undo2 size={15} />
        </button>
      )}
      {onClear && (
        <button onClick={onClear} className="btn-tool px-3" aria-label="Hapus semua">
          <Eraser size={15} />
        </button>
      )}
    </div>
  );
}

export const inkBg = (i: number) => INK_BG[i % INK_BG.length];
