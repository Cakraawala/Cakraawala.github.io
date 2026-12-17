"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MousePointerClick, RotateCcw, Trophy } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ShareResultButton from "@/components/ShareResultButton";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { fasterThan, reactionDelay } from "@/lib/minigames";

const TRIES = 5;
type Phase = "idle" | "wait" | "go" | "early" | "shown" | "done";

export default function TesReaksiPage() {
  const [best, setBest] = useLocalStorage<number | null>("reaksi-best", null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [times, setTimes] = useState<number[]>([]);
  const [newBest, setNewBest] = useState(false);
  const goAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const avg = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;

  const arm = () => {
    setPhase("wait");
    timer.current = setTimeout(() => {
      goAt.current = performance.now();
      setPhase("go");
    }, reactionDelay());
  };

  const tap = useCallback(() => {
    if (phase === "idle" || phase === "early" || phase === "shown") {
      if (phase === "idle") {
        setTimes([]);
        setNewBest(false);
      }
      arm();
    } else if (phase === "wait") {
      if (timer.current) clearTimeout(timer.current);
      setPhase("early");
    } else if (phase === "go") {
      const ms = Math.round(performance.now() - goAt.current);
      const next = [...times, ms];
      setTimes(next);
      if (next.length === TRIES) {
        const a = Math.round(next.reduce((x, y) => x + y, 0) / TRIES);
        if (best === null || a < best) {
          setBest(a);
          setNewBest(true);
        }
        setPhase("done");
      } else setPhase("shown");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, times, best]);

  // space or enter works too
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === " " || e.key === "Enter") && phase !== "done") {
        e.preventDefault();
        tap();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tap, phase]);

  const box: Record<Phase, string> = {
    idle: "border-ink bg-surface",
    wait: "border-maroon bg-maroon text-bg",
    go: "border-term bg-term text-bg",
    early: "border-ink bg-surface",
    shown: "border-ink bg-surface",
    done: "border-ink bg-surface",
  };
  const last = times[times.length - 1];

  return (
    <ToolLayout title="Tes Waktu Reaksi">
      <div className="mx-auto max-w-2xl space-y-5">
        {phase !== "done" ? (
          <button
            onPointerDown={(e) => {
              e.preventDefault();
              tap();
            }}
            className={`flex min-h-80 w-full select-none flex-col items-center justify-center gap-3 rounded-xl border-2 p-8 text-center transition-colors duration-75 ${box[phase]}`}
            style={{ touchAction: "manipulation" }}
          >
            {phase === "idle" && (
              <>
                <MousePointerClick size={40} />
                <span className="text-2xl font-bold">Tap untuk mulai</span>
                <span className="max-w-sm text-muted">Kotak akan merah. Begitu berubah hijau, tap secepat mungkin. {TRIES} kali percobaan.</span>
              </>
            )}
            {phase === "wait" && <span className="text-3xl font-bold">Tunggu hijau...</span>}
            {phase === "go" && <span className="text-4xl font-bold">TAP!</span>}
            {phase === "early" && (
              <>
                <span className="text-2xl font-bold">Kecepetan</span>
                <span className="text-muted">Tunggu sampai hijau. Tap untuk ulangi percobaan ini.</span>
              </>
            )}
            {phase === "shown" && (
              <>
                <span className="text-5xl font-bold tabular-nums">{last} ms</span>
                <span className="text-muted">
                  Percobaan {times.length} dari {TRIES}. Tap untuk lanjut.
                </span>
              </>
            )}
          </button>
        ) : (
          <div className="space-y-4 rounded-xl border-2 border-ink bg-surface p-6 text-center">
            {newBest && (
              <p className="inline-flex items-center gap-1.5 rounded-full bg-maroon px-3 py-1 text-sm font-semibold text-bg">
                <Trophy size={14} /> Rekor baru
              </p>
            )}
            <p className="text-sm text-muted">Rata-rata {TRIES} percobaan</p>
            <p className="text-6xl font-bold tabular-nums">{avg} ms</p>
            <p>
              Kira-kira lebih cepat dari <b>{fasterThan(avg)}%</b> orang.
            </p>
            <p className="text-sm text-muted">
              Tercepat {Math.min(...times)} ms · terlama {Math.max(...times)} ms · rekormu {best} ms
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                onClick={() => {
                  setTimes([]);
                  setNewBest(false);
                  arm();
                }}
                className="btn-tool-solid"
              >
                <RotateCcw size={15} /> Coba lagi
              </button>
              <ShareResultButton
                label="Bagikan"
                filename="tes-reaksi"
                text={`Waktu reaksiku rata-rata ${avg} ms, kira-kira lebih cepat dari ${fasterThan(avg)}% orang. Coba kamu.`}
                card={{ kicker: "Tes Waktu Reaksi", headline: `${avg} ms`, sub: `Lebih cepat dari sekitar ${fasterThan(avg)}% orang`, path: "/tools/tes-reaksi" }}
              />
            </div>
          </div>
        )}

        {times.length > 0 && (
          <ol className="flex flex-wrap justify-center gap-2 text-sm">
            {times.map((t, i) => (
              <li key={i} className="rounded-full border border-line px-3 py-1 tabular-nums">
                {i + 1}. {t} ms
              </li>
            ))}
          </ol>
        )}
        <p className="text-center text-xs text-muted">
          Hasil ikut dipengaruhi layar, mouse, dan HP yang dipakai. Perbandingan persen memakai perkiraan rata-rata umum sekitar 270 ms, bukan data pengguna situs ini.
        </p>
      </div>
    </ToolLayout>
  );
}
