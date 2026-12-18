"use client";
import { useCallback, useState } from "react";
import { ListOrdered, RotateCcw, Shuffle, Users } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { PassScreen, PlayersField, usePlayers } from "@/components/Party";
import { RANKING } from "@/data/games/party-teks";
import { useDeck } from "@/lib/useDeck";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { shuffle } from "@/lib/random";
import { placeBlind } from "@/lib/party";

const THEMES = RANKING.map((l, id) => {
  const [theme, ...items] = l.split("|").map((x) => x.trim());
  return { id, theme, items };
});
type Phase = "setup" | "pass" | "main" | "hasil";
type Mode = "bareng" | "gantian";
const EMPTY = [null, null, null, null, null] as (string | null)[];

export default function RankingButaPage() {
  const { text, setText, players } = usePlayers(15);
  const [mode, setMode] = useLocalStorage<Mode>("rb-mode", "bareng");
  const [phase, setPhase] = useState<Phase>("setup");
  const [order, setOrder] = useState<string[]>([]);
  const [slots, setSlots] = useState(EMPTY);
  const [done, setDone] = useState<{ who: string; slots: (string | null)[] }[]>([]);
  const deck = useDeck(THEMES, useCallback(() => true, []));
  const theme = deck.current;
  const placed = slots.filter(Boolean).length;
  const item = order[placed];
  const who = mode === "gantian" ? players[done.length] : "Semua";

  const newTheme = () => {
    deck.draw();
    setDone([]);
    setSlots(EMPTY);
    setPhase(mode === "gantian" ? "pass" : "main");
  };
  // urutan item diacak sekali per tema, sama untuk semua pemain
  const themeItems = theme?.items.join("|");
  const [lastTheme, setLastTheme] = useState<string | undefined>();
  if (themeItems !== lastTheme) {
    setLastTheme(themeItems);
    setOrder(theme ? shuffle(theme.items) : []);
  }

  const place = (i: number) => {
    if (!item) return;
    const s = placeBlind(slots, i, item);
    setSlots(s);
    if (s.filter(Boolean).length === 5) {
      const all = [...done, { who, slots: s }];
      setDone(all);
      if (mode === "gantian" && all.length < players.length) {
        setSlots(EMPTY);
        setPhase("pass");
      } else setPhase("hasil");
    }
  };

  const canStart = mode === "bareng" || players.length >= 2;

  return (
    <ToolLayout title="Ranking Buta">
      <div className="mx-auto max-w-2xl space-y-5">
        {phase === "setup" && (
          <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
            <div className="space-y-2">
              <p className="text-sm font-medium">Cara main</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    ["bareng", "Bareng", "Satu ranking, diputuskan sambil berdebat."],
                    ["gantian", "Gantian", "Tiap orang menyusun sendiri diam-diam, lalu dibandingkan."],
                  ] as const
                ).map(([k, label, sub]) => (
                  <button key={k} onClick={() => setMode(k)} className={`rounded-lg border p-3 text-left ${mode === k ? "border-ink bg-bg" : "border-line hover:border-ink"}`}>
                    <span className="block font-medium">{label}</span>
                    <span className="text-sm text-muted">{sub}</span>
                  </button>
                ))}
              </div>
            </div>
            {mode === "gantian" && <PlayersField text={text} setText={setText} count={players.length} min={2} max={15} />}
            <p className="rounded-lg border border-line bg-bg p-3 text-sm text-muted">
              Lima pilihan muncul satu per satu. Tiap pilihan langsung ditaruh di peringkat 1 sampai 5 dan tidak bisa dipindah lagi. Kamu tidak tahu apa yang muncul berikutnya.
            </p>
            <button onClick={newTheme} disabled={!canStart} className="btn-tool-solid w-full py-3.5">
              <Users size={16} /> {canStart ? "Mulai" : "Isi minimal 2 nama"}
            </button>
          </div>
        )}

        {phase === "pass" && who && <PassScreen to={who} note={`${done.length} dari ${players.length} sudah menyusun`} onReady={() => setPhase("main")} />}

        {phase === "main" && theme && (
          <div className="space-y-4">
            <p className="text-center text-sm text-muted">
              {theme.theme}
              {mode === "gantian" && ` · giliran ${who}`}
            </p>
            <div className="flex min-h-28 flex-col items-center justify-center rounded-xl border-2 border-ink bg-surface p-5 text-center">
              <span className="text-xs text-muted">Pilihan {placed + 1} dari 5</span>
              <span className="text-2xl font-semibold">{item}</span>
            </div>
            <p className="text-center text-sm text-muted">Taruh di peringkat berapa?</p>
            <ol className="space-y-2">
              {slots.map((s, i) => (
                <li key={i}>
                  <button onClick={() => place(i)} disabled={!!s} className="flex w-full items-center gap-3 rounded-lg border border-line bg-surface p-3 text-left hover:border-ink disabled:hover:border-line">
                    <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-line font-semibold tabular-nums">{i + 1}</span>
                    <span className={s ? "font-medium" : "text-muted"}>{s ?? "kosong"}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}

        {phase === "hasil" && theme && (
          <div className="space-y-4">
            <p className="text-center font-medium">{theme.theme}</p>
            <div className={`grid gap-3 ${done.length > 1 ? "sm:grid-cols-2" : ""}`}>
              {done.map((d) => (
                <div key={d.who} className="rounded-xl border border-line bg-surface p-4">
                  {done.length > 1 && <p className="mb-2 font-semibold">{d.who}</p>}
                  <ol className="space-y-1">
                    {d.slots.map((s, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="w-5 tabular-nums text-muted">{i + 1}.</span> {s}
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
            <button onClick={newTheme} className="btn-tool-solid w-full py-3.5">
              <Shuffle size={16} /> Tema berikutnya
            </button>
          </div>
        )}

        {phase !== "setup" && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5">
              <ListOrdered size={14} /> Sisa {deck.remaining} dari {deck.poolSize} tema
            </span>
            <button onClick={() => setPhase("setup")} className="inline-flex items-center gap-1.5 hover:text-ink">
              <RotateCcw size={14} /> Ubah cara main
            </button>
          </div>
        )}
      </div>
    </ToolLayout>
  );
}
