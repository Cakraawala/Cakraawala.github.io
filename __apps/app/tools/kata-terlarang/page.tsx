"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Ban, Check, Play, Plus, RotateCcw, SkipForward, Trophy, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { useDeck } from "@/lib/useDeck";
import { TABOO_CARDS, TABOO_CATEGORIES, type TabooCard } from "@/data/games/kata-terlarang";
import { beep, boom, buzz, unlockAudio } from "@/lib/sound";

interface Settings {
  teams: string[];
  seconds: number;
  rounds: number;
  skipPenalty: boolean;
  categories: string[];
}
const DEFAULTS: Settings = { teams: ["Tim A", "Tim B"], seconds: 60, rounds: 3, skipPenalty: false, categories: TABOO_CATEGORIES };

type Result = "benar" | "lewat" | "terlarang";
type Phase = "setup" | "siap" | "main" | "rekap" | "selesai";

export default function KataTerlarangPage() {
  const [cfg, setCfg] = useLocalStorage<Settings>("kt-settings", DEFAULTS);
  const [phase, setPhase] = useState<Phase>("setup");
  const [scores, setScores] = useState<number[]>([]);
  const [team, setTeam] = useState(0);
  const [turnNo, setTurnNo] = useState(0);
  const [log, setLog] = useState<{ word: string; result: Result }[]>([]);
  const [endAt, setEndAt] = useState(0);
  const [now, setNow] = useState(0);
  const lastBeep = useRef(-1);

  const filter = useCallback((c: TabooCard) => cfg.categories.includes(c.category), [cfg.categories]);
  const deck = useDeck(TABOO_CARDS, filter);

  const left = Math.max(0, Math.ceil((endAt - now) / 1000));
  const teamName = (i: number) => cfg.teams[i] || `Tim ${i + 1}`;
  const totalTurns = cfg.teams.length * cfg.rounds;

  const endTurn = useCallback(() => {
    boom(500);
    buzz([200, 80, 200]);
    setPhase("rekap");
  }, []);

  useEffect(() => {
    if (phase !== "main") return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      const s = Math.ceil((endAt - t) / 1000);
      if (s <= 5 && s > 0 && s !== lastBeep.current) {
        lastBeep.current = s;
        beep(880, 90, "square", 0.08);
      }
      if (t >= endAt) endTurn();
    }, 200);
    return () => clearInterval(id);
  }, [phase, endAt, endTurn]);

  const startGame = () => {
    deck.reset();
    setScores(cfg.teams.map(() => 0));
    setTeam(0);
    setTurnNo(0);
    setPhase("siap");
  };

  const startTurn = () => {
    unlockAudio();
    setLog([]);
    lastBeep.current = -1;
    const t = Date.now();
    setNow(t);
    setEndAt(t + cfg.seconds * 1000);
    deck.draw();
    setPhase("main");
  };

  const mark = (r: Result) => {
    if (!deck.current) return;
    setLog((l) => [...l, { word: deck.current!.word, result: r }]);
    if (r === "benar") beep(660, 120, "sine", 0.1);
    if (r === "terlarang") {
      beep(160, 300, "sawtooth", 0.1);
      buzz(250);
    }
    deck.draw();
  };

  const turnPoints = (l: typeof log) => l.reduce((s, x) => s + (x.result === "benar" ? 1 : x.result === "terlarang" ? -1 : cfg.skipPenalty ? -1 : 0), 0);

  const nextTurn = () => {
    const pts = turnPoints(log);
    const sc = scores.map((v, i) => (i === team ? v + pts : v));
    setScores(sc);
    const n = turnNo + 1;
    setTurnNo(n);
    if (n >= totalTurns) setPhase("selesai");
    else {
      setTeam(n % cfg.teams.length);
      setPhase("siap");
    }
  };

  if (phase === "setup") {
    const setTeams = (t: string[]) => setCfg({ ...cfg, teams: t });
    return (
      <ToolLayout title="Kata Terlarang">
        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="min-w-0 space-y-4 rounded-xl border border-line bg-surface p-5">
            <p className="font-medium">Tim</p>
            {cfg.teams.map((t, i) => (
              <div key={i} className="flex gap-2">
                <input value={t} onChange={(e) => setTeams(cfg.teams.map((x, k) => (k === i ? e.target.value.slice(0, 20) : x)))} aria-label={`Nama tim ${i + 1}`} className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-2" />
                {cfg.teams.length > 2 && (
                  <button type="button" onClick={() => setTeams(cfg.teams.filter((_, k) => k !== i))} className="btn-tool px-3" aria-label="Hapus tim">
                    <X size={15} />
                  </button>
                )}
              </div>
            ))}
            {cfg.teams.length < 4 && (
              <button type="button" onClick={() => setTeams([...cfg.teams, `Tim ${String.fromCharCode(65 + cfg.teams.length)}`])} className="btn-tool w-full">
                <Plus size={15} /> Tambah tim
              </button>
            )}
            <Choice label="Waktu per giliran" value={cfg.seconds} options={[45, 60, 90, 120]} fmt={(v) => `${v} dtk`} onChange={(v) => setCfg({ ...cfg, seconds: v })} />
            <Choice label="Giliran per tim" value={cfg.rounds} options={[2, 3, 4, 5]} fmt={(v) => `${v}x`} onChange={(v) => setCfg({ ...cfg, rounds: v })} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={cfg.skipPenalty} onChange={(e) => setCfg({ ...cfg, skipPenalty: e.target.checked })} />
              Lewati kartu dikurangi 1 poin
            </label>
          </div>
          <div className="min-w-0 space-y-4">
            <div className="space-y-2 rounded-xl border border-line bg-surface p-5">
              <p className="font-medium">Kategori</p>
              <div className="flex flex-wrap gap-2">
                {TABOO_CATEGORIES.map((c) => {
                  const on = cfg.categories.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCfg({ ...cfg, categories: on ? cfg.categories.filter((x) => x !== c) : [...cfg.categories, c] })}
                      className={on ? "btn-tool-solid px-3 py-1.5" : "btn-tool px-3 py-1.5"}
                      aria-pressed={on}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-muted">{TABOO_CARDS.filter((c) => cfg.categories.includes(c.category)).length} kartu dipakai.</p>
            </div>
            <div className="rounded-xl border border-line bg-surface p-5 text-sm text-muted">
              <p className="mb-1 font-medium text-ink">Cara main</p>
              Satu orang dari tim yang dapat giliran memegang HP dan menjelaskan kata di kartu ke timnya, tanpa menyebut kata itu dan 5 kata terlarang di bawahnya. Tidak boleh pakai isyarat
              tangan atau bahasa asing yang terjemahannya langsung. Satu orang dari tim lawan ikut melihat layar dan menekan Terlarang kalau penjelas melanggar.
            </div>
            <button type="button" onClick={startGame} disabled={!cfg.categories.length} className="btn-tool-solid w-full py-3.5">
              <Play size={16} /> Mulai
            </button>
          </div>
        </div>
      </ToolLayout>
    );
  }

  const Scoreboard = () => (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {cfg.teams.map((_, i) => (
        <li key={i} className={`rounded-lg border p-3 text-center ${i === team && phase !== "selesai" ? "border-ink" : "border-line"} bg-surface`}>
          <span className="block truncate text-sm text-muted">{teamName(i)}</span>
          <span className="text-2xl font-semibold tabular-nums">{scores[i] ?? 0}</span>
        </li>
      ))}
    </ul>
  );

  if (phase === "siap") {
    return (
      <ToolLayout title="Kata Terlarang">
        <div className="mx-auto max-w-xl space-y-4">
          <Scoreboard />
          <div className="space-y-3 rounded-xl border-2 border-ink bg-surface p-6 text-center">
            <p className="text-sm text-muted">
              Giliran {turnNo + 1} dari {totalTurns}
            </p>
            <p className="text-2xl font-semibold">{teamName(team)}</p>
            <p className="text-muted">Berikan HP ke penjelas dari {teamName(team)}. Waktunya {cfg.seconds} detik.</p>
            <button type="button" onClick={startTurn} className="btn-tool-solid w-full py-4 text-base">
              <Play size={18} /> Mulai giliran
            </button>
          </div>
          <button type="button" onClick={() => setPhase("setup")} className="btn-tool w-full">
            Ubah pengaturan
          </button>
        </div>
      </ToolLayout>
    );
  }

  if (phase === "main" && deck.current) {
    const c = deck.current;
    const pts = turnPoints(log);
    return (
      <ToolLayout title="Kata Terlarang">
        <div className="mx-auto max-w-md space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted">{teamName(team)}</span>
            <span className={`font-mono text-3xl font-bold tabular-nums ${left <= 10 ? "text-maroon" : ""}`}>{left}</span>
            <span className="tabular-nums text-muted">{pts >= 0 ? `+${pts}` : pts} poin</span>
          </div>
          <div className="overflow-hidden rounded-2xl border-2 border-ink bg-surface text-center">
            <div className="bg-ink px-4 py-6 text-bg">
              <p className="text-xs uppercase tracking-widest opacity-70">{c.category}</p>
              <p className="mt-1 text-3xl font-bold leading-tight sm:text-4xl">{c.word}</p>
            </div>
            <ul className="divide-y divide-line">
              {c.taboo.map((t) => (
                <li key={t} className="py-2.5 text-lg font-medium text-maroon">
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button type="button" onClick={() => mark("terlarang")} className="flex flex-col items-center gap-1 rounded-xl border-2 border-maroon bg-surface py-4 font-semibold text-maroon">
              <Ban size={22} /> Terlarang
            </button>
            <button type="button" onClick={() => mark("lewat")} className="flex flex-col items-center gap-1 rounded-xl border-2 border-line bg-surface py-4 font-semibold">
              <SkipForward size={22} /> Lewati
            </button>
            <button type="button" onClick={() => mark("benar")} className="flex flex-col items-center gap-1 rounded-xl border-2 border-term bg-term py-4 font-semibold text-bg">
              <Check size={22} /> Benar
            </button>
          </div>
        </div>
      </ToolLayout>
    );
  }

  if (phase === "rekap") {
    const pts = turnPoints(log);
    return (
      <ToolLayout title="Kata Terlarang">
        <div className="mx-auto max-w-md space-y-4">
          <div className="rounded-xl border-2 border-ink bg-surface p-5 text-center">
            <p className="text-sm text-muted">Waktu habis</p>
            <p className="text-2xl font-semibold">
              {teamName(team)} {pts >= 0 ? `+${pts}` : pts} poin
            </p>
          </div>
          {log.length > 0 && (
            <ul className="divide-y divide-line rounded-xl border border-line bg-surface text-sm">
              {log.map((x, i) => (
                <li key={i} className="flex items-center justify-between p-3">
                  <span>{x.word}</span>
                  <span className={x.result === "benar" ? "text-term" : x.result === "terlarang" ? "text-maroon" : "text-muted"}>{x.result}</span>
                </li>
              ))}
            </ul>
          )}
          <button type="button" onClick={nextTurn} className="btn-tool-solid w-full py-3.5">
            {turnNo + 1 >= totalTurns ? "Lihat hasil akhir" : "Lanjut"}
          </button>
        </div>
      </ToolLayout>
    );
  }

  // selesai
  const best = Math.max(...scores);
  const winners = cfg.teams.map((_, i) => i).filter((i) => scores[i] === best);
  return (
    <ToolLayout title="Kata Terlarang">
      <div className="mx-auto max-w-xl space-y-4">
        <div className="rounded-xl border-2 border-ink bg-surface p-6 text-center">
          <Trophy className="mx-auto text-term" />
          <p className="mt-2 text-2xl font-semibold">{winners.length > 1 ? `Seri: ${winners.map(teamName).join(" dan ")}` : `${teamName(winners[0])} menang`}</p>
          <p className="text-muted">{best} poin</p>
        </div>
        <Scoreboard />
        <div className="flex gap-2">
          <button type="button" onClick={startGame} className="btn-tool-solid flex-1">
            <RotateCcw size={15} /> Main lagi
          </button>
          <button type="button" onClick={() => setPhase("setup")} className="btn-tool flex-1">
            Ubah pengaturan
          </button>
        </div>
      </div>
    </ToolLayout>
  );
}

function Choice({ label, value, options, fmt, onChange }: { label: string; value: number; options: number[]; fmt: (v: number) => string; onChange: (v: number) => void }) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">{label}</p>
      <div className="grid grid-cols-4 gap-2">
        {options.map((o) => (
          <button key={o} type="button" onClick={() => onChange(o)} className={value === o ? "btn-tool-solid px-2" : "btn-tool px-2"}>
            {fmt(o)}
          </button>
        ))}
      </div>
    </div>
  );
}
