"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarDays, Check, Flame, Play, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ShareResultButton from "@/components/ShareResultButton";
import NextDayCountdown from "@/components/NextDayCountdown";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { EMPTY_STATS, QUIZ_PER_DAY, dailyQuiz, dayIndex, liveStreak, longDate, puzzleNo, recordDay, wibDate, type DailyStats } from "@/lib/harian";
import { QUIZ } from "@/data/games/kuis-harian";

interface DayState {
  date: string;
  answers: string[];
  /** index of the question on screen */
  cursor: number;
  done: boolean;
}

const verdict = (s: number) =>
  s === QUIZ_PER_DAY ? "Sempurna." : s >= 8 ? "Jago." : s >= 6 ? "Lumayan." : s >= 4 ? "Masih bisa lebih baik besok." : "Besok coba lagi.";

export default function KuisHarianPage() {
  const [today, setToday] = useState<string | null>(null);
  const [day, setDay] = useLocalStorage<DayState | null>("kh-day", null);
  const [stats, setStats] = useLocalStorage<DailyStats>("kh-stats", EMPTY_STATS);
  const [scores, setScores] = useLocalStorage<Record<string, number>>("kh-scores", {});
  const [started, setStarted] = useState(false);

  useEffect(() => setToday(wibDate()), []);

  const questions = useMemo(() => (today ? dailyQuiz(QUIZ, today) : []), [today]);

  if (!today) return <ToolLayout title="Kuis Harian"><div className="h-64" /></ToolLayout>;

  const mine: DayState = day && day.date === today ? day : { date: today, answers: [], cursor: 0, done: false };
  const { answers, cursor, done: finished } = mine;
  const cur = questions[cursor];
  const score = answers.filter((a, i) => a === questions[i]?.answer).length;
  const playing = (started || answers.length > 0) && !finished && !!cur;
  const no = puzzleNo(today);
  const streak = liveStreak(stats, dayIndex(today));

  const choose = (opt: string) => {
    if (answers[cursor] !== undefined || finished) return;
    const next = [...answers];
    next[cursor] = opt;
    setDay({ ...mine, answers: next });
  };
  const next = () => {
    if (cursor < QUIZ_PER_DAY - 1) {
      setDay({ ...mine, cursor: cursor + 1 });
      return;
    }
    setDay({ ...mine, done: true });
    setStats(recordDay(stats, dayIndex(today), true, score === QUIZ_PER_DAY));
    const keep = Object.entries({ ...scores, [today]: score }).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, 60);
    setScores(Object.fromEntries(keep));
  };

  return (
    <ToolLayout title="Kuis Harian">
      <div className="mx-auto max-w-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays size={15} /> Kuis #{no} - {longDate(today)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Flame size={15} className={streak > 0 ? "text-maroon" : ""} /> {streak} hari beruntun
          </span>
        </div>

        {!playing && !finished && (
          <div className="space-y-4 rounded-xl border border-line bg-surface p-5">
            <p>
              {QUIZ_PER_DAY} soal pengetahuan umum seputar Indonesia dan sains sehari-hari. Soalnya sama untuk semua orang hari ini, dan cuma bisa dijawab sekali.
            </p>
            <ul className="grid grid-cols-3 gap-2 text-center text-sm">
              <li className="rounded-lg border border-line p-3">
                <span className="block text-2xl font-semibold tabular-nums">{stats.played}</span> dimainkan
              </li>
              <li className="rounded-lg border border-line p-3">
                <span className="block text-2xl font-semibold tabular-nums">{stats.bestStreak}</span> rekor beruntun
              </li>
              <li className="rounded-lg border border-line p-3">
                <span className="block text-2xl font-semibold tabular-nums">{stats.wins}</span> kali sempurna
              </li>
            </ul>
            <button onClick={() => setStarted(true)} className="btn-tool-solid w-full py-3.5">
              <Play size={16} /> Mulai kuis hari ini
            </button>
          </div>
        )}

        {playing && cur && (
          <QuestionCard key={cur.id} n={cursor + 1} score={score} q={cur} picked={answers[cursor]} onPick={choose} onNext={next} last={cursor === QUIZ_PER_DAY - 1} />
        )}

        {finished && (
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-ink bg-surface p-6 text-center">
              <p className="text-sm text-muted">Kuis #{no}</p>
              <p className="text-5xl font-bold tabular-nums">
                {score}/{QUIZ_PER_DAY}
              </p>
              <p className="mt-1 text-muted">{verdict(score)}</p>
              <p className="mt-3 text-sm">
                <Flame size={14} className="mr-1 inline text-maroon" />
                {streak} hari beruntun, rekor {stats.bestStreak}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <ShareResultButton
                  className="btn-tool-solid"
                  label="Bagikan"
                  filename={`kuis-harian-${no}`}
                  text={`Kuis Harian #${no}: ${score}/${QUIZ_PER_DAY} benar. ${answers.map((a, i) => (a === questions[i].answer ? "O" : "X")).join("")}`}
                  card={{
                    kicker: `Kuis Harian #${no}`,
                    headline: `${score}/${QUIZ_PER_DAY} benar`,
                    sub: longDate(today),
                    rows: [
                      ["Jawaban", answers.map((a, i) => (a === questions[i].answer ? "O" : "X")).join(" ")],
                      ["Beruntun", `${streak} hari`],
                    ],
                    path: "/tools/kuis-harian",
                    tone: score >= 8 ? "term" : "ink",
                  }}
                />
              </div>
              <NextDayCountdown className="mt-4 text-sm text-muted" label="Kuis berikutnya dalam" />
            </div>
            <ul className="divide-y divide-line rounded-xl border border-line bg-surface text-sm">
              {questions.map((x, i) => {
                const ok = answers[i] === x.answer;
                return (
                  <li key={x.id} className="flex items-start gap-2 p-3">
                    {ok ? <Check size={16} className="mt-0.5 shrink-0 text-term" /> : <X size={16} className="mt-0.5 shrink-0 text-maroon" />}
                    <span>
                      {x.question.replace(/\.\.\.$/, "")} <b>{x.answer}</b>
                      {!ok && <span className="text-muted"> (jawabanmu: {answers[i]})</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </ToolLayout>
  );
}

function QuestionCard({
  n,
  score,
  q,
  picked,
  onPick,
  onNext,
  last,
}: {
  n: number;
  score: number;
  q: { category: string; question: string; answer: string; options: string[] };
  picked?: string;
  onPick: (o: string) => void;
  onNext: () => void;
  last: boolean;
}) {
  return (
    <>
      <div className="flex items-center justify-between text-sm text-muted">
        <span>
          Soal {n} dari {QUIZ_PER_DAY} - {q.category}
        </span>
        <span>{score} benar</span>
      </div>
      <div className="rounded-xl border-2 border-ink bg-surface p-6 text-center">
        <p className="text-lg font-semibold leading-snug sm:text-xl">{q.question}</p>
      </div>
      <div className="grid gap-2">
        {q.options.map((opt) => {
          const isAns = opt === q.answer;
          const state = picked === undefined ? "" : isAns ? "border-term bg-term/10" : opt === picked ? "border-maroon bg-maroon/10" : "opacity-60";
          return (
            <button
              key={opt}
              onClick={() => onPick(opt)}
              disabled={picked !== undefined}
              className={`flex items-center justify-between gap-2 rounded-lg border-2 border-line bg-surface p-4 text-left font-medium transition-colors enabled:hover:border-ink ${state}`}
            >
              {opt}
              {picked !== undefined && isAns && <Check size={18} className="shrink-0 text-term" />}
              {picked === opt && !isAns && <X size={18} className="shrink-0 text-maroon" />}
            </button>
          );
        })}
      </div>
      {picked !== undefined && (
        <button onClick={onNext} className="btn-tool-solid w-full py-3.5">
          {last ? "Lihat hasil" : "Soal berikutnya"} <ArrowRight size={16} />
        </button>
      )}
    </>
  );
}
