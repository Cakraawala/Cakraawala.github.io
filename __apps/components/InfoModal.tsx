"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

/**
 * Scrollable dialog for long help text. Closes on Esc, backdrop click or the X button.
 * Rendered into document.body: page wrappers use transforms, which would trap `fixed` inside them.
 */
export default function InfoModal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-t-xl border border-line bg-bg sm:rounded-xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <p className="font-semibold">{title}</p>
          <button ref={closeRef} onClick={onClose} className="btn-tool px-2 py-1.5" aria-label="Tutup">
            <X size={16} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        <div className="border-t border-line px-5 py-3">
          <button onClick={onClose} className="btn-tool-solid w-full">
            Oke, paham
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
