"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Crown, EyeOff } from "lucide-react";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { parsePlayers, ranked } from "@/lib/party";
import { beep, buzz, unlockAudio } from "@/lib/sound";

/**
 * Hitung mundur dalam ms. `start(detik)` memulai, `stop()` menghentikan.
 * Bunyi pendek di 3 detik terakhir, bunyi panjang + getar saat habis.
 */
export function useCountdown(onEnd?: () => void) {
  const [left, setLeft] = useState<number | null>(null);
  const end = useRef(0);
  const cb = useRef(onEnd);
  cb.current = onEnd;
  const lastSec = useRef(-1);

  useEffect(() => {
    if (left === null) return;
    const id = setInterval(() => {
      const ms = Math.max(0, end.current - Date.now());
      const sec = Math.ceil(ms / 1000);
      if (sec !== lastSec.current && sec > 0 && sec <= 3) beep(880, 90);
      lastSec.current = sec;
      if (ms <= 0) {
        clearInterval(id);
        setLeft(null);
        beep(440, 500, "square", 0.2);
        buzz(300);
        cb.current?.();
      } else setLeft(ms);
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left === null]);

  const start = useCallback((sec: number) => {
    unlockAudio();
    end.current = Date.now() + sec * 1000;
    lastSec.current = -1;
    setLeft(sec * 1000);
  }, []);
  const stop = useCallback(() => setLeft(null), []);
  return { left, running: left !== null, start, stop };
}

/** Angka besar sisa detik + bar. */
export function CountdownBar({ left, total }: { left: number; total: number }) {
  const sec = Math.ceil(left / 1000);
  return (
    <div className="space-y-2">
      <p className={`text-center text-5xl font-semibold tabular-nums ${sec <= 3 ? "text-maroon" : ""}`}>{sec}</p>
      <div className="h-2 overflow-hidden rounded-full bg-line">
        <div className="h-full bg-ink" style={{ width: `${(left / (total * 1000)) * 100}%` }} />
      </div>
    </div>
  );
}

/** Nama pemain yang dipakai bersama semua party game, jadi cukup diisi sekali. */
export function usePlayers(max = 15) {
  const [text, setText] = useLocalStorage("party-players", "");
  const players = useMemo(() => parsePlayers(text, max), [text, max]);
  return { text, setText, players };
}

export function PlayersField({ text, setText, count, min, max }: { text: string; setText: (v: string) => void; count: number; min: number; max: number }) {
  return (
    <label className="block text-sm">
      <span className="font-medium">
        Nama pemain ({min}-{max} orang)
      </span>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        placeholder="Andi, Budi, Citra, Dewi"
        className="mt-1 w-full rounded-md border border-line bg-bg p-2.5 focus:border-ink focus:outline-none"
      />
      <span className={count && (count < min || count > max) ? "text-maroon" : "text-muted"}>
        {count} pemain{count > max ? `, hanya ${max} pertama yang ikut` : ""}
      </span>
    </label>
  );
}

/** Layar oper HP: isi rahasia sebelumnya tidak terlihat sampai orang berikutnya siap. */
export function PassScreen({ to, note, onReady, label }: { to: string; note?: React.ReactNode; onReady: () => void; label?: string }) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-xl border-2 border-ink bg-surface p-8 text-center">
      <EyeOff size={28} className="text-muted" />
      <p className="text-lg">
        Oper HP ke <b>{to}</b>.
      </p>
      {note && <p className="text-sm text-muted">{note}</p>}
      <button onClick={onReady} className="btn-tool-solid px-6 py-3">
        {label ?? `Aku ${to}, lanjut`} <ArrowRight size={16} />
      </button>
    </div>
  );
}

export function Scoreboard({ scores, title = "Skor", onReset }: { scores: Record<string, number>; title?: string; onReset?: () => void }) {
  const rows = ranked(scores);
  if (!rows.length) return null;
  const top = rows[0][1];
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="mb-2 flex items-center justify-between">
        <p className="inline-flex items-center gap-1.5 font-medium">
          <Crown size={16} /> {title}
        </p>
        {onReset && (
          <button onClick={onReset} className="text-sm text-muted hover:text-ink">
            Reset
          </button>
        )}
      </div>
      <ol className="space-y-1 text-sm">
        {rows.map(([name, n], i) => (
          <li key={name} className="flex justify-between">
            <span className={n === top && top > 0 ? "font-semibold" : ""}>
              {i + 1}. {name}
            </span>
            <span className="tabular-nums text-muted">{n}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Kartu besar di tengah untuk soal/topik. */
export function PromptCard({ kicker, children }: { kicker?: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-xl border-2 border-ink bg-surface p-6 text-center">
      {kicker && <span className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">{kicker}</span>}
      <div className="text-2xl font-semibold leading-snug">{children}</div>
    </div>
  );
}

/** Pilih satu nama dari daftar pemain. */
export function NameGrid({ names, onPick, disabled = [], note }: { names: readonly string[]; onPick: (n: string) => void; disabled?: readonly string[]; note?: (n: string) => string | undefined }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {names.map((p) => (
        <button key={p} onClick={() => onPick(p)} disabled={disabled.includes(p)} className="rounded-lg border border-line bg-surface p-3 font-medium hover:border-ink disabled:opacity-40">
          {p}
          {note?.(p) && <span className="block text-xs font-normal text-muted">{note(p)}</span>}
        </button>
      ))}
    </div>
  );
}
