"use client";
import { useMemo, useState } from "react";
import { GitFork, ListOrdered, Pencil, RotateCcw, Shuffle, Trophy } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import CopyButton from "@/components/CopyButton";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { shuffle } from "@/lib/random";
import { POINTS, firstRoundSlots, gameKey, knockoutRounds, roundName, roundRobin, standings, type Score } from "@/lib/bracket";

type Format = "gugur" | "kompetisi";
interface State {
  title: string;
  text: string;
  format: Format;
  started: boolean;
  names: string[];
  picks: Record<string, string>;
  scores: Record<string, Score>;
}
const INIT: State = { title: "", text: "Tim Merah\nTim Biru\nTim Hijau\nTim Kuning\nTim Ungu\nTim Oranye", format: "gugur", started: false, names: [], picks: {}, scores: {} };
const MAX = { gugur: 64, kompetisi: 20 };
const parse = (t: string) => Array.from(new Set(t.split("\n").map((x) => x.trim()).filter(Boolean)));

export default function BaganTurnamenPage() {
  const [s, setS] = useLocalStorage<State>("bracket", INIT);
  const names = useMemo(() => parse(s.text), [s.text]);
  const set = (p: Partial<State>) => setS((x) => ({ ...x, ...p }));
  const canStart = names.length >= 2 && names.length <= MAX[s.format];

  return (
    <ToolLayout title="Bagan Turnamen">
      <div className="space-y-5">
        {!s.started ? (
          <div className="mx-auto max-w-2xl space-y-5 rounded-xl border border-line bg-surface p-5">
            <input value={s.title} onChange={(e) => set({ title: e.target.value })} placeholder="Nama turnamen (opsional)" className="w-full rounded-md border border-line bg-bg px-3 py-2 text-lg focus:border-ink focus:outline-none" />
            <label className="block text-sm">
              <span className="font-medium">Peserta (satu per baris, urutan atas = unggulan)</span>
              <textarea value={s.text} onChange={(e) => set({ text: e.target.value })} rows={8} className="mt-1 w-full rounded-md border border-line bg-bg p-2.5 focus:border-ink focus:outline-none" />
              <span className={names.length > MAX[s.format] ? "text-maroon" : "text-muted"}>
                {names.length} peserta, maks {MAX[s.format]}
              </span>
            </label>
            <button onClick={() => set({ text: shuffle(names).join("\n") })} className="btn-tool">
              <Shuffle size={15} /> Acak urutan
            </button>
            <div className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  ["gugur", GitFork, "Sistem gugur", "Kalah langsung pulang. Kalau jumlahnya tidak pas, unggulan atas dapat bye."],
                  ["kompetisi", ListOrdered, "Setengah kompetisi", `Semua saling bertemu sekali. Menang ${POINTS.win}, seri ${POINTS.draw}.`],
                ] as const
              ).map(([k, Icon, label, sub]) => (
                <button key={k} onClick={() => set({ format: k })} className={`rounded-lg border p-3 text-left ${s.format === k ? "border-ink bg-bg" : "border-line hover:border-ink"}`}>
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Icon size={15} /> {label}
                  </span>
                  <span className="block text-sm text-muted">{sub}</span>
                </button>
              ))}
            </div>
            <button onClick={() => set({ started: true, names, picks: {}, scores: {} })} disabled={!canStart} className="btn-tool-solid w-full py-3.5">
              Buat bagan
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold">{s.title || (s.format === "gugur" ? "Sistem gugur" : "Setengah kompetisi")}</h2>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => set({ picks: {}, scores: {} })} className="btn-tool">
                  <RotateCcw size={15} /> Hapus hasil
                </button>
                <button onClick={() => set({ started: false })} className="btn-tool">
                  <Pencil size={15} /> Ubah peserta
                </button>
              </div>
            </div>
            {s.format === "gugur" ? <Knockout names={s.names} picks={s.picks} onPick={(k, v) => setS((x) => ({ ...x, picks: { ...x.picks, [k]: v } }))} /> : <League names={s.names} scores={s.scores} onScore={(k, v) => setS((x) => ({ ...x, scores: patchScore(x.scores, k, v) }))} />}
            <p className="text-xs text-muted">Tersimpan otomatis di browser ini.</p>
          </>
        )}
      </div>
    </ToolLayout>
  );
}

function patchScore(all: Record<string, Score>, k: string, v: Score | null) {
  const o = { ...all };
  if (v) o[k] = v;
  else delete o[k];
  return o;
}

