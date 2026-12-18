"use client";
import { useState } from "react";
import { ArrowRight, RotateCcw, Shuffle, Users, Volume2 } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import CopyButton from "@/components/CopyButton";
import { pill } from "@/components/CalcParts";
import { PassScreen, PlayersField, usePlayers } from "@/components/Party";
import { CERITA_AWAL } from "@/data/games/party-teks";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { clipWords, joinStory, type WordLimit } from "@/lib/party";

type Phase = "setup" | "pass" | "tulis" | "selesai";
type View = "semua" | "terakhir";
const LIMITS: [WordLimit, string][] = [
  [1, "1 kata"],
  [3, "Maks 3 kata"],
  [12, "1 kalimat"],
];

const pickStart = (not?: string) => {
  const pool = CERITA_AWAL.filter((s) => s !== not);
  return pool[Math.floor(Math.random() * pool.length)];
};

export default function CeritaSambungPage() {
  const { text, setText, players } = usePlayers(15);
  const [limit, setLimit] = useLocalStorage<WordLimit>("cs-limit", 3);
  const [view, setView] = useLocalStorage<View>("cs-view", "terakhir");
  const [laps, setLaps] = useLocalStorage("cs-laps", 4);
  const [phase, setPhase] = useState<Phase>("setup");
  const [parts, setParts] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const total = players.length * laps;
  const turn = parts.length - 1; // potongan pertama = kalimat pembuka
  const who = players[turn % Math.max(1, players.length)];
  const story = joinStory(parts);
  const finalStory = /[.!?]$/.test(story) ? story : story + ".";

  const start = () => {
    setParts([pickStart()]);
    setDraft("");
    setPhase(view === "terakhir" ? "pass" : "tulis");
  };
  const submit = () => {
    const w = clipWords(draft, limit);
    if (!w) return;
    const next = [...parts, w];
    setParts(next);
    setDraft("");
    if (next.length - 1 >= total) setPhase("selesai");
    else if (view === "terakhir") setPhase("pass");
  };
  const read = () => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(finalStory);
    u.lang = "id-ID";
    window.speechSynthesis.speak(u);
  };

  return (
    <ToolLayout title="Cerita Sambung">
      <div className="mx-auto max-w-2xl space-y-5">
        {phase === "setup" && (
          <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
            <PlayersField text={text} setText={setText} count={players.length} min={2} max={15} />
            <div className="space-y-2">
              <p className="text-sm font-medium">Tiap giliran menulis</p>
              <div className="flex flex-wrap gap-2">
                {LIMITS.map(([n, l]) => (
                  <button key={n} onClick={() => setLimit(n)} className={pill(limit === n)}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Yang terlihat saat menulis</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    ["terakhir", "Hanya giliran sebelumnya", "Lebih kacau dan lucu. HP dioper tiap giliran."],
                    ["semua", "Seluruh cerita", "Ceritanya lebih nyambung."],
                  ] as const
                ).map(([k, label, sub]) => (
                  <button key={k} onClick={() => setView(k)} className={`rounded-lg border p-3 text-left ${view === k ? "border-ink bg-bg" : "border-line hover:border-ink"}`}>
                    <span className="block font-medium">{label}</span>
                    <span className="text-sm text-muted">{sub}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Putaran</p>
              <div className="flex flex-wrap gap-2">
                {[2, 4, 6, 10].map((n) => (
                  <button key={n} onClick={() => setLaps(n)} className={pill(laps === n)}>
                    {n}x per orang
                  </button>
                ))}
              </div>
            </div>
            <button onClick={start} disabled={players.length < 2} className="btn-tool-solid w-full py-3.5">
              <Users size={16} /> {players.length < 2 ? "Isi minimal 2 nama" : "Mulai"}
            </button>
          </div>
        )}

        {phase === "pass" && who && <PassScreen to={who} note={`Giliran ${turn + 1} dari ${total}`} onReady={() => setPhase("tulis")} />}

        {phase === "tulis" && who && (
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-ink bg-surface p-5 text-lg leading-relaxed">
              {view === "semua" ? story : <>... {parts.at(-1)}</>}
              <span className="text-muted"> ___</span>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
              className="space-y-3 rounded-xl border border-line bg-surface p-5"
            >
              <label className="block text-sm">
                <span className="font-medium">
                  Giliran {who} ({LIMITS.find(([n]) => n === limit)?.[1].toLowerCase()})
                </span>
                <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} className="mt-1 w-full rounded-md border border-line bg-bg p-2.5 text-lg focus:border-ink focus:outline-none" />
              </label>
              {draft.trim().split(/\s+/).length > limit && <p className="text-xs text-maroon">Kelebihan kata, yang dipakai hanya {limit} kata pertama.</p>}
              <button type="submit" disabled={!draft.trim()} className="btn-tool-solid w-full py-3.5">
                Lanjut <ArrowRight size={16} />
              </button>
              {turn === 0 && (
                <button type="button" onClick={() => setParts([pickStart(parts[0])])} className="btn-tool w-full">
                  <Shuffle size={15} /> Ganti kalimat pembuka
                </button>
              )}
            </form>
            <p className="text-center text-sm text-muted">
              Giliran {turn + 1} dari {total}
            </p>
          </div>
        )}

        {phase === "selesai" && (
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-ink bg-surface p-6 text-lg leading-relaxed">{finalStory}</div>
            <div className="flex flex-wrap gap-2">
              <button onClick={read} className="btn-tool">
                <Volume2 size={15} /> Bacakan
              </button>
              <CopyButton text={finalStory} label="Salin cerita" className="btn-tool" />
            </div>
            <button onClick={start} className="btn-tool-solid w-full py-3.5">
              Cerita baru
            </button>
          </div>
        )}

        {phase !== "setup" && (
          <button onClick={() => setPhase("setup")} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
            <RotateCcw size={14} /> Ubah pemain atau aturan
          </button>
        )}
      </div>
    </ToolLayout>
  );
}
