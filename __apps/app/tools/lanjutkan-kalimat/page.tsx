"use client";
import { useCallback, useState } from "react";
import { ArrowRight, RotateCcw, Shuffle, Users } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { PassScreen, PlayersField, PromptCard, Scoreboard, usePlayers } from "@/components/Party";
import { KALIMAT } from "@/data/games/party-teks";
import { useDeck } from "@/lib/useDeck";
import { shuffle } from "@/lib/random";
import { addPoints, sentenceVotes, type Answer } from "@/lib/party";

const PROMPTS = KALIMAT.map((text, id) => ({ id, text }));
type Phase = "setup" | "passTulis" | "tulis" | "baca" | "passVote" | "vote" | "hasil";
const MAX = 80;

function Sentence({ text, fill }: { text: string; fill?: string }) {
  const [a, b] = text.split("___");
  return (
    <>
      {a}
      <span className={fill ? "text-maroon" : "text-muted"}>{fill ?? "..."}</span>
      {b}
    </>
  );
}

export default function LanjutkanKalimatPage() {
  const { text, setText, players } = usePlayers(12);
  const [phase, setPhase] = useState<Phase>("setup");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [shown, setShown] = useState<Answer[]>([]);
  const [draft, setDraft] = useState("");
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [scores, setScores] = useState<Record<string, number>>({});
  const deck = useDeck(PROMPTS, useCallback(() => true, []));
  const prompt = deck.current?.text ?? "";
  const writer = players[answers.length];
  const voter = players[Object.keys(votes).length];
  const result = sentenceVotes(shown, votes);

  const newRound = () => {
    deck.draw();
    setAnswers([]);
    setVotes({});
    setDraft("");
    setPhase("passTulis");
  };
  const start = () => {
    setScores({});
    newRound();
  };
  const submit = () => {
    const all = [...answers, { author: writer, text: draft.trim() || "(kosong)" }];
    setAnswers(all);
    setDraft("");
    if (all.length < players.length) setPhase("passTulis");
    else {
      setShown(shuffle(all));
      setPhase("baca");
    }
  };
  const vote = (i: number) => {
    const v = { ...votes, [voter]: i };
    setVotes(v);
    if (Object.keys(v).length < players.length) setPhase("passVote");
    else {
      setScores((s) => addPoints(s, sentenceVotes(shown, v).gains));
      setPhase("hasil");
    }
  };

  return (
    <ToolLayout title="Lanjutkan Kalimat">
      <div className="mx-auto max-w-2xl space-y-5">
        {phase === "setup" && (
          <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
            <PlayersField text={text} setText={setText} count={players.length} min={3} max={12} />
            <p className="rounded-lg border border-line bg-bg p-3 text-sm text-muted">
              HP dioper, tiap orang melengkapi kalimat yang sama diam-diam. Semua jawaban dibacakan tanpa nama, lalu tiap orang memilih jawaban favorit selain miliknya. Satu suara satu poin.
            </p>
            <button onClick={start} disabled={players.length < 3} className="btn-tool-solid w-full py-3.5">
              <Users size={16} /> {players.length < 3 ? "Isi minimal 3 nama" : "Mulai"}
            </button>
          </div>
        )}

        {phase !== "setup" && phase !== "hasil" && phase !== "baca" && (
          <PromptCard>
            <Sentence text={prompt} />
          </PromptCard>
        )}

        {phase === "passTulis" && writer && <PassScreen to={writer} note={`${answers.length} dari ${players.length} sudah menulis`} onReady={() => setPhase("tulis")} />}

        {phase === "tulis" && writer && (
          <div className="space-y-3 rounded-xl border border-line bg-surface p-5">
            <label className="block text-sm">
              <span className="font-medium">Jawaban {writer}</span>
              <textarea
                autoFocus
                value={draft}
                maxLength={MAX}
                onChange={(e) => setDraft(e.target.value)}
                rows={2}
                className="mt-1 w-full rounded-md border border-line bg-bg p-2.5 text-lg focus:border-ink focus:outline-none"
              />
              <span className="text-muted">
                {draft.length}/{MAX}
              </span>
            </label>
            <button onClick={submit} disabled={!draft.trim()} className="btn-tool-solid w-full py-3.5">
              Simpan dan tutup <ArrowRight size={16} />
            </button>
            {answers.length === 0 && (
              <button onClick={() => deck.draw()} className="btn-tool w-full">
                <Shuffle size={15} /> Ganti kalimat
              </button>
            )}
          </div>
        )}

        {phase === "baca" && (
          <div className="space-y-3">
            <p className="text-center text-sm text-muted">Bacakan semua jawaban dengan lantang.</p>
            <ol className="space-y-2">
              {shown.map((a, i) => (
                <li key={i} className="rounded-xl border border-line bg-surface p-4 text-lg">
                  <span className="mr-2 text-sm tabular-nums text-muted">{i + 1}.</span>
                  <Sentence text={prompt} fill={a.text} />
                </li>
              ))}
            </ol>
            <button onClick={() => setPhase("passVote")} className="btn-tool-solid w-full py-3.5">
              Mulai vote
            </button>
          </div>
        )}

        {phase === "passVote" && voter && <PassScreen to={voter} note={`${Object.keys(votes).length} dari ${players.length} sudah vote`} onReady={() => setPhase("vote")} />}

        {phase === "vote" && voter && (
          <div className="space-y-3">
            <p className="text-center font-medium">{voter}, pilih jawaban favoritmu.</p>
            {shown.map((a, i) => (
              <button key={i} onClick={() => vote(i)} disabled={a.author === voter} className="block w-full rounded-xl border border-line bg-surface p-4 text-left hover:border-ink disabled:opacity-40">
                {a.text}
                {a.author === voter && <span className="block text-xs text-muted">jawabanmu</span>}
              </button>
            ))}
          </div>
        )}

        {phase === "hasil" && (
          <div className="space-y-3">
            <ol className="space-y-2">
              {shown
                .map((a, i) => ({ ...a, v: result.votes[i] }))
                .sort((x, y) => y.v - x.v)
                .map((a) => (
                  <li key={a.author} className="flex items-start justify-between gap-3 rounded-xl border border-line bg-surface p-4">
                    <span>
                      <Sentence text={prompt} fill={a.text} />
                      <span className="block text-sm text-muted">oleh {a.author}</span>
                    </span>
                    <span className="flex-shrink-0 tabular-nums font-semibold">{a.v} suara</span>
                  </li>
                ))}
            </ol>
            <button onClick={newRound} className="btn-tool-solid w-full py-3.5">
              Kalimat berikutnya
            </button>
          </div>
        )}

        {phase !== "setup" && <Scoreboard scores={scores} />}
        {phase !== "setup" && (
          <button onClick={() => setPhase("setup")} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
            <RotateCcw size={14} /> Ubah pemain
          </button>
        )}
      </div>
    </ToolLayout>
  );
}
