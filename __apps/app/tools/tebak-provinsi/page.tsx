"use client";

import { useState } from "react";
import { ArrowRight, Check, Play, RotateCcw, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import ShareResultButton from "@/components/ShareResultButton";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { provinceQuiz, type ProvinceMode, type ProvinceQuestion } from "@/lib/minigames";
import { PROVINCES } from "@/data/games/provinsi";

const ROUND = 10;
const MODES: { key: ProvinceMode; label: string; sub: string; ask: (q: ProvinceQuestion) => string }[] = [
  { key: "ibukota", label: "Ibu kota", sub: "Dari nama provinsi, tebak ibu kotanya", ask: (q) => `Ibu kota provinsi ${q.prompt} adalah...` },
  { key: "provinsi", label: "Provinsi", sub: "Dari nama ibu kota, tebak provinsinya", ask: (q) => `${q.prompt} adalah ibu kota provinsi...` },
  { key: "makanan", label: "Makanan khas", sub: "Dari nama makanan, tebak asal provinsinya", ask: (q) => `${q.prompt} adalah makanan khas dari...` },
];

export default function TebakProvinsiPage() {
  const [mode, setMode] = useLocalStorage<ProvinceMode>("tp-mode", "ibukota");
  const [best, setBest] = useLocalStorage<Record<ProvinceMode, number>>("tp-best", { ibukota: 0, provinsi: 0, makanan: 0 });
  const [questions, setQuestions] = useState<ProvinceQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);

  const m = MODES.find((x) => x.key === mode)!;
  const q = questions[idx];
  const picked = answers[idx];
  const done = questions.length > 0 && answers.length === questions.length;
  const score = answers.filter((a, i) => a === questions[i]?.answer).length;

  const start = () => {
    setQuestions(provinceQuiz(PROVINCES, mode, ROUND));
    setIdx(0);
    setAnswers([]);
    setFinished(false);
  };
  const choose = (opt: string) => {
    if (picked !== undefined) return;
    const next = [...answers, opt];
    setAnswers(next);
    if (next.length === questions.length) {
      const s = next.filter((a, i) => a === questions[i].answer).length;
      if (s > best[mode]) setBest({ ...best, [mode]: s });
    }
  };

  const playing = questions.length > 0 && !finished;

  return (
    <ToolLayout title="Tebak Provinsi">
      <div className="mx-auto max-w-xl space-y-5">
        {!playing && !finished && (
          <div className="space-y-4 rounded-xl border border-line bg-surface p-5">
            <div className="grid gap-2">
              {MODES.map((x) => (
                <button key={x.key} onClick={() => setMode(x.key)} className={`flex items-center justify-between rounded-lg border p-3 text-left ${mode === x.key ? "border-ink bg-bg" : "border-line hover:border-ink"}`}>
                  <span>
                    <span className="block font-medium">{x.label}</span>
                    <span className="text-sm text-muted">{x.sub}</span>
                  </span>
                  <span className="text-sm text-muted">rekor {best[x.key]}/{ROUND}</span>
                </button>
              ))}
            </div>
            <button onClick={start} className="btn-tool-solid w-full py-3.5">
              <Play size={16} /> Mulai {ROUND} soal
            </button>
          </div>
        )}

        {playing && q && (
          <>
            <div className="flex items-center justify-between text-sm text-muted">
              <span>
                Soal {idx + 1} dari {questions.length}
              </span>
              <span>{score} benar</span>
            </div>
            <div className="rounded-xl border-2 border-ink bg-surface p-6 text-center">
              <p className="text-xl font-semibold leading-snug">{m.ask(q)}</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {q.options.map((opt) => {
                const isAns = opt === q.answer;
                const state = picked === undefined ? "" : isAns ? "border-term bg-term/10" : opt === picked ? "border-maroon bg-maroon/10" : "opacity-60";
                return (
                  <button
                    key={opt}
                    onClick={() => choose(opt)}
                    disabled={picked !== undefined}
                    className={`flex items-center justify-between gap-2 rounded-lg border-2 border-line bg-surface p-4 text-left font-medium transition-colors enabled:hover:border-ink ${state}`}
                  >
                    {opt}
                    {picked !== undefined && isAns && <Check size={18} className="text-term" />}
                    {picked === opt && !isAns && <X size={18} className="text-maroon" />}
                  </button>
                );
              })}
            </div>
            {picked !== undefined && (
              <button onClick={() => (done ? setFinished(true) : setIdx(idx + 1))} className="btn-tool-solid w-full py-3.5">
                {done ? "Lihat hasil" : "Soal berikutnya"} <ArrowRight size={16} />
              </button>
            )}
          </>
        )}

        {finished && (
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-ink bg-surface p-6 text-center">
              <p className="text-sm text-muted">{m.label}</p>
              <p className="text-5xl font-bold tabular-nums">
                {score}/{questions.length}
              </p>
              <p className="mt-1 text-muted">{score === questions.length ? "Sempurna." : score >= 7 ? "Hafal banget." : score >= 4 ? "Lumayan, coba lagi." : "Waktunya buka peta lagi."}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button onClick={start} className="btn-tool-solid">
                  <RotateCcw size={15} /> Main lagi
                </button>
                <button onClick={() => { setFinished(false); setQuestions([]); }} className="btn-tool">
                  Ganti mode
                </button>
                <ShareResultButton
                  label="Bagikan"
                  filename="tebak-provinsi"
                  text={`Aku benar ${score} dari ${questions.length} di Tebak Provinsi (${m.label}). Kamu berapa?`}
                  card={{ kicker: "Tebak Provinsi", headline: `${score}/${questions.length} benar`, sub: `Mode ${m.label}`, path: "/tools/tebak-provinsi" }}
                />
              </div>
            </div>
            <ul className="divide-y divide-line rounded-xl border border-line bg-surface text-sm">
              {questions.map((x, i) => {
                const ok = answers[i] === x.answer;
                return (
                  <li key={x.province} className="flex items-start gap-2 p-3">
                    {ok ? <Check size={16} className="mt-0.5 shrink-0 text-term" /> : <X size={16} className="mt-0.5 shrink-0 text-maroon" />}
                    <span>
                      {m.ask(x).replace("...", "")} <b>{x.answer}</b>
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
