"use client";
import { useCallback, useState } from "react";
import { MessagesSquare, RotateCcw, Shuffle, SkipForward, Users } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { pill } from "@/components/CalcParts";
import { CountdownBar, PlayersField, PromptCard, Scoreboard, useCountdown, usePlayers } from "@/components/Party";
import { DEBAT } from "@/data/games/party-teks";
import { useDeck } from "@/lib/useDeck";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { addPoints, pickDebaters } from "@/lib/party";

const TOPICS = DEBAT.map((text, id) => ({ id, text }));
type Phase = "setup" | "siap" | "bicara" | "vote" | "hasil";
type Side = "pro" | "kontra";
const STEPS: { side: Side; label: string; long: boolean }[] = [
  { side: "pro", label: "Pembukaan", long: true },
  { side: "kontra", label: "Pembukaan", long: true },
  { side: "pro", label: "Sanggahan", long: false },
  { side: "kontra", label: "Sanggahan", long: false },
];

export default function AduDebatPage() {
  const { text, setText, players } = usePlayers(15);
  const [secs, setSecs] = useLocalStorage("debat-secs", 60);
  const [phase, setPhase] = useState<Phase>("setup");
  const [pair, setPair] = useState<{ pro: string; kontra: string } | null>(null);
  const [played, setPlayed] = useState<Record<string, number>>({});
  const [step, setStep] = useState(0);
  const [votes, setVotes] = useState({ pro: 0, kontra: 0 });
  const [scores, setScores] = useState<Record<string, number>>({});
  const deck = useDeck(TOPICS, useCallback(() => true, []));
  const s = STEPS[step];
  const stepSecs = s ? (s.long ? secs : Math.round(secs / 2)) : 0;
  const timer = useCountdown(() => next());
  const judges = pair ? players.filter((p) => p !== pair.pro && p !== pair.kontra) : [];

  const next = () => {
    timer.stop();
    if (step + 1 < STEPS.length) {
      setStep(step + 1);
      setPhase("bicara");
    } else setPhase("vote");
  };

  const newDebate = () => {
    const p = pickDebaters(players, played);
    setPair(p);
    setPlayed((x) => addPoints(x, { [p.pro]: 1, [p.kontra]: 1 }));
    deck.draw();
    setStep(0);
    setVotes({ pro: 0, kontra: 0 });
    setPhase("siap");
  };

  const finish = () => {
    if (pair && votes.pro !== votes.kontra) setScores((sc) => addPoints(sc, { [votes.pro > votes.kontra ? pair.pro : pair.kontra]: 1 }));
    setPhase("hasil");
  };

  const sideName = (x: Side) => (x === "pro" ? "Pro (setuju)" : "Kontra (menolak)");
  const topic = deck.current && <PromptCard kicker="Topik">{deck.current.text}</PromptCard>;

  return (
    <ToolLayout title="Adu Debat">
      <div className="mx-auto max-w-2xl space-y-5">
        {phase === "setup" && (
          <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
            <PlayersField text={text} setText={setText} count={players.length} min={3} max={15} />
            <div className="space-y-2">
              <p className="text-sm font-medium">Waktu pembukaan</p>
              <div className="flex flex-wrap gap-2">
                {[30, 60, 90].map((n) => (
                  <button key={n} onClick={() => setSecs(n)} className={pill(secs === n)}>
                    {n} detik
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted">Sanggahan dapat setengahnya.</p>
            </div>
            <div className="rounded-lg border border-line bg-bg p-3 text-sm text-muted">
              Dua orang dipilih acak dan dapat sisi Pro atau Kontra, suka tidak suka. Bergantian bicara sesuai timer, lalu sisanya jadi juri dan memilih yang paling meyakinkan.
            </div>
            <button onClick={newDebate} disabled={players.length < 3} className="btn-tool-solid w-full py-3.5">
              <Users size={16} /> {players.length < 3 ? "Isi minimal 3 nama" : "Mulai"}
            </button>
          </div>
        )}

        {phase !== "setup" && topic}

        {phase === "siap" && pair && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl border-2 border-term bg-surface p-4">
                <p className="text-sm text-muted">Pro (setuju)</p>
                <p className="text-xl font-semibold">{pair.pro}</p>
              </div>
              <div className="rounded-xl border-2 border-maroon bg-surface p-4">
                <p className="text-sm text-muted">Kontra (menolak)</p>
                <p className="text-xl font-semibold">{pair.kontra}</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => deck.draw()} className="btn-tool flex-1">
                <Shuffle size={15} /> Ganti topik
              </button>
              <button onClick={newDebate} className="btn-tool flex-1">
                <Users size={15} /> Ganti orang
              </button>
            </div>
            <button
              onClick={() => {
                setPhase("bicara");
                timer.start(secs);
              }}
              className="btn-tool-solid w-full py-3.5"
            >
              <MessagesSquare size={16} /> Mulai debat, {pair.pro} duluan
            </button>
          </div>
        )}

        {phase === "bicara" && pair && s && (
          <div className="space-y-4 rounded-xl border-2 border-ink bg-surface p-6">
            <p className="text-center">
              {s.label} <b className={s.side === "pro" ? "text-term" : "text-maroon"}>{sideName(s.side)}</b>: <b>{pair[s.side]}</b>
            </p>
            {timer.left !== null ? (
              <>
                <CountdownBar left={timer.left} total={stepSecs} />
                <button onClick={next} className="btn-tool w-full">
                  <SkipForward size={15} /> Selesai lebih cepat
                </button>
              </>
            ) : (
              <button onClick={() => timer.start(stepSecs)} className="btn-tool-solid w-full py-3.5">
                Mulai {stepSecs} detik
              </button>
            )}
            <p className="text-center text-xs text-muted">
              Bagian {step + 1} dari {STEPS.length}
            </p>
          </div>
        )}

        {phase === "vote" && pair && (
          <div className="space-y-4 rounded-xl border-2 border-ink bg-surface p-6">
            <p className="text-center font-medium">
              Juri ({judges.length} orang): angkat tangan, lalu catat suaranya.
            </p>
            {(["pro", "kontra"] as const).map((x) => (
              <div key={x} className="flex items-center justify-between gap-3 rounded-lg border border-line p-3">
                <span>
                  <b>{pair[x]}</b> <span className="text-sm text-muted">{sideName(x)}</span>
                </span>
                <span className="flex items-center gap-2">
                  <button onClick={() => setVotes((v) => ({ ...v, [x]: Math.max(0, v[x] - 1) }))} className="btn-tool px-3" aria-label="Kurangi">
                    -
                  </button>
                  <span className="w-6 text-center text-lg tabular-nums">{votes[x]}</span>
                  <button onClick={() => setVotes((v) => ({ ...v, [x]: v[x] + 1 }))} className="btn-tool px-3" aria-label="Tambah">
                    +
                  </button>
                </span>
              </div>
            ))}
            <button onClick={finish} className="btn-tool-solid w-full py-3.5">
              Umumkan pemenang
            </button>
          </div>
        )}

        {phase === "hasil" && pair && (
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-ink bg-surface p-6 text-center">
              <p className="text-2xl font-semibold">{votes.pro === votes.kontra ? "Seri" : `${votes.pro > votes.kontra ? pair.pro : pair.kontra} menang`}</p>
              <p className="text-muted">
                {votes.pro} lawan {votes.kontra} suara
              </p>
            </div>
            <button onClick={newDebate} className="btn-tool-solid w-full py-3.5">
              Debat berikutnya
            </button>
          </div>
        )}

        {phase !== "setup" && <Scoreboard scores={scores} title="Kemenangan" />}
        {phase !== "setup" && (
          <button onClick={() => (timer.stop(), setPhase("setup"))} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
            <RotateCcw size={14} /> Ubah pemain atau waktu
          </button>
        )}
      </div>
    </ToolLayout>
  );
}
