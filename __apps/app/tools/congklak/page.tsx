"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, RotateCcw, Users } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ToolTabs from "@/components/ToolTabs";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { holesOf, nextPlayer, pickMove, settle, sow, startBoard, storeOf, type CongklakLevel, type Player, type Step } from "@/lib/congklak";
import { beep } from "@/lib/sound";

type Mode = "komputer" | "teman";
type Speed = "normal" | "cepat" | "langsung";
const SPEED_MS: Record<Speed, number> = { normal: 110, cepat: 40, langsung: 0 };
const LEVELS: { key: CongklakLevel; label: string }[] = [
  { key: "mudah", label: "Mudah" },
  { key: "sedang", label: "Sedang" },
  { key: "sulit", label: "Sulit" },
];

export default function CongklakPage() {
  const [mode, setMode] = useLocalStorage<Mode>("ck-mode", "komputer");
  const [level, setLevel] = useLocalStorage<CongklakLevel>("ck-level", "sedang");
  const [speed, setSpeed] = useLocalStorage<Speed>("ck-speed", "normal");
  const [names, setNames] = useLocalStorage<[string, string]>("ck-names", ["Pemain 1", "Pemain 2"]);
  const [board, setBoard] = useState<number[]>(() => startBoard());
  const [turn, setTurn] = useState<Player | null>(0);
  const [anim, setAnim] = useState<Step | null>(null);
  const [msg, setMsg] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cpu = mode === "komputer";
  const name = (p: Player) => (cpu ? (p === 0 ? "Kamu" : "Komputer") : names[p] || `Pemain ${p + 1}`);
  const over = turn === null;
  const shown = anim?.board ?? board;

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const move = (p: Player, hole: number) => {
    if (anim || turn !== p || !board[hole]) return;
    const r = sow(board, p, hole);
    const finish = () => {
      setAnim(null);
      const nxt = nextPlayer(r.board, p, r.extra);
      if (nxt === null) {
        setBoard(settle(r.board));
        setTurn(null);
        setMsg("");
        return;
      }
      setBoard(r.board);
      setTurn(nxt);
      setMsg(r.captured ? `${name(p)} menembak ${r.captured} biji.` : r.extra && nxt === p ? `${name(p)} berhenti di lumbung, jalan lagi.` : "");
    };
    const ms = SPEED_MS[speed];
    if (!ms) return finish();
    let k = 0;
    const tick = () => {
      const s = r.steps[k];
      setAnim(s);
      if (s.note === "tembak") beep(300, 160, "square", 0.08);
      else if (s.note !== "ambil") beep(620 + (s.pos % 8) * 30, 35, "sine", 0.05);
      k++;
      timer.current = setTimeout(k < r.steps.length ? tick : finish, s.note ? ms * 3 : ms);
    };
    tick();
  };

  // computer plays player 1 (top row)
  useEffect(() => {
    if (!cpu || turn !== 1 || anim) return;
    const id = setTimeout(() => move(1, pickMove(board, 1, level)), 600);
    return () => clearTimeout(id);
  }, [cpu, turn, anim, board, level]); // eslint-disable-line react-hooks/exhaustive-deps

  const reset = () => {
    if (timer.current) clearTimeout(timer.current);
    setAnim(null);
    setBoard(startBoard());
    setTurn(0);
    setMsg("");
  };

  const s0 = shown[storeOf(0)];
  const s1 = shown[storeOf(1)];
  const result = over ? (s0 === s1 ? "Seri." : `${name(s0 > s1 ? 0 : 1)} menang, ${Math.max(s0, s1)} lawan ${Math.min(s0, s1)}.`) : "";

  const Hole = ({ i, p }: { i: number; p: Player }) => {
    const clickable = !anim && turn === p && !(cpu && p === 1) && board[i] > 0;
    const active = anim?.pos === i;
    return (
      <button
        type="button"
        onClick={() => move(p, i)}
        disabled={!clickable}
        aria-label={`Lubang ${p === 0 ? i + 1 : i - 7} ${name(p)}, ${shown[i]} biji`}
        className={`relative flex aspect-square w-full flex-col items-center justify-center overflow-hidden rounded-full border-2 bg-bg transition-colors ${
          active ? "border-maroon" : clickable ? "border-ink hover:bg-ink/10" : "border-line"
        }`}
      >
        <Seeds n={shown[i]} />
        <span className="absolute bottom-0 text-[0.65rem] font-semibold tabular-nums sm:-bottom-0.5 sm:text-sm">{shown[i]}</span>
      </button>
    );
  };

  const Store = ({ p }: { p: Player }) => (
    <div
      className={`flex h-full min-h-28 w-full flex-col items-center justify-center rounded-full border-2 bg-bg px-1 ${anim?.pos === storeOf(p) ? "border-maroon" : turn === p ? "border-ink" : "border-line"}`}
      aria-label={`Lumbung ${name(p)}, ${shown[storeOf(p)]} biji`}
    >
      <span className="text-xl font-bold tabular-nums sm:text-2xl">{shown[storeOf(p)]}</span>
      <span className="hidden text-[0.65rem] text-muted sm:block">lumbung</span>
    </div>
  );

  return (
    <ToolLayout title="Congklak">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <ToolTabs
            label="Mode"
            value={mode}
            onChange={(m) => {
              setMode(m);
              reset();
            }}
            tabs={[
              { key: "komputer", label: "Lawan komputer", icon: Bot },
              { key: "teman", label: "2 pemain", icon: Users },
            ]}
          />
          <button type="button" onClick={reset} className="btn-tool ml-auto">
            <RotateCcw size={15} /> Ulang
          </button>
        </div>

        <p className="min-h-6 text-center font-medium" role="status">
          {over ? result : anim ? `Biji di tangan: ${anim.hand}` : msg || `Giliran ${name(turn!)}${cpu && turn === 1 ? "..." : ""}`}
        </p>

        <div className="rounded-[2.5rem] border-2 border-ink bg-amber-700/15 p-2 sm:p-4">
          <p className={`mb-1 text-center text-xs ${turn === 1 ? "font-semibold" : "text-muted"}`}>{name(1)}</p>
          <div className="grid grid-cols-[minmax(0,1.3fr)_repeat(7,minmax(0,1fr))_minmax(0,1.3fr)] items-center gap-1 sm:gap-2">
            <div className="row-span-2 self-stretch">
              <Store p={1} />
            </div>
            {[...holesOf(1)].reverse().map((i) => (
              <Hole key={i} i={i} p={1} />
            ))}
            <div className="row-span-2 self-stretch">
              <Store p={0} />
            </div>
            {holesOf(0).map((i) => (
              <Hole key={i} i={i} p={0} />
            ))}
          </div>
          <p className={`mt-1 text-center text-xs ${turn === 0 ? "font-semibold" : "text-muted"}`}>{name(0)}</p>
        </div>

        {over && (
          <div className="flex justify-center">
            <button type="button" onClick={reset} className="btn-tool-solid">
              <RotateCcw size={15} /> Main lagi
            </button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-line bg-surface p-4 text-sm">
            {cpu ? (
              <>
                <p className="font-medium">Level komputer</p>
                <div className="grid grid-cols-3 gap-2">
                  {LEVELS.map((l) => (
                    <button key={l.key} type="button" onClick={() => setLevel(l.key)} className={level === l.key ? "btn-tool-solid" : "btn-tool"}>
                      {l.label}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p className="font-medium">Nama pemain</p>
                {[0, 1].map((k) => (
                  <input
                    key={k}
                    value={names[k]}
                    onChange={(e) => {
                      const n = [...names] as [string, string];
                      n[k] = e.target.value.slice(0, 20);
                      setNames(n);
                    }}
                    aria-label={`Nama pemain ${k + 1}`}
                    className="w-full rounded-lg border border-line bg-bg px-3 py-2"
                  />
                ))}
                <p className="text-xs text-muted">Pemain 1 baris bawah, Pemain 2 baris atas.</p>
              </>
            )}
            <p className="font-medium">Kecepatan animasi</p>
            <div className="grid grid-cols-3 gap-2">
              {(["normal", "cepat", "langsung"] as Speed[]).map((s) => (
                <button key={s} type="button" onClick={() => setSpeed(s)} className={speed === s ? "btn-tool-solid" : "btn-tool"}>
                  {s[0].toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-line bg-surface p-4 text-sm">
            <p className="mb-2 font-medium">Aturan yang dipakai</p>
            <ul className="list-disc space-y-1 pl-5 text-muted">
              <li>Tiap lubang mulai dengan 7 biji. Ambil semua biji dari satu lubangmu, taburkan satu-satu ke kanan, lalu ke baris lawan. Lumbung lawan dilewati.</li>
              <li>Biji terakhir masuk lumbungmu: jalan lagi.</li>
              <li>Biji terakhir jatuh di lubang berisi: ambil semua biji di sana dan lanjut menabur.</li>
              <li>Biji terakhir jatuh di lubang kosong milikmu: tembak, ambil biji di lubang lawan yang berhadapan masuk ke lumbungmu.</li>
              <li>Biji terakhir jatuh di lubang kosong milik lawan: giliran selesai.</li>
              <li>Permainan selesai kalau yang dapat giliran tidak punya biji. Sisa biji masuk lumbung pemiliknya, lumbung terbanyak menang.</li>
            </ul>
          </div>
        </div>
      </div>
    </ToolLayout>
  );
}

/** Up to 12 seed dots, the number below says the exact count. */
function Seeds({ n }: { n: number }) {
  const dots = Math.min(n, 12);
  return (
    <span className="flex w-3/4 flex-wrap items-center justify-center gap-[2px] pb-2">
      {Array.from({ length: dots }, (_, k) => (
        <span key={k} className={`h-1 w-1 rounded-full bg-ink/70 sm:h-2 sm:w-2 ${k >= 6 ? "hidden sm:block" : ""}`} />
      ))}
    </span>
  );
}

