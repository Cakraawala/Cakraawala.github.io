"use client";

import { useCallback, useState } from "react";
import ToolLayout from "@/components/ToolLayout";
import ShareResultButton from "@/components/ShareResultButton";
import { Shuffle, RotateCcw } from "lucide-react";
import { DATA } from "@/data/games/would-you-rather";
import { useDeck } from "@/lib/useDeck";

type Item = (typeof DATA)[number];
const CATEGORIES = Array.from(new Set(DATA.map((d) => d.category)));

export default function WouldYouRatherPage() {
  const [cats, setCats] = useState<string[]>([]);
  const filter = useCallback((x: Item) => cats.length === 0 || cats.includes(x.category), [cats]);
  const deck = useDeck(DATA, filter);
  const [votes, setVotes] = useState<[number, number]>([0, 0]);

  const next = () => {
    deck.draw();
    setVotes([0, 0]);
  };
  const total = votes[0] + votes[1];
  const c = deck.current;

  return (
    <ToolLayout title="Would You Rather">
      <div className="mx-auto max-w-3xl space-y-5">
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
          <span className="self-center text-sm text-muted">{cats.length ? "" : "Semua kategori"} · sisa {deck.remaining} dari {deck.poolSize}</span>
        </div>

        {c ? (
          <>
            <p className="text-center text-sm text-muted">{c.category} · Kamu lebih pilih...</p>
            <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
              {([c.a, c.b] as const).map((opt, i) => {
                const pct = total ? Math.round((votes[i] / total) * 100) : null;
                return [
                  <button
                    key={opt}
                    onClick={() => setVotes((v) => (i === 0 ? [v[0] + 1, v[1]] : [v[0], v[1] + 1]))}
                    className={`relative min-h-40 overflow-hidden rounded-xl border-2 p-6 text-left text-xl font-semibold transition-colors hover:border-ink ${i === 0 ? "border-blue-700/40" : "border-orange-700/40"}`}
                  >
                    {pct !== null && (
                      <span
                        className={`absolute inset-y-0 left-0 ${i === 0 ? "bg-blue-500/10" : "bg-orange-500/10"} transition-all`}
                        style={{ width: `${pct}%` }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative block">{opt}</span>
                    <span className="relative mt-3 block text-sm font-normal text-muted">
                      {votes[i]} suara{pct !== null ? ` · ${pct}%` : ""} · tap untuk vote
                    </span>
                  </button>,
                  i === 0 ? (
                    <span key="or" className="self-center text-center text-sm font-semibold text-muted">
                      atau
                    </span>
                  ) : null,
                ];
              })}
            </div>
          </>
        ) : (
          <div className="rounded-xl border border-line bg-surface p-10 text-center text-muted">
            Ambil kartu pertama. Tiap orang tap pilihannya, lalu bahas kenapa.
          </div>
        )}

        <div className="flex gap-2">
          <button onClick={next} className="btn-tool-solid flex-1 py-3.5">
            <Shuffle size={16} /> {c ? "Kartu berikutnya" : "Ambil kartu"}
          </button>
          {c && (
            <ShareResultButton
              label="Bagikan"
              filename="would-you-rather"
              text={`Kamu pilih mana: ${c.a} atau ${c.b}?`}
              card={{
                kicker: "Would You Rather",
                headline: "Pilih yang mana?",
                sub: `${c.a}  ATAU  ${c.b}`,
                rows: total ? [["Pilihan pertama", `${votes[0]} suara`], ["Pilihan kedua", `${votes[1]} suara`]] : undefined,
                path: "/tools/would-you-rather",
              }}
            />
          )}
          {c && (
            <button onClick={() => setVotes([0, 0])} className="btn-tool" aria-label="Reset suara">
              <RotateCcw size={16} />
            </button>
          )}
        </div>
        {deck.remaining === 0 && deck.poolSize > 0 && (
          <p className="text-center text-sm text-muted">
            Semua kartu di kategori ini sudah keluar. Kartu berikutnya akan mengulang dari awal.{" "}
            <button onClick={deck.reset} className="underline underline-offset-4 hover:text-maroon">Reset</button>
          </p>
        )}
      </div>
    </ToolLayout>
  );
}
