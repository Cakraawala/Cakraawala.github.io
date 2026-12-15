"use client";
import { useEffect } from "react";

/** Registers the offline service worker (production builds only, so dev never serves stale files). */
export default function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* unsupported or blocked: the site still works online */
    });
  }, []);
  return null;
}
