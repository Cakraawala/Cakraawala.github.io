"use client";
import { useState } from "react";
import { Handshake, RotateCcw, Swords, Users } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { pill } from "@/components/CalcParts";
import { CountdownBar, PassScreen, PlayersField, Scoreboard, useCountdown, usePlayers } from "@/components/Party";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { TRUST_PAYOFF, addPoints, pairUp, ranked, trustScore, type Choice } from "@/lib/party";

type Phase = "setup" | "ngobrol" | "pass" | "pilih" | "hasil" | "selesai";
interface Result {
  a: string;
  b: string;
  ca: Choice;
  cb: Choice;
  pa: number;
  pb: number;
}

export default function PercayaKhianatPage() {
  const { text, setText, players } = usePlayers(12);
  const [rounds, setRounds] = useLocalStorage("pk-rounds", 6);
  const [talk, setTalk] = useLocalStorage("pk-talk", 30);
  const [phase, setPhase] = useState<Phase>("setup");
  const [round, setRound] = useState(1);
  const [pairs, setPairs] = useState<[string, string][]>([]);
  const [rest, setRest] = useState<string | null>(null);
  const [rested, setRested] = useState<Record<string, number>>({});
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const [results, setResults] = useState<Result[]>([]);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [stats, setStats] = useState<Record<string, { trust: number; total: number }>>({});
  const timer = useCountdown(() => setPhase("pass"));

  const order = pairs.flat();
  const chooser = order[Object.keys(choices).length];

  const newRound = (r: number, restedNow = rested) => {
    const p = pairUp(players, restedNow);
    setPairs(p.pairs);
    setRest(p.rest);
    if (p.rest) setRested({ ...restedNow, [p.rest]: (restedNow[p.rest] ?? 0) + 1 });
    setChoices({});
    setRound(r);
    if (talk) {
      setPhase("ngobrol");
      timer.start(talk);
    } else setPhase("pass");
  };

  const start = () => {
    setScores(Object.fromEntries(players.map((p) => [p, 0])));
    setStats({});
    setRested({});
    newRound(1, {});
  };

  const choose = (c: Choice) => {
    const next = { ...choices, [chooser]: c };
    setChoices(next);
    if (Object.keys(next).length < order.length) return setPhase("pass");
    const res = pairs.map(([a, b]) => {
      const [pa, pb] = trustScore(next[a], next[b]);
      return { a, b, ca: next[a], cb: next[b], pa, pb };
    });
    setResults(res);
    setScores((s) => addPoints(s, Object.fromEntries(res.flatMap((r) => [[r.a, r.pa], [r.b, r.pb]]))));
    setStats((s) => {
      const o = { ...s };
      for (const [p, c] of Object.entries(next)) o[p] = { trust: (o[p]?.trust ?? 0) + (c === "percaya" ? 1 : 0), total: (o[p]?.total ?? 0) + 1 };
      return o;
    });
    setPhase("hasil");
  };

  const rate = (p: string) => (stats[p]?.total ? stats[p].trust / stats[p].total : 0);
  const byTrust = [...players].filter((p) => stats[p]?.total).sort((a, b) => rate(b) - rate(a));

  return (
    <ToolLayout title="Percaya atau Khianat">
      <div className="mx-auto max-w-2xl space-y-5">
        {phase === "setup" && (
          <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
            <PlayersField text={text} setText={setText} count={players.length} min={3} max={12} />
            <div className="space-y-2">
              <p className="text-sm font-medium">Jumlah ronde</p>
              <div className="flex flex-wrap gap-2">
                {[4, 6, 8, 10].map((n) => (
                  <button key={n} onClick={() => setRounds(n)} className={pill(rounds === n)}>
                    {n} ronde
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Waktu ngobrol sebelum memilih</p>
              <div className="flex flex-wrap gap-2">
                {[0, 30, 60].map((n) => (
                  <button key={n} onClick={() => setTalk(n)} className={pill(talk === n)}>
                    {n ? `${n} detik` : "Tanpa ngobrol"}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-line bg-bg p-3 text-sm">
              <p className="mb-1 font-medium">Cara main</p>
              <p className="text-muted">
                Tiap ronde pemain dipasangkan acak. Boleh ngobrol dan janji apa saja, lalu masing-masing memilih diam-diam di HP. Sama-sama percaya: {TRUST_PAYOFF.both} poin. Satu khianat: pengkhianat {TRUST_PAYOFF.betrayer}, yang dikhianati {TRUST_PAYOFF.sucker}. Sama-sama khianat: {TRUST_PAYOFF.none} poin.
              </p>
            </div>
            <button onClick={start} disabled={players.length < 3} className="btn-tool-solid w-full py-3.5">
              <Users size={16} /> {players.length < 3 ? "Isi minimal 3 nama" : "Mulai"}
            </button>
          </div>
        )}

        {phase !== "setup" && phase !== "selesai" && (
          <p className="text-center text-sm text-muted">
            Ronde {round} dari {rounds}
            {round === rounds && " (ronde terakhir)"}
          </p>
        )}

        {phase === "ngobrol" && timer.left !== null && (
          <div className="space-y-4 rounded-xl border-2 border-ink bg-surface p-6">
            <p className="text-center font-medium">Pasangan ronde ini. Silakan berunding.</p>
            <ul className="space-y-1 text-center text-lg">
              {pairs.map(([a, b]) => (
                <li key={a}>
                  <b>{a}</b> dan <b>{b}</b>
                </li>
              ))}
            </ul>
            {rest && <p className="text-center text-sm text-muted">{rest} istirahat ronde ini.</p>}
            <CountdownBar left={timer.left} total={talk} />
            <button
              onClick={() => {
                timer.stop();
                setPhase("pass");
              }}
              className="btn-tool w-full"
            >
              Sudah, mulai memilih
            </button>
          </div>
        )}

        {phase === "pass" && chooser && <PassScreen to={chooser} note={`${Object.keys(choices).length} dari ${order.length} sudah memilih`} onReady={() => setPhase("pilih")} />}

        {phase === "pilih" && chooser && (
          <div className="space-y-4 rounded-xl border-2 border-ink bg-surface p-6 text-center">
            <p className="text-lg">
              <b>{chooser}</b>, pasanganmu <b>{pairs.find((p) => p.includes(chooser))!.find((x) => x !== chooser)}</b>.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => choose("percaya")} className="flex flex-col items-center gap-2 rounded-xl border-2 border-term p-5 font-semibold hover:bg-bg">
                <Handshake size={28} /> Percaya
              </button>
              <button onClick={() => choose("khianat")} className="flex flex-col items-center gap-2 rounded-xl border-2 border-maroon p-5 font-semibold text-maroon hover:bg-bg">
                <Swords size={28} /> Khianat
              </button>
            </div>
          </div>
        )}

        {phase === "hasil" && (
          <div className="space-y-4">
            <ul className="space-y-2">
              {results.map((r) => (
                <li key={r.a} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-xl border border-line bg-surface p-3 text-center">
                  <span>
                    <b className="block truncate">{r.a}</b>
                    <span className={r.ca === "percaya" ? "text-term" : "text-maroon"}>{r.ca === "percaya" ? "Percaya" : "Khianat"}</span> <span className="tabular-nums text-muted">+{r.pa}</span>
                  </span>
                  <span className="text-muted">vs</span>
                  <span>
                    <b className="block truncate">{r.b}</b>
                    <span className={r.cb === "percaya" ? "text-term" : "text-maroon"}>{r.cb === "percaya" ? "Percaya" : "Khianat"}</span> <span className="tabular-nums text-muted">+{r.pb}</span>
                  </span>
                </li>
              ))}
            </ul>
            <button onClick={() => (round >= rounds ? setPhase("selesai") : newRound(round + 1))} className="btn-tool-solid w-full py-3.5">
              {round >= rounds ? "Lihat hasil akhir" : "Ronde berikutnya"}
            </button>
          </div>
        )}

        {phase === "selesai" && (
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-ink bg-surface p-6 text-center">
              <p className="text-sm text-muted">Juara</p>
              <p className="text-2xl font-semibold">{ranked(scores)[0]?.[0]}</p>
              {byTrust.length > 1 && (
                <p className="mt-3 text-sm text-muted">
                  Paling bisa dipercaya: <b className="text-ink">{byTrust[0]}</b> ({Math.round(rate(byTrust[0]) * 100)}%). Paling licik: <b className="text-ink">{byTrust.at(-1)}</b> ({Math.round(rate(byTrust.at(-1)!) * 100)}%).
                </p>
              )}
            </div>
            <button onClick={start} className="btn-tool-solid w-full py-3.5">
              Main lagi
            </button>
          </div>
        )}

        {phase !== "setup" && <Scoreboard scores={scores} />}

        {phase !== "setup" && (
          <button onClick={() => (timer.stop(), setPhase("setup"))} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
            <RotateCcw size={14} /> Ubah pemain atau aturan
          </button>
        )}
      </div>
    </ToolLayout>
  );
}
