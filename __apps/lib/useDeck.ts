"use client";
import { useCallback, useMemo, useState } from "react";

/**
 * Draw cards at random without repeats until the filtered pool runs out.
 * `filter` narrows the pool (e.g. by category); drawn ids persist across filter changes.
 */
export function useDeck<T extends { id: number }>(all: readonly T[], filter: (item: T) => boolean) {
  const [used, setUsed] = useState<Set<number>>(new Set());
  const [current, setCurrent] = useState<T | null>(null);
  const [history, setHistory] = useState<T[]>([]);

  const pool = useMemo(() => all.filter(filter), [all, filter]);
  const remaining = useMemo(() => pool.filter((x) => !used.has(x.id)), [pool, used]);

  const draw = useCallback(() => {
    const src = remaining.length ? remaining : pool;
    if (!src.length) return;
    const pick = src[Math.floor(Math.random() * src.length)];
    setUsed((u) => (remaining.length ? new Set(u).add(pick.id) : new Set([pick.id])));
    setCurrent(pick);
    setHistory((h) => [pick, ...h].slice(0, 30));
  }, [remaining, pool]);

  const reset = useCallback(() => {
    setUsed(new Set());
    setCurrent(null);
    setHistory([]);
  }, []);

  return { current, draw, reset, history, poolSize: pool.length, remaining: remaining.length };
}
