"use client";
import { useState } from "react";
import { Share2 } from "lucide-react";
import { shareCard, type ShareCard } from "@/lib/shareCard";

/** "Bagikan hasil" button: native share sheet on phones, PNG download elsewhere. */
export default function ShareResultButton({
  card,
  filename,
  text,
  className = "btn-tool",
  label = "Bagikan hasil",
}: {
  card: ShareCard;
  filename: string;
  text?: string;
  className?: string;
  label?: string;
}) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const onClick = async () => {
    setState("busy");
    try {
      const r = await shareCard(card, filename, text);
      setState(r === "cancelled" ? "idle" : "done");
      if (r !== "cancelled") setTimeout(() => setState("idle"), 2000);
    } catch {
      setState("idle");
    }
  };
  return (
    <button type="button" onClick={onClick} disabled={state === "busy"} className={className}>
      <Share2 size={15} />
      {state === "busy" ? "Membuat gambar..." : state === "done" ? "Siap dibagikan" : label}
    </button>
  );
}
