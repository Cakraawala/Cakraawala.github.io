"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, BellOff, Flag, Pause, Play, RotateCcw, SkipForward, Timer, Hourglass, Apple } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ToolTabs from "@/components/ToolTabs";
import CopyButton from "@/components/CopyButton";
import { pill } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { beep, unlockAudio } from "@/lib/sound";
import { fmtClock, fmtStopwatch, nextPomo, pomoMinutes, POMO_DEFAULT, toMs, type PomoConfig, type PomoPhase } from "@/lib/timer";

const TABS = [
  { key: "pomodoro", label: "Pomodoro", icon: Apple },
  { key: "mundur", label: "Hitung mundur", icon: Hourglass },
  { key: "stopwatch", label: "Stopwatch", icon: Timer },
] as const;
type Tab = (typeof TABS)[number]["key"];

/** Re-render every `ms` while active. */
function useTick(active: boolean, ms = 200) {
  const [, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setN((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [active, ms]);
}

function alarm(title: string, body: string, notify: boolean) {
  [0, 350, 700, 1400, 1750, 2100].forEach((d) => setTimeout(() => beep(880, 220, "square", 0.12), d));
  if (notify && typeof Notification !== "undefined" && Notification.permission === "granted") {
    try {
      new Notification(title, { body });
    } catch {
      /* some mobile browsers only allow notifications from a service worker */
    }
  }
}

/** A countdown that survives background tabs: stores the end time, not the remaining seconds. */
function useCountdown(onEnd: () => void) {
  const [endAt, setEndAt] = useState<number | null>(null);
  const [left, setLeft] = useState(0);
  const ended = useRef(onEnd);
  ended.current = onEnd;
  useTick(endAt !== null);
  const remaining = endAt !== null ? Math.max(0, endAt - Date.now()) : left;
  useEffect(() => {
    if (endAt !== null && remaining === 0) {
      setEndAt(null);
      setLeft(0);
      ended.current();
    }
  }, [endAt, remaining]);
  return {
    running: endAt !== null,
    remaining,
    start: (ms: number) => setEndAt(Date.now() + ms),
    pause: () => {
      if (endAt === null) return;
      setLeft(Math.max(0, endAt - Date.now()));
      setEndAt(null);
    },
    set: (ms: number) => {
      setEndAt(null);
      setLeft(ms);
    },
  };
}

function NotifyToggle({ on, set }: { on: boolean; set: (v: boolean) => void }) {
  const toggle = async () => {
    if (!on && typeof Notification !== "undefined" && Notification.permission === "default") await Notification.requestPermission();
    set(!on);
  };
  const denied = typeof Notification !== "undefined" && Notification.permission === "denied";
  return (
    <button onClick={toggle} aria-pressed={on} className={pill(on)} title={denied ? "Notifikasi diblokir di pengaturan browser" : undefined}>
      {on ? <Bell size={14} className="inline" /> : <BellOff size={14} className="inline" />} Notifikasi{denied ? " (diblokir)" : ""}
    </button>
  );
}

const big = "text-center text-7xl font-bold tabular-nums tracking-tight sm:text-8xl";

/* ---------- Pomodoro ---------- */

function Pomodoro({ notify, setNotify }: { notify: boolean; setNotify: (v: boolean) => void }) {
  const [cfg, setCfg] = useLocalStorage<PomoConfig>("timer-pomo", POMO_DEFAULT);
  const [phase, setPhase] = useState<PomoPhase>("fokus");
  const [done, setDone] = useState(0);
  const [auto, setAuto] = useLocalStorage("timer-pomo-auto", false);
  const c = { ...POMO_DEFAULT, ...cfg };
  const timer = useCountdown(() => advance(true));
  const fresh = !timer.running && timer.remaining === 0;
  const shown = fresh ? pomoMinutes(phase, c) * 60000 : timer.remaining;

  function advance(fromTimer: boolean) {
    const d = phase === "fokus" ? done + 1 : done;
    const next = nextPomo(phase, d, c);
    setDone(d);
    setPhase(next);
    if (fromTimer) alarm(phase === "fokus" ? "Waktunya istirahat" : "Waktunya fokus lagi", `${next === "fokus" ? "Fokus" : next === "panjang" ? "Istirahat panjang" : "Istirahat"} ${pomoMinutes(next, c)} menit`, notify);
    if (fromTimer && auto) timer.start(pomoMinutes(next, c) * 60000);
    else timer.set(0);
  }

  // show the countdown in the browser tab while running, restore the page title afterwards
  const pageTitle = useRef("");
  useEffect(() => {
    pageTitle.current = document.title;
    return () => void (document.title = pageTitle.current);
  }, []);
  useEffect(() => {
    if (pageTitle.current) document.title = timer.running ? `${fmtClock(shown)} ${phase === "fokus" ? "Fokus" : "Istirahat"}` : pageTitle.current;
  });

  const label = phase === "fokus" ? "Fokus" : phase === "istirahat" ? "Istirahat" : "Istirahat panjang";
  const num = (k: keyof PomoConfig, l: string) => (
    <label className="text-sm">
      <span className="text-muted">{l}</span>
      <input
        type="number"
        min={1}
        max={180}
        value={c[k]}
        onChange={(e) => setCfg({ ...c, [k]: Math.max(1, Math.min(180, Number(e.target.value) || 1)) })}
        className="mt-1 w-full rounded-md border border-line bg-bg px-3 py-2 focus:border-ink focus:outline-none"
      />
    </label>
  );

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className={`space-y-2 rounded-xl border-2 p-8 ${phase === "fokus" ? "border-ink bg-surface" : "border-term bg-term/10"}`}>
        <p className="text-center font-semibold">{label}</p>
        <p className={big} aria-live="off">
          {fmtClock(shown)}
        </p>
        <p className="text-center text-sm text-muted">Sesi fokus selesai hari ini: {done}</p>
      </div>
      <div className="grid grid-cols-[1fr_auto_auto] gap-2">
        <button
          onClick={() => {
            unlockAudio();
            if (timer.running) timer.pause();
            else timer.start(fresh ? pomoMinutes(phase, c) * 60000 : timer.remaining);
          }}
          className="btn-tool-solid py-3.5"
        >
          {timer.running ? <Pause size={16} /> : <Play size={16} />} {timer.running ? "Jeda" : fresh ? "Mulai" : "Lanjut"}
        </button>
        <button onClick={() => advance(false)} className="btn-tool" aria-label="Lewati ke sesi berikutnya">
          <SkipForward size={16} />
        </button>
        <button
          onClick={() => {
            timer.set(0);
            setPhase("fokus");
            setDone(0);
          }}
          className="btn-tool"
          aria-label="Reset"
        >
          <RotateCcw size={16} />
        </button>
      </div>
      <details className="rounded-xl border border-line bg-surface p-4">
        <summary className="cursor-pointer text-sm font-medium">Pengaturan</summary>
        <div className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {num("focus", "Fokus (menit)")}
            {num("short", "Istirahat")}
            {num("long", "Istirahat panjang")}
            {num("every", "Panjang tiap")}
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setAuto(!auto)} aria-pressed={auto} className={pill(auto)}>
              Lanjut otomatis
            </button>
            <NotifyToggle on={notify} set={setNotify} />
          </div>
        </div>
      </details>
    </div>
  );
}

