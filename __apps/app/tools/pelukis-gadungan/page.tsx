"use client";
import { useState } from "react";
import { Check, Palette, RotateCcw, Users, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { pill } from "@/components/CalcParts";
import DrawCanvas, { INK_NAMES, inkBg, type Stroke } from "@/components/DrawCanvas";
import { NameGrid, PassScreen, PlayersField, Scoreboard, usePlayers } from "@/components/Party";
import { CHARADE_WORDS } from "@/data/games/tebak-gaya";
import { DRAW_CATEGORIES } from "@/data/games/party-gambar";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { cryptoInt, shuffle } from "@/lib/random";
import { addPoints } from "@/lib/party";

type Phase = "setup" | "pass" | "peran" | "gambar" | "vote" | "tebak" | "hasil";
const MAX = 8; // satu warna per pemain

export default function PelukisGadunganPage() {
  const { text, setText, players: all } = usePlayers(15);
  const players = all.slice(0, MAX);
  const [cats, setCats] = useLocalStorage<string[]>("pg-cats", DRAW_CATEGORIES);
  const [laps, setLaps] = useLocalStorage("pg-laps", 2);
  const [phase, setPhase] = useState<Phase>("setup");
  const [order, setOrder] = useState<string[]>([]);
  const [fake, setFake] = useState("");
  const [word, setWord] = useState({ category: "", word: "" });
  const [seen, setSeen] = useState(0);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [accused, setAccused] = useState<string | null>(null);
  const [fakeWins, setFakeWins] = useState(false);
  const [scores, setScores] = useState<Record<string, number>>({});
  const turn = strokes.length;
  const drawer = order[turn % Math.max(1, order.length)];
  const colorOf = (p: string) => order.indexOf(p);
  const totalTurns = order.length * laps;

  const toggle = (c: string) => setCats((p) => (p.includes(c) ? (p.length > 1 ? p.filter((x) => x !== c) : p) : [...p, c]));
  const newRound = () => {
    const pool = CHARADE_WORDS.filter((w) => cats.includes(w.category));
    const w = pool[cryptoInt(pool.length)];
    setWord({ category: w.category, word: w.word });
    setFake(players[cryptoInt(players.length)]);
    setOrder(shuffle(players));
    setStrokes([]);
    setSeen(0);
    setAccused(null);
    setPhase("pass");
  };
  const start = () => {
    if (!Object.keys(scores).length) setScores(Object.fromEntries(players.map((p) => [p, 0])));
    newRound();
  };
  const finish = (fakeWon: boolean) => {
    setFakeWins(fakeWon);
    setScores((s) => addPoints(s, fakeWon ? { [fake]: 2 } : Object.fromEntries(players.filter((p) => p !== fake).map((p) => [p, 1]))));
    setPhase("hasil");
  };

  return (
    <ToolLayout title="Pelukis Gadungan">
      <div className="mx-auto max-w-2xl space-y-5">
        {phase === "setup" && (
          <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
            <PlayersField text={text} setText={setText} count={all.length} min={4} max={MAX} />
            <div className="space-y-2">
              <p className="text-sm font-medium">Kategori kata</p>
              <div className="flex flex-wrap gap-2">
                {DRAW_CATEGORIES.map((c) => (
                  <button key={c} onClick={() => toggle(c)} aria-pressed={cats.includes(c)} className={pill(cats.includes(c))}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Coretan per orang</p>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3].map((n) => (
                  <button key={n} onClick={() => setLaps(n)} className={pill(laps === n)}>
                    {n}x
                  </button>
                ))}
              </div>
            </div>
            <p className="rounded-lg border border-line bg-bg p-3 text-sm text-muted">
              Semua tahu kata rahasianya, kecuali satu orang: pelukis gadungan. Gantian menambah satu coretan tanpa mengangkat jari, masing-masing dengan warnanya sendiri. Lalu tunjuk siapa yang gadungan. Kalau gadungan ketahuan, dia masih bisa menang dengan menebak katanya.
            </p>
            <button onClick={start} disabled={players.length < 4} className="btn-tool-solid w-full py-3.5">
              <Users size={16} /> {players.length < 4 ? "Isi minimal 4 nama" : "Bagikan peran"}
            </button>
          </div>
        )}

        {phase === "pass" && players[seen] && <PassScreen to={players[seen]} note={`${seen} dari ${players.length} sudah melihat peran`} onReady={() => setPhase("peran")} />}

        {phase === "peran" && players[seen] && (
          <div className="space-y-4 rounded-xl border-2 border-ink bg-surface p-6 text-center">
            <p className="text-sm text-muted">Kategori: {word.category}</p>
            {players[seen] === fake ? (
              <>
                <p className="text-2xl font-semibold text-maroon">Kamu pelukis gadungan</p>
                <p className="text-sm text-muted">Kamu tidak tahu katanya. Ikuti gambar orang lain dan jangan sampai ketahuan.</p>
              </>
            ) : (
              <>
                <p className="text-sm text-muted">Kata rahasia</p>
                <p className="text-3xl font-semibold">{word.word}</p>
              </>
            )}
            <button
              onClick={() => {
                if (seen + 1 < players.length) {
                  setSeen(seen + 1);
                  setPhase("pass");
                } else setPhase("gambar");
              }}
              className="btn-tool-solid w-full py-3.5"
            >
              Tutup
            </button>
          </div>
        )}

        {phase === "gambar" && (
          <div className="space-y-3">
            <p className="text-center">
              <span className={`mr-1.5 inline-block h-3 w-3 rounded-full align-middle ${inkBg(colorOf(drawer))}`} />
              Giliran <b>{drawer}</b> ({INK_NAMES[colorOf(drawer)].toLowerCase()}), satu coretan. <span className="text-muted">Kategori: {word.category}</span>
            </p>
            <DrawCanvas
              strokes={strokes}
              color={colorOf(drawer)}
              size={1}
              onStroke={(s) => {
                const next = [...strokes, s];
                setStrokes(next);
                if (next.length >= totalTurns) setPhase("vote");
              }}
            />
            <p className="text-center text-sm text-muted">
              Coretan {turn + 1} dari {totalTurns}
            </p>
          </div>
        )}

        {phase === "vote" && (
          <div className="space-y-3">
            <DrawCanvas strokes={strokes} disabled />
            <p className="text-center font-medium">Diskusi, lalu hitung sampai tiga dan tunjuk bareng. Siapa yang paling banyak ditunjuk?</p>
            <NameGrid
              names={players}
              onPick={(p) => {
                setAccused(p);
                if (p === fake) setPhase("tebak");
                else finish(true);
              }}
            />
          </div>
        )}

        {phase === "tebak" && (
          <div className="space-y-4 rounded-xl border-2 border-ink bg-surface p-6 text-center">
            <p className="text-lg">
              Benar, <b>{fake}</b> pelukis gadungan. Satu kesempatan menebak katanya.
            </p>
            <details className="text-sm text-muted">
              <summary className="cursor-pointer">Lihat kata untuk dicocokkan</summary>
              <p className="mt-1 text-lg font-semibold text-ink">{word.word}</p>
            </details>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => finish(false)} className="btn-tool py-3.5">
                <X size={16} /> Salah
              </button>
              <button onClick={() => finish(true)} className="btn-tool-solid py-3.5">
                <Check size={16} /> Benar
              </button>
            </div>
          </div>
        )}

        {phase === "hasil" && (
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-ink bg-surface p-6 text-center">
              <p className="text-2xl font-semibold">{fakeWins ? `${fake} menang` : "Para pelukis menang"}</p>
              <p className="mt-1 text-muted">
                Gadungan: <b className="text-ink">{fake}</b>. Kata: <b className="text-ink">{word.word}</b>.
                {accused && accused !== fake && ` Yang ditunjuk malah ${accused}.`}
              </p>
            </div>
            <DrawCanvas strokes={strokes} disabled />
            <button onClick={newRound} className="btn-tool-solid w-full py-3.5">
              <Palette size={16} /> Ronde berikutnya
            </button>
          </div>
        )}

        {phase !== "setup" && phase !== "pass" && phase !== "peran" && <Scoreboard scores={scores} onReset={() => setScores(Object.fromEntries(players.map((p) => [p, 0])))} />}
        {phase !== "setup" && (
          <button onClick={() => setPhase("setup")} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
            <RotateCcw size={14} /> Ubah pemain atau aturan
          </button>
        )}
      </div>
    </ToolLayout>
  );
}