function Knockout({ names, picks, onPick }: { names: string[]; picks: Record<string, string>; onPick: (k: string, v: string) => void }) {
  const rounds = useMemo(() => knockoutRounds(firstRoundSlots(names), picks), [names, picks]);
  const champ = rounds.at(-1)?.[0]?.winner;
  const text = rounds.map((r, i) => `${roundName(i, rounds.length)}\n` + r.filter((m) => !m.bye).map((m) => `${m.a ?? "?"} vs ${m.b ?? "?"}${m.winner ? ` -> ${m.winner}` : ""}`).join("\n")).join("\n\n");

  return (
    <div className="space-y-4">
      {champ && (
        <div className="flex items-center justify-center gap-2 rounded-xl border-2 border-term bg-surface p-4 text-lg">
          <Trophy size={20} className="text-term" /> Juara: <b>{champ}</b>
        </div>
      )}
      <p className="text-sm text-muted">Ketuk nama pemenang di tiap pertandingan.</p>
      <div className="min-w-0 overflow-x-auto pb-2">
        <div className="flex min-h-[20rem] gap-4">
          {rounds.map((r, ri) => (
            <div key={ri} className="flex w-44 flex-shrink-0 flex-col">
              <p className="mb-2 text-center text-xs font-semibold uppercase tracking-wide text-muted">{roundName(ri, rounds.length)}</p>
              <div className="flex flex-1 flex-col justify-around gap-2">
                {r.map((m, mi) => (
                  <div key={mi} className={`overflow-hidden rounded-lg border bg-surface text-sm ${m.bye ? "border-dashed border-line opacity-60" : "border-line"}`}>
                    {(["a", "b"] as const).map((side) => {
                      const name = m[side];
                      const isW = !!name && m.winner === name;
                      const isL = !!name && !!m.winner && m.winner !== name;
                      return (
                        <button
                          key={side}
                          disabled={!name || !m.a || !m.b}
                          onClick={() => name && onPick(`${ri}-${mi}`, name)}
                          className={`block w-full truncate px-3 py-2 text-left ${side === "a" ? "border-b border-line" : ""} ${isW ? "bg-ink font-semibold text-bg" : isL ? "text-muted line-through" : "hover:bg-bg"}`}
                        >
                          {name ?? (ri === 0 ? "bye" : "...")}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <CopyButton text={text} label="Salin bagan" className="btn-tool" />
    </div>
  );
}

function League({ names, scores, onScore }: { names: string[]; scores: Record<string, Score>; onScore: (k: string, v: Score | null) => void }) {
  const schedule = useMemo(() => roundRobin(names), [names]);
  const table = useMemo(() => standings(names, schedule, scores), [names, schedule, scores]);
  const [draft, setDraft] = useState<Record<string, { a: string; b: string }>>({});
  const total = schedule.flat().length;
  const played = Object.keys(scores).length;

  const change = (k: string, side: "a" | "b", v: string) => {
    const cur = draft[k] ?? { a: scores[k]?.a?.toString() ?? "", b: scores[k]?.b?.toString() ?? "" };
    const next = { ...cur, [side]: v.replace(/\D/g, "").slice(0, 3) };
    setDraft((d) => ({ ...d, [k]: next }));
    onScore(k, next.a !== "" && next.b !== "" ? { a: Number(next.a), b: Number(next.b) } : null);
  };
  const val = (k: string, side: "a" | "b") => draft[k]?.[side] ?? scores[k]?.[side]?.toString() ?? "";
  const tableText = table.map((t, i) => `${i + 1}. ${t.name} ${t.points} poin (${t.won}-${t.drawn}-${t.lost}, ${t.gf}:${t.ga})`).join("\n");

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
      <div className="space-y-4">
        <p className="text-sm text-muted">
          {played} dari {total} pertandingan terisi
        </p>
        {schedule.map((games, r) => (
          <div key={r} className="rounded-xl border border-line bg-surface p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Pekan {r + 1}</p>
            <ul className="space-y-2">
              {games.map(([a, b]) => {
                const k = gameKey(a, b);
                const inp = "w-12 rounded-md border border-line bg-bg px-1 py-1.5 text-center tabular-nums focus:border-ink focus:outline-none";
                return (
                  <li key={k} className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto_minmax(0,1fr)] items-center gap-2 text-sm">
                    <span className="truncate text-right">{a}</span>
                    <input inputMode="numeric" value={val(k, "a")} onChange={(e) => change(k, "a", e.target.value)} className={inp} aria-label={`Skor ${a}`} />
                    <span className="text-muted">:</span>
                    <input inputMode="numeric" value={val(k, "b")} onChange={(e) => change(k, "b", e.target.value)} className={inp} aria-label={`Skor ${b}`} />
                    <span className="truncate">{b}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="space-y-3 lg:sticky lg:top-20">
        <div className="min-w-0 overflow-x-auto rounded-xl border-2 border-ink bg-surface">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="border-b border-line text-xs text-muted">
                <th className="p-2 text-left">#</th>
                <th className="p-2 text-left">Peserta</th>
                <th className="p-2">Main</th>
                <th className="p-2">M</th>
                <th className="p-2">S</th>
                <th className="p-2">K</th>
                <th className="p-2">Selisih</th>
                <th className="p-2">Poin</th>
              </tr>
            </thead>
            <tbody>
              {table.map((t, i) => (
                <tr key={t.name} className="border-b border-line last:border-0">
                  <td className="p-2 text-muted">{i + 1}</td>
                  <td className="max-w-36 truncate p-2 font-medium">{t.name}</td>
                  <td className="p-2 text-center">{t.played}</td>
                  <td className="p-2 text-center">{t.won}</td>
                  <td className="p-2 text-center">{t.drawn}</td>
                  <td className="p-2 text-center">{t.lost}</td>
                  <td className="p-2 text-center">{t.gf - t.ga > 0 ? `+${t.gf - t.ga}` : t.gf - t.ga}</td>
                  <td className="p-2 text-center font-semibold">{t.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {played === total && total > 0 && (
          <p className="flex items-center gap-2 rounded-xl border-2 border-term bg-surface p-3">
            <Trophy size={18} className="text-term" /> Juara: <b>{table[0].name}</b>
          </p>
        )}
        <CopyButton text={tableText} label="Salin klasemen" className="btn-tool" />
        <p className="text-xs text-muted">Urutan: poin, selisih gol, gol memasukkan, lalu nama. M = menang, S = seri, K = kalah.</p>
      </div>
    </div>
  );
}
