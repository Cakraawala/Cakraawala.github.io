"use client";

import { useEffect, useRef, useState } from "react";
import { Bomb, Flag, Pickaxe, RotateCcw, Timer, Trophy } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ShareResultButton from "@/components/ShareResultButton";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { RANJAU_LEVELS, chord, flagsLeft, isCleared, makeBoard, reveal, type Board, type CellState, type RanjauLevel } from "@/lib/ranjau";
import { buzz } from "@/lib/sound";

const NUM_COLOR = ["", "text-sky-400", "text-term", "text-maroon", "text-violet-400", "text-amber-400", "text-cyan-400", "text-ink", "text-muted"];

type Status = "siap" | "main" | "kalah" | "menang";

export default function SapuRanjauPage() {
  const [level, setLevel] = useLocalStorage<RanjauLevel>("sr-level", "mudah");
  const [best, setBest] = useLocalStorage<Partial<Record<RanjauLevel, number>>>("sr-best", {});
  const cfg = RANJAU_LEVELS[level];
  const [board, setBoard] = useState<Board | null>(null);
  const [state, setState] = useState<CellState[]>(() => new Array(cfg.rows * cfg.cols).fill(0));
  const [status, setStatus] = useState<Status>("siap");
  const [flagMode, setFlagMode] = useState(false);
  const [hit, setHit] = useState<number | null>(null);
  const [start, setStart] = useState(0);
  const [now, setNow] = useState(0);
  const press = useRef<{ t: ReturnType<typeof setTimeout>; fired: boolean } | null>(null);

  const reset = (lv: RanjauLevel = level) => {
    const c = RANJAU_LEVELS[lv];
    setBoard(null);
    setState(new Array(c.rows * c.cols).fill(0));
    setStatus("siap");
    setHit(null);
    setNow(0);
  };

  useEffect(() => {
    reset(level);
  }, [level]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (status !== "main") return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [status]);

  const elapsed = status === "siap" ? 0 : Math.max(0, (status === "main" ? now || Date.now() : now) - start);
  const secs = Math.floor(elapsed / 1000);

  const toggleFlag = (i: number) => {
    if (status === "kalah" || status === "menang" || state[i] === 1) return;
    const s = [...state];
    s[i] = s[i] === 2 ? 0 : 2;
    setState(s);
    buzz(15);
  };

  const open = (i: number) => {
    if (status === "kalah" || status === "menang") return;
    if (state[i] === 2) return;
    let b = board;
    let t0 = start;
    if (!b) {
      b = makeBoard(cfg.rows, cfg.cols, cfg.mines, i);
      setBoard(b);
      t0 = Date.now();
      setStart(t0);
      setNow(t0);
      setStatus("main");
    }
    const r = state[i] === 1 ? chord(b, state, i) : reveal(b, state, i);
    setState(r.state);
    if (r.boom) {
      setStatus("kalah");
      setHit(i);
      setNow(Date.now());
      buzz([80, 60, 160]);
      return;
    }
    if (isCleared(b, r.state)) {
      const t = Date.now();
      setNow(t);
      setStatus("menang");
      setState(r.state.map((v, k) => (b!.mines[k] ? 2 : v)));
      const ms = t - t0;
      if (!best[level] || ms < best[level]!) setBest({ ...best, [level]: ms });
    }
  };

  const onCell = (i: number) => {
    if (press.current?.fired) return;
    if (flagMode && state[i] !== 1) toggleFlag(i);
    else open(i);
  };

  const startPress = (i: number) => {
    const t = setTimeout(() => {
      if (press.current) press.current.fired = true;
      toggleFlag(i);
    }, 420);
    press.current = { t, fired: false };
  };
  const endPress = () => {
    if (press.current) clearTimeout(press.current.t);
    // keep `fired` until the click event that follows the touch has been ignored
    setTimeout(() => (press.current = null), 0);
  };

  const left = board ? flagsLeft(board, state) : cfg.mines - state.filter((s) => s === 2).length;
  const over = status === "kalah" || status === "menang";

  return (
    <ToolLayout title="Sapu Ranjau">
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(RANJAU_LEVELS) as RanjauLevel[]).map((k) => (
            <button key={k} type="button" onClick={() => setLevel(k)} className={level === k ? "btn-tool-solid" : "btn-tool"}>
              {RANJAU_LEVELS[k].label}
            </button>
          ))}
          <span className="ml-auto text-sm text-muted">
            {cfg.cols}x{cfg.rows}, {cfg.mines} ranjau
          </span>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-line bg-surface p-3">
          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
            <Flag size={16} className="text-maroon" /> {left}
          </span>
          <button type="button" onClick={() => reset()} className="btn-tool" aria-label="Main ulang">
            <RotateCcw size={15} /> Ulang
          </button>
          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
            <Timer size={16} /> {secs}
          </span>
        </div>

        <div className="flex gap-2 sm:hidden">
          <button type="button" onClick={() => setFlagMode(false)} className={`flex-1 ${!flagMode ? "btn-tool-solid" : "btn-tool"}`} aria-pressed={!flagMode}>
            <Pickaxe size={15} /> Buka
          </button>
          <button type="button" onClick={() => setFlagMode(true)} className={`flex-1 ${flagMode ? "btn-tool-solid" : "btn-tool"}`} aria-pressed={flagMode}>
            <Flag size={15} /> Bendera
          </button>
        </div>

        <div className="mx-auto w-full select-none" style={{ maxWidth: cfg.cols * 36 }}>
          <div
            className="grid overflow-hidden rounded-lg border-2 border-ink"
            style={{ gridTemplateColumns: `repeat(${cfg.cols}, minmax(0, 1fr))` }}
            onContextMenu={(e) => e.preventDefault()}
            role="grid"
            aria-label="Papan ranjau"
          >
            {state.map((s, i) => {
              const mine = board?.mines[i];
              const n = board?.counts[i] ?? 0;
              const showMine = over && mine && s !== 2;
              const wrongFlag = status === "kalah" && s === 2 && !mine;
              const opened = s === 1 || showMine;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => onCell(i)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    toggleFlag(i);
                  }}
                  onTouchStart={() => startPress(i)}
                  onTouchEnd={endPress}
                  onTouchMove={endPress}
                  aria-label={s === 2 ? "bendera" : s === 1 ? (mine ? "ranjau" : n ? `${n}` : "kosong") : "tertutup"}
                  className={`grid aspect-square place-items-center border-b border-r border-line font-mono text-xs font-bold sm:text-sm ${
                    opened ? (i === hit ? "bg-maroon/30" : "bg-bg") : "bg-ink/15 hover:bg-ink/25"
                  } ${NUM_COLOR[n] ?? ""}`}
                >
                  {s === 2 && !wrongFlag && <Flag className="h-3/5 w-3/5 text-maroon" />}
                  {wrongFlag && <span className="text-maroon line-through">X</span>}
                  {showMine && <Bomb className="h-3/5 w-3/5 text-ink" />}
                  {s === 1 && !mine && n > 0 && n}
                </button>
              );
            })}
          </div>
        </div>

        {over && (
          <div className="rounded-xl border-2 border-ink bg-surface p-5 text-center">
            {status === "menang" ? (
              <>
                <Trophy className="mx-auto text-term" />
                <p className="mt-1 text-lg font-semibold">Bersih dalam {secs} detik</p>
                <p className="text-sm text-muted">Rekor {cfg.label.toLowerCase()}: {best[level] ? Math.floor(best[level]! / 1000) : secs} detik</p>
              </>
            ) : (
              <p className="text-lg font-semibold">Kena ranjau. Coba lagi.</p>
            )}
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => reset()} className="btn-tool-solid">
                <RotateCcw size={15} /> Main lagi
              </button>
              {status === "menang" && (
                <ShareResultButton
                  label="Bagikan"
                  filename="sapu-ranjau"
                  text={`Aku menyapu bersih Sapu Ranjau ${cfg.label} dalam ${secs} detik.`}
                  card={{ kicker: "Sapu Ranjau", headline: `${secs} detik`, sub: `Level ${cfg.label}, ${cfg.mines} ranjau`, path: "/tools/sapu-ranjau", tone: "term" }}
                />
              )}
            </div>
          </div>
        )}

        <p className="text-sm text-muted">
          Angka = jumlah ranjau di 8 kotak sekitarnya. Klik pertama selalu aman. Pasang bendera dengan klik kanan, tekan lama, atau mode Bendera di HP. Klik angka yang benderanya sudah pas untuk membuka
          sekitarnya sekaligus.
        </p>
      </div>
    </ToolLayout>
  );
}
