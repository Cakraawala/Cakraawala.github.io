"use client";

import { useCallback, useState } from "react";
import ToolLayout from "@/components/ToolLayout";
import CopyButton from "@/components/CopyButton";
import { Shuffle, History } from "lucide-react";
import { DATA } from "@/data/games/random-question";
import { useDeck } from "@/lib/useDeck";

type Item = (typeof DATA)[number];
const CATEGORIES = Array.from(new Set(DATA.map((d) => d.category)));

export default function RandomQuestionPage() {
  const [cats, setCats] = useState<string[]>([]);
  const filter = useCallback((x: Item) => cats.length === 0 || cats.includes(x.category), [cats]);
  const deck = useDeck(DATA, filter);
  const [showHistory, setShowHistory] = useState(false);
  const c = deck.current;

  return (
    <ToolLayout title="Random Question">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => {
            const on = cats.includes(cat);
            return (
              <button
                key={cat}
                onClick={() => setCats((p) => (on ? p.filter((x) => x !== cat) : [...p, cat]))}
                aria-pressed={on}
                className={`rounded-full border px-3 py-1.5 text-sm ${on ? "border-ink bg-ink text-bg" : "border-line bg-surface hover:border-ink"}`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-xl border-2 border-ink bg-surface p-8 text-center">
          {c ? (
            <>
              <span className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">{c.category}</span>
              <p className="text-2xl font-semibold leading-snug">{c.q}</p>
              <CopyButton text={c.q} label="Salin" />
            </>
          ) : (
            <p className="text-muted">Tekan tombol di bawah. Cocok buat icebreaker, nongkrong, atau perjalanan jauh.</p>
          )}
        </div>

        <button onClick={deck.draw} className="btn-tool-solid w-full py-3.5">
          <Shuffle size={16} /> {c ? "Pertanyaan lain" : "Ambil pertanyaan"}
        </button>
        <div className="flex items-center justify-between text-sm text-muted">
          <span>Sisa {deck.remaining} dari {deck.poolSize}</span>
          {deck.history.length > 1 && (
            <button onClick={() => setShowHistory((s) => !s)} className="inline-flex items-center gap-1.5 hover:text-ink">
              <History size={14} /> Riwayat ({deck.history.length - 1})
            </button>
          )}
        </div>
        {showHistory && (
          <ul className="space-y-2 rounded-xl border border-line bg-surface p-4 text-sm">
            {deck.history.slice(1).map((h) => (
              <li key={h.id} className="border-b border-line/70 pb-2 last:border-0">
                <span className="text-muted">{h.category}:</span> {h.q}
              </li>
            ))}
          </ul>
        )}
      </div>
    </ToolLayout>
  );
}