/* ---------- Hitung mundur ---------- */

const PRESETS = [1, 3, 5, 10, 15, 30, 60];

function Countdown({ notify, setNotify }: { notify: boolean; setNotify: (v: boolean) => void }) {
  const [f, setF] = useLocalStorage("timer-countdown", { h: "0", m: "5", s: "0" });
  const [finished, setFinished] = useState(false);
  const timer = useCountdown(() => {
    setFinished(true);
    alarm("Waktu habis", "Hitung mundur selesai", notify);
  });
  const total = toMs(f.h, f.m, f.s);
  const fresh = !timer.running && timer.remaining === 0;
  const shown = fresh ? total : timer.remaining;
  const field = (k: "h" | "m" | "s", l: string) => (
    <label className="text-sm">
      <span className="text-muted">{l}</span>
      <input
        value={f[k]}
        onChange={(e) => setF({ ...f, [k]: e.target.value.replace(/\D/g, "").slice(0, 3) })}
        inputMode="numeric"
        disabled={!fresh}
        className="mt-1 w-full rounded-md border border-line bg-bg px-3 py-2 text-center text-lg tabular-nums focus:border-ink focus:outline-none disabled:opacity-50"
      />
    </label>
  );
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className={`rounded-xl border-2 p-8 ${finished ? "border-maroon bg-maroon text-bg" : "border-ink bg-surface"}`}>
        <p className={big}>{finished ? "0:00" : fmtClock(shown)}</p>
        {finished && <p className="mt-2 text-center font-semibold">Waktu habis</p>}
      </div>
      {fresh && (
        <>
          <div className="grid grid-cols-3 gap-3">
            {field("h", "Jam")}
            {field("m", "Menit")}
            {field("s", "Detik")}
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button key={p} onClick={() => setF({ h: String(Math.floor(p / 60)), m: String(p % 60), s: "0" })} className={pill(total === p * 60000)}>
                {p} mnt
              </button>
            ))}
          </div>
        </>
      )}
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <button
          onClick={() => {
            unlockAudio();
            setFinished(false);
            if (timer.running) timer.pause();
            else timer.start(fresh ? total : timer.remaining);
          }}
          disabled={fresh && total === 0}
          className="btn-tool-solid py-3.5 disabled:opacity-50"
        >
          {timer.running ? <Pause size={16} /> : <Play size={16} />} {timer.running ? "Jeda" : fresh ? "Mulai" : "Lanjut"}
        </button>
        <button
          onClick={() => {
            timer.set(0);
            setFinished(false);
          }}
          className="btn-tool"
          aria-label="Reset"
        >
          <RotateCcw size={16} />
        </button>
      </div>
      <NotifyToggle on={notify} set={setNotify} />
    </div>
  );
}

