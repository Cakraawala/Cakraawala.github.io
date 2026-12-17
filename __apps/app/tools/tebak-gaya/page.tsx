"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Play, RotateCcw, Smartphone, SkipForward, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { useDeck } from "@/lib/useDeck";
import { CHARADE_CATEGORIES, CHARADE_WORDS, type CharadeWord } from "@/data/games/tebak-gaya";
import { isIOSMotion, readTilt } from "@/lib/tilt";
import { beep, boom, buzz, unlockAudio } from "@/lib/sound";

type Phase = "setup" | "hitung" | "main" | "hasil";
type Mark = { word: string; ok: boolean };

export default function TebakGayaPage() {
  const [category, setCategory] = useLocalStorage<string>("tg-category", CHARADE_CATEGORIES[0]);
  const [seconds, setSeconds] = useLocalStorage<number>("tg-seconds", 60);
  const [useTilt, setUseTilt] = useLocalStorage<boolean>("tg-tilt", true);
  const [flip, setFlip] = useLocalStorage<boolean>("tg-flip", false);
  const [phase, setPhase] = useState<Phase>("setup");
  const [count, setCount] = useState(3);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [flash, setFlash] = useState<"benar" | "lewat" | null>(null);
  const [endAt, setEndAt] = useState(0);
  const [now, setNow] = useState(0);
  const [sensorNote, setSensorNote] = useState("");
  const armed = useRef(true);
  const locked = useRef(false);

  const filter = useCallback((w: CharadeWord) => category === "Semua" || w.category === category, [category]);
  const deck = useDeck(CHARADE_WORDS, filter);
  const left = Math.max(0, Math.ceil((endAt - now) / 1000));

  const answer = useCallback(
    (ok: boolean) => {
      if (phase !== "main" || locked.current || !deck.current) return;
      locked.current = true;
      setMarks((m) => [...m, { word: deck.current!.word, ok }]);
      setFlash(ok ? "benar" : "lewat");
      if (ok) beep(760, 160, "sine", 0.12);
      else beep(240, 160, "triangle", 0.1);
      buzz(ok ? 60 : [30, 40, 30]);
      setTimeout(() => {
        setFlash(null);
        deck.draw();
        locked.current = false;
      }, 650);
    },
    [phase, deck],
  );

  // sensors
  useEffect(() => {
    if (phase !== "main" || !useTilt) return;
    const invert = isIOSMotion() !== flip;
    const onMotion = (e: DeviceMotionEvent) => {
      const z = e.accelerationIncludingGravity?.z;
      if (z == null) return;
      const r = readTilt(z, armed.current, invert);
      armed.current = r.armed;
      if (r.action) answer(r.action === "benar");
    };
    window.addEventListener("devicemotion", onMotion);
    return () => window.removeEventListener("devicemotion", onMotion);
  }, [phase, useTilt, flip, answer]);

  // countdown 3-2-1, then the timer
  useEffect(() => {
    if (phase === "hitung") {
      if (count === 0) {
        const t = Date.now();
        setEndAt(t + seconds * 1000);
        setNow(t);
        deck.draw();
        armed.current = false; // wait until the phone is held upright
        setPhase("main");
        return;
      }
      beep(520, 120, "sine", 0.1);
      const id = setTimeout(() => setCount((c) => c - 1), 900);
      return () => clearTimeout(id);
    }
    if (phase === "main") {
      const id = setInterval(() => {
        const t = Date.now();
        setNow(t);
        if (t >= endAt) {
          boom(500);
          buzz([200, 80, 200]);
          setPhase("hasil");
        }
      }, 200);
      return () => clearInterval(id);
    }
  }, [phase, count, endAt]); // eslint-disable-line react-hooks/exhaustive-deps

  // leave full screen when the round is over
  useEffect(() => {
    if (phase === "hasil" || phase === "setup") {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }
  }, [phase]);

  const start = async () => {
    unlockAudio();
    setSensorNote("");
    if (useTilt) {
      const DM = window.DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
      if (!DM) setSensorNote("Sensor gerak tidak tersedia, pakai ketuk layar.");
      else if (DM.requestPermission) {
        try {
          if ((await DM.requestPermission()) !== "granted") setSensorNote("Izin sensor ditolak, pakai ketuk layar.");
        } catch {
          setSensorNote("Izin sensor tidak bisa diminta, pakai ketuk layar.");
        }
      }
    }
    try {
      await document.documentElement.requestFullscreen?.();
      await (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.("landscape");
    } catch {
      /* not supported (iPhone): fine, the layout works upright too */
    }
    deck.reset();
    setMarks([]);
    setCount(3);
    setPhase("hitung");
  };

  const score = marks.filter((m) => m.ok).length;

  if (phase === "setup" || phase === "hasil") {
    return (
      <ToolLayout title="Tebak Gaya">
        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 lg:grid-cols-2">
          {phase === "hasil" && (
            <div className="space-y-3 lg:col-span-2">
              <div className="rounded-xl border-2 border-ink bg-surface p-5 text-center">
                <p className="text-sm text-muted">{category}</p>
                <p className="text-4xl font-bold tabular-nums">{score} benar</p>
                <p className="text-muted">dari {marks.length} kata</p>
              </div>
              {marks.length > 0 && (
                <ul className="grid grid-cols-1 gap-1 rounded-xl border border-line bg-surface p-3 text-sm sm:grid-cols-2">
                  {marks.map((m, i) => (
                    <li key={i} className={`flex items-center gap-2 ${m.ok ? "" : "text-muted line-through"}`}>
                      {m.ok ? <Check size={14} className="shrink-0 text-term" /> : <X size={14} className="shrink-0 text-maroon" />}
                      {m.word}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <div className="min-w-0 space-y-4 rounded-xl border border-line bg-surface p-5">
            <p className="font-medium">Kategori</p>
            <div className="flex flex-wrap gap-2">
              {["Semua", ...CHARADE_CATEGORIES].map((c) => (
                <button key={c} type="button" onClick={() => setCategory(c)} className={category === c ? "btn-tool-solid px-3 py-1.5" : "btn-tool px-3 py-1.5"}>
                  {c}
                </button>
              ))}
            </div>
            <p className="font-medium">Waktu</p>
            <div className="grid grid-cols-3 gap-2">
              {[45, 60, 90].map((s) => (
                <button key={s} type="button" onClick={() => setSeconds(s)} className={seconds === s ? "btn-tool-solid" : "btn-tool"}>
                  {s} dtk
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={useTilt} onChange={(e) => setUseTilt(e.target.checked)} />
              Pakai miring HP (sensor gerak)
            </label>
            {useTilt && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={flip} onChange={(e) => setFlip(e.target.checked)} />
                Balik arah miring (kalau benar dan lewat tertukar)
              </label>
            )}
            <button type="button" onClick={start} className="btn-tool-solid w-full py-3.5">
              {phase === "hasil" ? <RotateCcw size={16} /> : <Play size={16} />} {phase === "hasil" ? "Main lagi" : "Mulai"}
            </button>
            {sensorNote && <p className="text-sm text-maroon">{sensorNote}</p>}
          </div>
          <div className="space-y-2 rounded-xl border border-line bg-surface p-5 text-sm text-muted">
            <p className="flex items-center gap-2 font-medium text-ink">
              <Smartphone size={16} /> Cara main
            </p>
            <p>Satu orang menempelkan HP di dahi dengan layar menghadap teman-teman, tanpa melihat layarnya. Teman-teman memeragakan atau menjelaskan kata di layar tanpa menyebutnya.</p>
            <p>
              <b className="text-ink">Miringkan ke bawah</b> (layar menghadap lantai) kalau tebakanmu benar, <b className="text-ink">miringkan ke atas</b> untuk melewati. Kembalikan HP tegak
              sebelum kata berikutnya.
            </p>
            <p>Tanpa sensor: ketuk sisi kanan layar untuk benar, sisi kiri untuk lewati.</p>
          </div>
        </div>
      </ToolLayout>
    );
  }

  return createPortal(
    <div
      className={`fixed inset-0 z-[70] flex select-none flex-col items-center justify-center p-6 text-center ${
        flash === "benar" ? "bg-term text-bg" : flash === "lewat" ? "bg-maroon text-bg" : "bg-ink text-bg"
      }`}
    >
      {phase === "hitung" ? (
        <>
          <p className="text-lg opacity-80">Tempel HP di dahi</p>
          <p className="text-[7rem] font-bold leading-none tabular-nums">{count || ""}</p>
        </>
      ) : (
        <>
          <p className="absolute left-0 right-0 top-4 font-mono text-2xl font-bold tabular-nums opacity-90">{left}</p>
          <p className="max-w-[90vw] break-words text-5xl font-bold leading-tight sm:text-7xl">{flash === "benar" ? "Benar" : flash === "lewat" ? "Lewat" : deck.current?.word}</p>
          <p className="mt-4 text-sm opacity-70">{deck.current?.category}</p>
          <div className="absolute inset-x-0 bottom-0 top-14 grid grid-cols-2">
            <button type="button" onClick={() => answer(false)} className="flex items-end justify-start p-4 text-sm opacity-60" aria-label="Lewati">
              <SkipForward size={18} className="mr-1" /> Lewati
            </button>
            <button type="button" onClick={() => answer(true)} className="flex items-end justify-end p-4 text-sm opacity-60" aria-label="Benar">
              Benar <Check size={18} className="ml-1" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setPhase("hasil")}
            className="absolute right-3 top-3 z-10 rounded-full p-2 opacity-60"
            aria-label="Berhenti"
          >
            <X size={22} />
          </button>
        </>
      )}
    </div>,
    document.body,
  );
}
