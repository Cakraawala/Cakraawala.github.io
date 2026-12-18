"use client";
import { useState } from "react";
import { ArrowRight, Lightbulb, RotateCcw, Users } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { PassScreen, PlayersField, Scoreboard, usePlayers } from "@/components/Party";
import { DUA_JUJUR_TOPIK } from "@/data/games/party-teks";
import { addPoints, liarRound } from "@/lib/party";

type Phase = "setup" | "passTeller" | "tulis" | "cerita" | "passVote" | "vote" | "hasil";
const randTopic = () => DUA_JUJUR_TOPIK[Math.floor(Math.random() * DUA_JUJUR_TOPIK.length)];

export default function DuaJujurPage() {
  const { text, setText, players } = usePlayers(12);
  const [phase, setPhase] = useState<Phase>("setup");
  const [turn, setTurn] = useState(0);
  const [lines, setLines] = useState(["", "", ""]);
  const [lie, setLie] = useState<number | null>(null);
  const [guesses, setGuesses] = useState<Record<string, number>>({});
  const [scores, setScores] = useState<Record<string, number>>({});
  const [topic, setTopic] = useState("");

  const teller = players[turn % Math.max(1, players.length)];
  const voters = players.filter((p) => p !== teller);
  const voter = voters[Object.keys(guesses).length];
  const label = (i: number) => lines[i].trim() || `Pernyataan ${i + 1}`;

  const newTurn = (t: number) => {
    setTurn(t);
    setLines(["", "", ""]);
    setLie(null);
    setGuesses({});
    setTopic(randTopic());
    setPhase("passTeller");
  };
  const start = () => {
    setScores(Object.fromEntries(players.map((p) => [p, 0])));
    newTurn(0);
  };
  const guess = (i: number) => {
    const g = { ...guesses, [voter]: i };
    setGuesses(g);
    if (Object.keys(g).length < voters.length) return setPhase("passVote");
    setScores((s) => addPoints(s, liarRound(teller, lie!, g)));
    setPhase("hasil");
  };
  const fooled = Object.values(guesses).filter((g) => g !== lie).length;

  const Statements = ({ onPick, reveal }: { onPick?: (i: number) => void; reveal?: boolean }) => (
    <div className="space-y-2">
      {[0, 1, 2].map((i) => {
        const who = reveal ? voters.filter((v) => guesses[v] === i) : [];
        const cls = reveal ? (i === lie ? "border-maroon border-2" : "border-term border-2") : "border-line";
        const body = (
          <>
            <span className="mr-2 text-sm tabular-nums text-muted">{i + 1}.</span>
            {label(i)}
            {reveal && <span className={`block text-sm ${i === lie ? "text-maroon" : "text-term"}`}>{i === lie ? "Bohong" : "Jujur"}</span>}
            {reveal && who.length > 0 && <span className="block text-xs text-muted">Dipilih: {who.join(", ")}</span>}
          </>
        );
        return onPick ? (
          <button key={i} onClick={() => onPick(i)} className={`block w-full rounded-xl border bg-surface p-4 text-left text-lg hover:border-ink ${cls}`}>
            {body}
          </button>
        ) : (
          <div key={i} className={`rounded-xl border bg-surface p-4 text-lg ${cls}`}>
            {body}
          </div>
        );
      })}
    </div>
  );

  return (
    <ToolLayout title="Dua Jujur Satu Bohong">
      <div className="mx-auto max-w-2xl space-y-5">
        {phase === "setup" && (
          <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
            <PlayersField text={text} setText={setText} count={players.length} min={3} max={12} />
            <p className="rounded-lg border border-line bg-bg p-3 text-sm text-muted">
              Gantian jadi pencerita: tulis tiga pernyataan tentang dirimu, dua benar dan satu bohong, lalu tandai yang bohong. Yang lain boleh bertanya, kemudian menebak diam-diam di HP. Tebakan benar dapat 1 poin, pencerita dapat 1 poin untuk tiap orang yang tertipu.
            </p>
            <button onClick={start} disabled={players.length < 3} className="btn-tool-solid w-full py-3.5">
              <Users size={16} /> {players.length < 3 ? "Isi minimal 3 nama" : "Mulai"}
            </button>
          </div>
        )}

        {phase === "passTeller" && teller && <PassScreen to={teller} note="Kamu pencerita ronde ini." onReady={() => setPhase("tulis")} />}

        {phase === "tulis" && (
          <div className="space-y-4 rounded-xl border border-line bg-surface p-5">
            <p className="inline-flex items-center gap-1.5 text-sm text-muted">
              <Lightbulb size={14} /> Ide topik: <b className="text-ink">{topic}</b>
              <button onClick={() => setTopic(randTopic())} className="underline hover:text-ink">
                ganti
              </button>
            </p>
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-start gap-2">
                <input
                  value={lines[i]}
                  onChange={(e) => setLines((l) => l.map((x, j) => (j === i ? e.target.value : x)))}
                  maxLength={90}
                  placeholder={`Pernyataan ${i + 1} (boleh dikosongkan, cukup diucapkan)`}
                  className="min-w-0 flex-1 rounded-md border border-line bg-bg p-2.5 focus:border-ink focus:outline-none"
                />
                <button onClick={() => setLie(i)} aria-pressed={lie === i} className={`flex-shrink-0 rounded-md border px-3 py-2.5 text-sm ${lie === i ? "border-maroon bg-maroon text-bg" : "border-line hover:border-ink"}`}>
                  Bohong
                </button>
              </div>
            ))}
            <button onClick={() => setPhase("cerita")} disabled={lie === null} className="btn-tool-solid w-full py-3.5">
              {lie === null ? "Tandai satu yang bohong" : "Siap, tutup jawabannya"} <ArrowRight size={16} />
            </button>
          </div>
        )}

        {phase === "cerita" && (
          <div className="space-y-4">
            <p className="text-center">
              <b>{teller}</b> membacakan tiga pernyataan. Yang lain boleh bertanya dulu.
            </p>
            <Statements />
            <button onClick={() => setPhase("passVote")} className="btn-tool-solid w-full py-3.5">
              Mulai menebak
            </button>
          </div>
        )}

        {phase === "passVote" && voter && <PassScreen to={voter} note={`${Object.keys(guesses).length} dari ${voters.length} sudah menebak`} onReady={() => setPhase("vote")} />}

        {phase === "vote" && voter && (
          <div className="space-y-3">
            <p className="text-center font-medium">{voter}, mana yang bohong?</p>
            <Statements onPick={guess} />
          </div>
        )}

        {phase === "hasil" && (
          <div className="space-y-4">
            <p className="text-center text-lg">
              {fooled === 0 ? `Tidak ada yang tertipu ${teller}.` : `${teller} menipu ${fooled} orang.`}
            </p>
            <Statements reveal />
            <button onClick={() => newTurn(turn + 1)} className="btn-tool-solid w-full py-3.5">
              Pencerita berikutnya: {players[(turn + 1) % players.length]}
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