/* ---------- Stopwatch ---------- */

function Stopwatch() {
  const [startAt, setStartAt] = useState<number | null>(null);
  const [acc, setAcc] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  useTick(startAt !== null, 47);
  const elapsed = acc + (startAt !== null ? Date.now() - startAt : 0);
  const splits = laps.map((t, i) => t - (laps[i - 1] ?? 0));
  const fastest = splits.length > 1 ? Math.min(...splits) : -1;
  const slowest = splits.length > 1 ? Math.max(...splits) : -1;
  const lapText = laps.map((t, i) => `Lap ${i + 1}\t${fmtStopwatch(splits[i])}\t${fmtStopwatch(t)}`).join("\n");

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="rounded-xl border-2 border-ink bg-surface p-8">
        <p className={big}>{fmtStopwatch(elapsed)}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => {
            if (startAt !== null) {
              setAcc(elapsed);
              setStartAt(null);
            } else setStartAt(Date.now());
          }}
          className="btn-tool-solid py-3.5"
        >
          {startAt !== null ? <Pause size={16} /> : <Play size={16} />} {startAt !== null ? "Jeda" : elapsed ? "Lanjut" : "Mulai"}
        </button>
        {startAt !== null ? (
          <button onClick={() => setLaps((l) => [...l, elapsed])} className="btn-tool py-3.5">
            <Flag size={16} /> Lap
          </button>
        ) : (
          <button
            onClick={() => {
              setAcc(0);
              setLaps([]);
            }}
            disabled={!elapsed}
            className="btn-tool py-3.5 disabled:opacity-50"
          >
            <RotateCcw size={16} /> Reset
          </button>
        )}
      </div>
      {laps.length > 0 && (
        <div className="space-y-2">
          <div className="flex justify-end">
            <CopyButton text={lapText} label="Salin lap" />
          </div>
          <table className="w-full text-sm tabular-nums">
            <thead className="text-muted">
              <tr className="border-b border-line">
                <th className="py-2 text-left font-normal">Lap</th>
                <th className="py-2 text-right font-normal">Waktu lap</th>
                <th className="py-2 text-right font-normal">Total</th>
              </tr>
            </thead>
            <tbody>
              {[...laps].reverse().map((t, ri) => {
                const i = laps.length - 1 - ri;
                const tone = splits[i] === fastest ? "text-term" : splits[i] === slowest ? "text-maroon" : "";
                return (
                  <tr key={i} className="border-b border-line/60">
                    <td className="py-2">{i + 1}</td>
                    <td className={`py-2 text-right ${tone}`}>{fmtStopwatch(splits[i])}</td>
                    <td className="py-2 text-right text-muted">{fmtStopwatch(t)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function TimerPage() {
  const [tab, setTab] = useState<Tab>("pomodoro");
  const [notify, setNotify] = useLocalStorage("timer-notify", false);
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (TABS.some((t) => t.key === h)) setTab(h as Tab);
  }, []);
  const pick = (k: Tab) => {
    setTab(k);
    history.replaceState(null, "", `#${k}`);
  };
  return (
    <ToolLayout title="Timer & Pomodoro">
      <div className="space-y-6">
        <ToolTabs tabs={[...TABS]} value={tab} onChange={pick} label="Pilih timer" />
        {/* all three stay mounted so a running timer keeps going when you switch tabs */}
        <div hidden={tab !== "pomodoro"}>
          <Pomodoro notify={notify} setNotify={setNotify} />
        </div>
        <div hidden={tab !== "mundur"}>
          <Countdown notify={notify} setNotify={setNotify} />
        </div>
        <div hidden={tab !== "stopwatch"}>
          <Stopwatch />
        </div>
        <p className="text-center text-xs text-muted">Biarkan tab ini terbuka. Waktu tetap dihitung kalau kamu pindah tab, tapi bunyi alarm butuh halaman ini masih terbuka.</p>
      </div>
    </ToolLayout>
  );
}
