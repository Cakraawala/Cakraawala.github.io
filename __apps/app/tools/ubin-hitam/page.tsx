"use client";
import { useEffect, useRef, useState } from "react";
import { RotateCcw, Swords, Trophy } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import Arena, { useStartCountdown } from "@/components/Arena";
import { pill } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { TILE_COLS, tileRows } from "@/lib/arcade";
import { beep, buzz, unlockAudio } from "@/lib/sound";

const SOLO_TILES = 50;
const DUEL_TILES = 30;
const VISIBLE = 4;
const PENALTY_MS = 1000;

/** Papan: baris aktif di bawah. Ubin hitam pakai neutral tetap supaya kontras di dua mode. */
function Board({ rows, pos, onTap, bad, className = "" }: { rows: number[]; pos: number; onTap: (col: number) => void; bad: number | null; className?: string }) {
  const view = Array.from({ length: VISIBLE }, (_, k) => pos + VISIBLE - 1 - k); // atas ke bawah
  return (
    <div className={`grid h-full w-full gap-0.5 bg-neutral-300 ${className}`} style={{ gridTemplateRows: `repeat(${VISIBLE}, 1fr)` }}>
      {view.map((ri) => (
        <div key={ri} className="grid grid-cols-4 gap-0.5">
          {Array.from({ length: TILE_COLS }, (_, c) => {
            const black = rows[ri] === c;
            const active = ri === pos;
            const isBad = active && bad === c;
            return (
              <button
                key={c}
                onPointerDown={() => active && onTap(c)}
                aria-label={black ? "Ubin hitam" : "Ubin putih"}
                className={`${ri >= rows.length ? "bg-neutral-100" : isBad ? "bg-red-500" : black ? (active ? "bg-neutral-900" : "bg-neutral-700") : "bg-neutral-50"}`}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

export default function UbinHitamPage() {
  const [best, setBest] = useLocalStorage<number | null>("tiles-best", null);
  const [mode, setMode] = useState<"solo" | "duel">("solo");
  // solo
  const [rows, setRows] = useState<number[]>(() => tileRows(SOLO_TILES, () => 0.3));
  const [pos, setPos] = useState(0);
  const [state, setState] = useState<"idle" | "go" | "won" | "lost">("idle");
  const [bad, setBad] = useState<number | null>(null);
  const [ms, setMs] = useState(0);
  const t0 = useRef(0);
  // duel
  const [open, setOpen] = useState(false);
  const [drows, setDrows] = useState<number[]>([]);
  const [dpos, setDpos] = useState([0, 0]);
  const [frozen, setFrozen] = useState([0, 0]);
  const [dbad, setDbad] = useState<(number | null)[]>([null, null]);
  const [duel, setDuel] = useState<"count" | "go" | "over">("count");
  const cd = useStartCountdown(() => setDuel("go"));

  // papan acak setelah mount (render awal tetap sama dengan HTML statis)
  useEffect(() => setRows(tileRows(SOLO_TILES)), []);
  useEffect(() => {
    if (state !== "go") return;
    const id = setInterval(() => setMs(Date.now() - t0.current), 50);
    return () => clearInterval(id);
  }, [state]);

  const reset = () => {
    setRows(tileRows(SOLO_TILES));
    setPos(0);
    setBad(null);
    setMs(0);
    setState("idle");
  };
  const tapSolo = (c: number) => {
    if (state === "won" || state === "lost") return;
    if (state === "idle") {
      unlockAudio();
      t0.current = Date.now();
      setState("go");
    }
    if (rows[pos] !== c) {
      setBad(c);
      setState("lost");
      buzz(200);
      beep(200, 300, "square", 0.2);
      return;
    }
    beep(520 + (pos % 8) * 40, 40);
    if (pos + 1 >= SOLO_TILES) {
      const time = Date.now() - t0.current;
      setMs(time);
      setState("won");
      if (best === null || time < best) setBest(time);
    }
    setPos(pos + 1);
  };

  const startDuel = () => {
    unlockAudio();
    setDrows(tileRows(DUEL_TILES));
    setDpos([0, 0]);
    setFrozen([0, 0]);
    setDbad([null, null]);
    setDuel("count");
    cd.start();
  };
  const tapDuel = (p: number, c: number) => {
    if (duel !== "go" || Date.now() < frozen[p]) return;
    if (drows[dpos[p]] !== c) {
      buzz(120);
      setFrozen((f) => f.map((v, j) => (j === p ? Date.now() + PENALTY_MS : v)));
      setDbad((b) => b.map((v, j) => (j === p ? c : v)));
      setTimeout(() => setDbad((b) => b.map((v, j) => (j === p ? null : v))), PENALTY_MS);
      return;
    }
    const next = dpos.map((v, j) => (j === p ? v + 1 : v));
    setDpos(next);
    if (next[p] >= DUEL_TILES) {
      setDuel("over");
      beep(880, 300);
    }
  };
  const fmt = (t: number) => (t / 1000).toFixed(2);

  return (
    <ToolLayout title="Ubin Hitam">
      <div className="mx-auto max-w-sm space-y-4">
        <div className="flex gap-2">
          <button onClick={() => setMode("solo")} className={pill(mode === "solo")}>
            Sendiri
          </button>
          <button onClick={() => setMode("duel")} className={pill(mode === "duel")}>
            Adu berdua
          </button>
        </div>

        {mode === "solo" ? (
          <>
            <div className="flex items-center justify-between text-sm text-muted">
              <span>
                {pos}/{SOLO_TILES} ubin
              </span>
              <span className="text-xl font-semibold tabular-nums text-ink">{fmt(ms)} dtk</span>
              <span className="inline-flex items-center gap-1">
                <Trophy size={14} /> {best === null ? "-" : `${fmt(best)} dtk`}
              </span>
            </div>
            <div className="relative aspect-[3/4] overflow-hidden rounded-xl border-2 border-ink" style={{ touchAction: "none" }}>
              <Board rows={rows} pos={Math.min(pos, rows.length)} onTap={tapSolo} bad={bad} />
              {state === "idle" && <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-sm font-semibold text-neutral-50 mix-blend-difference">Ketuk ubin hitam paling bawah untuk mulai</p>}
              {(state === "won" || state === "lost") && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-neutral-950/80 text-center text-neutral-50">
                  <p className="text-3xl font-bold">{state === "won" ? `${fmt(ms)} detik` : "Kena ubin putih"}</p>
                  {state === "won" && best === ms && <p>Rekor baru</p>}
                  {state === "lost" && (
                    <p className="text-sm opacity-80">
                      Sampai ubin ke-{pos + 1} dari {SOLO_TILES}
                    </p>
                  )}
                  <button onClick={reset} className="inline-flex items-center gap-2 rounded-full bg-neutral-50 px-5 py-2.5 font-semibold text-neutral-950">
                    <RotateCcw size={16} /> Ulang
                  </button>
                </div>
              )}
            </div>
            <p className="text-center text-sm text-muted">Ketuk {SOLO_TILES} ubin hitam secepatnya. Sekali kena putih, selesai.</p>
          </>
        ) : (
          <div className="space-y-3 rounded-xl border border-line bg-surface p-5">
            <p className="text-sm text-muted">
              HP di tengah, masing-masing satu papan. Siapa duluan menghabiskan {DUEL_TILES} ubin hitam, menang. Salah ketuk: papanmu terkunci 1 detik.
            </p>
            <button
              onClick={() => {
                setOpen(true);
                startDuel();
              }}
              className="btn-tool-solid w-full py-3.5"
            >
              <Swords size={16} /> Mulai adu
            </button>
          </div>
        )}
      </div>

      {open && (
        <Arena onExit={() => setOpen(false)}>
          <div className="flex h-full flex-col gap-1 bg-neutral-950">
            {[0, 1].map((p) => (
              <div key={p} className={`relative flex-1 ${p === 0 ? "rotate-180" : ""}`}>
                <Board rows={drows} pos={Math.min(dpos[p], drows.length)} onTap={(c) => tapDuel(p, c)} bad={dbad[p]} />
                <div className="pointer-events-none absolute left-2 top-2 rounded bg-neutral-950/70 px-2 py-1 text-sm font-semibold tabular-nums text-neutral-50">
                  {dpos[p]}/{DUEL_TILES}
                </div>
                {duel === "count" && <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-7xl font-bold text-neutral-50 mix-blend-difference">{cd.count}</p>}
                {duel === "over" && <p className="pointer-events-none absolute inset-0 flex items-center justify-center bg-neutral-950/70 text-4xl font-bold text-neutral-50">{dpos[p] >= DUEL_TILES ? "MENANG" : "KALAH"}</p>}
              </div>
            ))}
          </div>
          {duel === "over" && (
            <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
              <button onClick={startDuel} className="inline-flex items-center gap-2 rounded-full bg-neutral-50 px-5 py-3 font-semibold text-neutral-950">
                <RotateCcw size={16} /> Lagi
              </button>
            </div>
          )}
        </Arena>
      )}
    </ToolLayout>
  );
}
