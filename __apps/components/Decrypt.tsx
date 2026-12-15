"use client";
import { useCallback, useEffect, useRef, useState } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/_<>[]$%&*";

interface DecryptProps {
  text: string;
  className?: string;
  /** Run once on mount (after `delay` ms). */
  auto?: boolean;
  delay?: number;
  duration?: number;
}

/**
 * Monospace-style "decrypt" micro-animation: the text scrambles briefly and
 * resolves left to right. Triggers on hover/focus of the nearest
 * `[data-decrypt-scope]` ancestor (or the text itself), and optionally on mount.
 */
export default function Decrypt({ text, className, auto = false, delay = 0, duration = 450 }: DecryptProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(text);
  const running = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const run = useCallback(() => {
    if (running.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    running.current = true;
    const start = performance.now();

    const id = setInterval(() => {
      const progress = Math.min((performance.now() - start) / duration, 1);
      const revealed = Math.floor(text.length * progress);
      let out = text.slice(0, revealed);
      for (let i = revealed; i < text.length; i++) {
        const ch = text[i];
        out += ch === " " ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      setDisplay(out);
      if (progress >= 1) finish();
    }, 32);

    function finish() {
      clearInterval(id);
      setDisplay(text);
      running.current = false;
    }
    // Safety net: always end on the real text
    timers.current.push(setTimeout(finish, duration + 100));
  }, [text, duration]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const target = (el.closest("[data-decrypt-scope]") as HTMLElement | null) ?? el;
    target.addEventListener("mouseenter", run);
    target.addEventListener("focus", run);
    const pending = timers.current;
    if (auto) pending.push(setTimeout(run, delay));
    return () => {
      target.removeEventListener("mouseenter", run);
      target.removeEventListener("focus", run);
      pending.forEach(clearTimeout);
    };
  }, [run, auto, delay]);

  // Keep in sync if the text prop changes
  useEffect(() => setDisplay(text), [text]);

  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{display}</span>
    </span>
  );
}
