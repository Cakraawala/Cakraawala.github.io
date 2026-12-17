"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, CornerDownLeft, Eraser, Flame } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ShareResultButton from "@/components/ShareResultButton";
import NextDayCountdown from "@/components/NextDayCountdown";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { EMPTY_STATS, dailyWord, dayIndex, liveStreak, longDate, puzzleNo, recordDay, scoreGuess, wibDate, type DailyStats } from "@/lib/harian";
import { ANSWERS, WORDS5 } from "@/data/games/tebak-kata";

const MAX_TRIES = 10;
const LEN = 5;
const VALID = new Set(WORDS5);
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

/** Player's own notes on letters: 1 = ada di kata, 2 = tidak ada. */
type Marks = Record<string, 1 | 2>;

interface DayState {
  date: string;
  guesses: string[];
  marks: Marks;
  done: boolean;
}

export default function TebakKataPage() {
  const [today, setToday] = useState<string | null>(null);
  const [day, setDay] = useLocalStorage<DayState | null>("tk-day", null);
  const [stats, setStats] = useLocalStorage<DailyStats>("tk-stats", EMPTY_STATS);
  const [input, setInput] = useState("");
  const [msg, setMsg] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setToday(wibDate()), []);
  const answer = useMemo(() => (today ? dailyWord(ANSWERS, today) : ""), [today]);

  if (!today) return <ToolLayout title="Tebak Kata Harian"><div className="h-64" /></ToolLayout>;

  const mine: DayState = day && day.date === today ? day : { date: today, guesses: [], marks: {}, done: false };
  const { guesses, marks } = mine;
  const results = guesses.map((g) => scoreGuess(g, answer));
  const won = guesses.includes(answer);
  const over = mine.done || won || guesses.length >= MAX_TRIES;
  const no = puzzleNo(today);
  const streak = liveStreak(stats, dayIndex(today));

  const submit = () => {
    const g = input.trim().toUpperCase();
    if (g.length !== LEN) return setMsg(`Harus ${LEN} huruf.`);
    if (!VALID.has(g)) return setMsg(`"${g}" belum ada di daftar kata kami. Coba kata lain.`);
    if (guesses.includes(g)) return setMsg("Kata itu sudah kamu tebak.");
    const next = [...guesses, g];
    const finished = g === answer || next.length >= MAX_TRIES;
    setDay({ ...mine, guesses: next, done: finished });
    if (finished) setStats(recordDay(stats, dayIndex(today), g === answer, g === answer));
    setInput("");
    setMsg("");
    inputRef.current?.focus();
  };

  const toggle = (ch: string) => {
    const cur = marks[ch];
    const nextMarks: Marks = { ...marks };
    if (!cur) nextMarks[ch] = 1;
    else if (cur === 1) nextMarks[ch] = 2;
    else delete nextMarks[ch];
    setDay({ ...mine, marks: nextMarks });
  };

  const shareLine = results.map((r) => `${r.tepat}-${r.ada}`).join(" ");

  return (
    <ToolLayout title="Tebak Kata Harian">
      <div className="mx-auto max-w-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays size={15} /> Kata #{no} - {longDate(today)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Flame size={15} className={streak > 0 ? "text-maroon" : ""} /> {streak} hari beruntun
          </span>
        </div>

        <details className="rounded-xl border border-line bg-surface p-4 text-sm" open={guesses.length === 0}>
          <summary className="cursor-pointer font-medium">Cara main</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
            <li>Ada satu kata rahasia {LEN} huruf hari ini, sama untuk semua orang. Kamu punya {MAX_TRIES} kali tebakan.</li>
            <li>
              Tiap tebakan cuma dikasih dua angka: <b className="text-term">tepat</b> = huruf benar di posisi yang benar, <b className="text-ink">ada</b> = huruf ada di kata tapi
              posisinya salah. Kamu tidak dikasih tahu huruf yang mana.
            </li>
            <li>Pakai papan huruf di bawah untuk mencatat dugaanmu sendiri: ketuk sekali = ada, dua kali = tidak ada, tiga kali = hapus tanda.</li>
          </ul>
        </details>

        {guesses.length > 0 && (
          <ol className="space-y-2">
            {guesses.map((g, i) => (
              <li key={g} className="flex items-center gap-2 sm:gap-3">
                <span className="w-5 shrink-0 text-right text-xs tabular-nums text-muted sm:text-sm">{i + 1}</span>
                <span className="flex shrink-0 gap-1">
                  {g.split("").map((ch, k) => (
                    <span
                      key={k}
                      className={`grid h-9 w-9 place-items-center rounded-md border font-mono text-base font-semibold sm:h-10 sm:w-10 sm:text-lg ${marks[ch] === 2 ? "border-line text-muted line-through" : marks[ch] === 1 ? "border-term" : "border-line"} bg-surface`}
                    >
                      {ch}
                    </span>
                  ))}
                </span>
                <span className="ml-auto flex shrink-0 gap-1 whitespace-nowrap text-xs sm:gap-1.5 sm:text-sm">
                  <span className="rounded-full border border-term px-2 py-1 tabular-nums text-term sm:px-2.5">{results[i].tepat} tepat</span>
                  <span className="rounded-full border border-ink px-2 py-1 tabular-nums sm:px-2.5">{results[i].ada} ada</span>
                </span>
              </li>
            ))}
          </ol>
        )}

        {!over && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
            className="space-y-2"
          >
            <div className="flex gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value.replace(/[^a-z]/gi, "").slice(0, LEN).toUpperCase());
                  setMsg("");
                }}
                maxLength={LEN}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                aria-label="Tebakan"
                placeholder={"_".repeat(LEN)}
                className="min-w-0 flex-1 rounded-lg border-2 border-ink bg-surface px-4 py-3 text-center font-mono text-2xl font-semibold uppercase tracking-[0.5em] outline-none placeholder:text-muted"
              />
              <button type="submit" className="btn-tool-solid px-5" disabled={input.length !== LEN}>
                <CornerDownLeft size={16} /> Tebak
              </button>
            </div>
            <p className="min-h-5 text-sm text-maroon" role="status">
              {msg || <span className="text-muted">Sisa {MAX_TRIES - guesses.length} tebakan.</span>}
            </p>
          </form>
        )}

        {over && (
          <div className="rounded-xl border-2 border-ink bg-surface p-6 text-center">
            <p className="text-sm text-muted">Kata #{no}</p>
            <p className="font-mono text-4xl font-bold tracking-[0.3em]">{answer}</p>
            <p className="mt-2">{won ? `Tertebak di tebakan ke-${guesses.length}.` : "Belum ketemu hari ini. Besok ada kata baru."}</p>
            <p className="mt-2 text-sm text-muted">
              <Flame size={14} className="mr-1 inline text-maroon" />
              {streak} hari beruntun, rekor {stats.bestStreak} - menang {stats.wins} dari {stats.played}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <ShareResultButton
                className="btn-tool-solid"
                label="Bagikan"
                filename={`tebak-kata-${no}`}
                text={`Tebak Kata Harian #${no}: ${won ? guesses.length : "X"}/${MAX_TRIES}\n${shareLine}\n(angka = tepat, ada)`}
                card={{
                  kicker: `Tebak Kata Harian #${no}`,
                  headline: won ? `${guesses.length}/${MAX_TRIES} tebakan` : `X/${MAX_TRIES}`,
                  sub: won ? "Kata hari ini tertebak" : "Belum tertebak hari ini",
                  rows: [
                    ["Jejak (tepat, ada)", shareLine],
                    ["Beruntun", `${streak} hari`],
                  ],
                  path: "/tools/tebak-kata",
                  tone: won ? "term" : "maroon",
                }}
              />
            </div>
            <NextDayCountdown className="mt-4 text-sm text-muted" label="Kata berikutnya dalam" />
          </div>
        )}

        <div className="space-y-2 rounded-xl border border-line bg-surface p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Catatan huruf</span>
            {Object.keys(marks).length > 0 && (
              <button type="button" onClick={() => setDay({ ...mine, marks: {} })} className="inline-flex items-center gap-1 text-muted hover:text-ink">
                <Eraser size={14} /> Hapus tanda
              </button>
            )}
          </div>
          <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-9">
            {ALPHABET.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => toggle(ch)}
                aria-label={`${ch}: ${marks[ch] === 1 ? "ada" : marks[ch] === 2 ? "tidak ada" : "belum ditandai"}`}
                className={`h-10 rounded-md border font-mono font-semibold transition-colors ${
                  marks[ch] === 1 ? "border-term bg-term/10 text-term" : marks[ch] === 2 ? "border-line text-muted line-through opacity-60" : "border-line hover:border-ink"
                }`}
              >
                {ch}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted">Tanda ini cuma catatanmu, tidak memengaruhi permainan.</p>
        </div>
      </div>
    </ToolLayout>
  );
}
