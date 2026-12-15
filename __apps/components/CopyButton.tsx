"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Small copy-to-clipboard button used across tools. */
export default function CopyButton({
  text,
  label,
  className = "",
  size = 13,
}: {
  text: string;
  label?: string;
  className?: string;
  size?: number;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      disabled={!text}
      aria-label={label ?? "Copy"}
      className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors disabled:opacity-40 ${
        copied ? "text-term" : "text-muted hover:text-maroon"
      } ${className}`}
    >
      {copied ? <Check size={size} /> : <Copy size={size} />}
      {label !== undefined && <span>{copied ? "Tersalin" : label}</span>}
    </button>
  );
}
