"use client";
import { useCallback, useEffect, useState } from "react";
import { Hash, ImageIcon, RotateCcw, Timer, Trophy, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ShareResultButton from "@/components/ShareResultButton";
import { pill } from "@/components/CalcParts";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { fmtTime } from "@/lib/memory";
import { isSolved, shuffled, slide, slideDir, solved, type Dir } from "@/lib/slidePuzzle";

const SIZES = [3, 4, 5] as const;
type Best = Record<string, { moves: number; time: number }>;
const KEYS: Record<string, Dir> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };

/** Crop the middle square of a photo to 720 px (stays in the browser). */
async function squarePhoto(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = bad;
      i.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement("canvas");
    c.width = c.height = 720;
    const ctx = c.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 720, 720);
    return c.toDataURL("image/jpeg", 0.88);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function MiniPuzzlePage() {
  const [n, setN] = useState<number>(3);
  const [tiles, setTiles] = useState<number[]>(() => solved(3));
  const [moves, setMoves] = useState(0);
  const [startAt, setStartAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [photo, setPhoto] = useState("");
  const [peek, setPeek] = useState(false);
  const [error, setError] = useState("");
  const [best, setBest] = useLocalStorage<Best>("mini-puzzle-best", {});
  const [record, setRecord] = useState(false);
  const [dealt, setDealt] = useState(false);

  const won = dealt && moves > 0 && isSolved(tiles);
  const elapsed = startAt ? Math.max(0, (now - startAt) / 1000) : 0;

  const restart = useCallback((size: number) => {
    setTiles(shuffled(size));
    setMoves(0);
    setStartAt(null);
    setNow(0);
    setRecord(false);
    setDealt(true);
  }, []);

  // shuffle on the client only, so the static HTML has no fixed board
  useEffect(() => restart(n), [n, restart]);

  useEffect(() => {
    if (!startAt || won) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [startAt, won]);

  useEffect(() => {
    if (!won || !startAt) return;
    const time = Math.floor((Date.now() - startAt) / 1000);
    setNow(Date.now());
    const key = String(n);
    const prev = best[key];
    if (!prev || moves < prev.moves || time < prev.time) {
      setBest((b) => ({ ...b, [key]: { moves: Math.min(moves, prev?.moves ?? Infinity), time: Math.min(time, prev?.time ?? Infinity) } }));
      setRecord(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per win
  }, [won]);

  const apply = useCallback(
    (r: { tiles: number[]; moved: number } | null) => {
      if (!r || won) return;
      if (!startAt) {
        setStartAt(Date.now());
        setNow(Date.now());
      }
      setTiles(r.tiles);
      setMoves((m) => m + r.moved);
    },
    [startAt, won]
  );

  // arrow keys (ignored while typing in a field)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const dir = KEYS[e.key];
      if (!dir || (e.target as HTMLElement)?.closest?.("input, textarea, select")) return;
      e.preventDefault();
      apply(slideDir(tiles, n, dir));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tiles, n, apply]);

  const pickPhoto = async (f?: File) => {
    if (!f) return;
    setError("");
    try {
      setPhoto(await squarePhoto(f));
      restart(n);
    } catch {
      setError("Foto ini tidak bisa dibuka. Coba JPG atau PNG.");
    }
  };

  const b = best[String(n)];

  return (
    <ToolLayout title="Mini Puzzle">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm tabular-nums">
            <span>
              Langkah <b>{moves}</b>
            </span>
            <span className="inline-flex items-center gap-1">
              <Timer size={14} /> <b>{fmtTime(elapsed)}</b>
            </span>
            {b && (
              <span className="text-muted">
                Rekor {n}x{n}: {b.moves} langkah, {fmtTime(b.time)}
              </span>
            )}
          </div>

          <div className="relative mx-auto aspect-square w-full max-w-md select-none rounded-xl border-2 border-ink bg-ink/10 p-1.5 touch-manipulation">
            <div className="relative h-full w-full">
              {peek && photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="Gambar utuh" className="h-full w-full rounded-md object-cover" />
              ) : (
                tiles.map((v, i) => {
                  if (v === 0) return null;
                  const home = v - 1;
                  const size = 100 / n;
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => apply(slide(tiles, n, i))}
                      aria-label={`Ubin ${v}`}
                      className={`absolute left-0 top-0 p-[3px] transition-transform duration-150 ease-out`}
                      style={{ width: `${size}%`, height: `${size}%`, transform: `translate(${(i % n) * 100}%, ${Math.floor(i / n) * 100}%)` }}
                    >
                      <span
                        className={`flex h-full w-full items-center justify-center rounded-md border font-bold tabular-nums ${
                          photo ? "border-ink/30" : won ? "border-term bg-surface text-term" : home === i ? "border-ink bg-surface" : "border-ink bg-bg hover:bg-surface"
                        }`}
                        style={
                          photo
                            ? { backgroundImage: `url(${photo})`, backgroundSize: `${n * 100}% ${n * 100}%`, backgroundPosition: `${((home % n) / (n - 1)) * 100}% ${(Math.floor(home / n) / (n - 1)) * 100}%` }
                            : { fontSize: `clamp(1rem, ${12 / n}vw, ${3.2 / n * 2}rem)` }
                        }
                      >
                        {!photo && v}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
          <p className="text-center text-xs text-muted">Ketuk ubin di baris atau kolom yang sama dengan kotak kosong. Di komputer bisa pakai tombol panah.</p>
        </div>

        <div className="space-y-4">
          <div className="space-y-4 rounded-xl border border-line bg-surface p-5">
            <div>
              <p className="mb-2 text-sm font-semibold">Ukuran</p>
              <div className="flex gap-2">
                {SIZES.map((z) => (
                  <button key={z} className={pill(n === z)} onClick={() => setN(z)}>
                    {z}x{z}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold">Gambar</p>
              <div className="flex flex-wrap gap-2">
                <button className={pill(!photo)} onClick={() => setPhoto("")}>
                  <Hash size={14} className="mr-1 inline" /> Angka
                </button>
                <label className={`${pill(!!photo)} cursor-pointer`}>
                  <ImageIcon size={14} className="mr-1 inline" /> Foto sendiri
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => (pickPhoto(e.target.files?.[0]), (e.target.value = ""))} />
                </label>
              </div>
              {photo && (
                <div className="mt-3 flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo} alt="" className="h-14 w-14 rounded-md border border-line object-cover" />
                  <button className="btn-tool px-3 py-1.5" onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)}>
                    Tahan untuk intip
                  </button>
                  <button onClick={() => setPhoto("")} className="p-1 text-muted hover:text-maroon" aria-label="Hapus foto">
                    <X size={16} />
                  </button>
                </div>
              )}
              {error && <p className="mt-2 text-xs text-maroon">{error}</p>}
              <p className="mt-2 text-xs text-muted">Foto dipotong persegi di browser, tidak diunggah.</p>
            </div>
            <button className="btn-tool w-full" onClick={() => restart(n)}>
              <RotateCcw size={15} /> Acak ulang
            </button>
          </div>

          {won && (
            <div className="space-y-3 rounded-xl border-2 border-ink bg-surface p-5">
              <p className="text-xl font-bold">
                Tersusun dalam {moves} langkah, {fmtTime(elapsed)}
              </p>
              {record && (
                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-term">
                  <Trophy size={16} /> Rekor baru untuk {n}x{n}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <button className="btn-tool-solid" onClick={() => restart(n)}>
                  <RotateCcw size={15} /> Main lagi
                </button>
                <ShareResultButton
                  filename="mini-puzzle"
                  text={`Puzzle geser ${n}x${n} selesai dalam ${moves} langkah, ${fmtTime(elapsed)}.`}
                  card={{
                    kicker: `Mini Puzzle ${n}x${n}`,
                    headline: `${moves} langkah`,
                    sub: `Selesai dalam ${fmtTime(elapsed)}`,
                    rows: [
                      ["Rekor langkah", String(best[String(n)]?.moves ?? moves)],
                      ["Rekor waktu", fmtTime(best[String(n)]?.time ?? elapsed)],
                    ],
                    path: "/tools/mini-puzzle",
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </ToolLayout>
  );
}
