"use client";
import { useEffect, useRef, useState } from "react";

/**
 * useState that persists to localStorage. Starts with `initial` (so static export
 * HTML matches), then loads the saved value after mount. Keys are prefixed "cakra:".
 */
export function useLocalStorage<T>(key: string, initial: T) {
  const fullKey = `cakra:${key}`;
  const [value, setValue] = useState<T>(initial);
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(fullKey);
      if (raw !== null) setValue(JSON.parse(raw) as T);
    } catch {
      /* corrupted or blocked storage: keep initial */
    }
    loaded.current = true;
  }, [fullKey]);

  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(fullKey, JSON.stringify(value));
    } catch {
      /* quota / private mode */
    }
  }, [fullKey, value]);

  return [value, setValue] as const;
}
