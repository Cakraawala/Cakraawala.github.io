"use client";
import { useEffect, useState } from "react";
import { Check, Crosshair, Eye, RotateCcw, Users, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { pill } from "@/components/CalcParts";
import { NameGrid, PassScreen, PlayersField, Scoreboard, usePlayers } from "@/components/Party";
import { MISI_AKSI, MISI_KATA, MISI_PANCING } from "@/data/games/party-teks";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { shuffle } from "@/lib/random";
import { fmtClock } from "@/lib/timer";
import { addPoints } from "@/lib/party";

type Kind = "kata" | "aksi" | "pancing";
type Phase = "setup" | "pass" | "lihat" | "main" | "tuduh" | "tertuduh" | "cek" | "selesai";
const KINDS: { k: Kind; label: string; pool: readonly string[]; show: (m: string) => string }[] = [
  { k: "kata", label: "Ucapkan kata", pool: MISI_KATA, show: (m) => `Ucapkan kata "${m}" dengan wajar di obrolan.` },
  { k: "aksi", label: "Lakukan aksi", pool: MISI_AKSI, show: (m) => m },
  { k: "pancing", label: "Pancing orang lain", pool: MISI_PANCING, show: (m) => m },
];
const POINTS = { sukses: 2, tebakBenar: 1, tebakSalah: -1 };

export default function MisiRahasiaPage() {
  const { text, setText, players } = usePlayers(15);
  const [kinds, setKinds] = useLocalStorage<Kind[]>("mr-kinds", ["kata", "aksi", "pancing"]);
  const [mins, setMins] = useLocalStorage("mr-mins", 10);
  const [phase, setPhase] = useState<Phase>("setup");
  const [missions, setMissions] = useState<Record<string, string>>({});
  const [seen, setSeen] = useState(0);
  const [caught, setCaught] = useState<string[]>([]);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [scores, setScores] = useState<Record<string, number>>({});
  const [accuser, setAccuser] = useState<string | null>(null);
  const [endAt, setEndAt] = useState(0);
  const [now, setNow] = useState(0);
  const [log, setLog] = useState<string[]>([]);

  const toggle = (k: Kind) => setKinds((p) => (p.includes(k) ? (p.length > 1 ? p.filter((x) => x !== k) : p) : [...p, k]));

  const start = () => {
    const pool = shuffle(KINDS.filter((x) => kinds.includes(x.k)).flatMap((x) => x.pool.map((m) => x.show(m))));
    setMissions(Object.fromEntries(players.map((p, i) => [p, pool[i % pool.length]])));
    setScores(Object.fromEntries(players.map((p) => [p, 0])));
    setCaught([]);
    setDone({});
    setLog([]);
    setSeen(0);
    setPhase("pass");
  };
  const beginPlay = () => {
    const end = Date.now() + mins * 60_000;
    setEndAt(end);
    setNow(Date.now());
    setPhase("main");
  };
  useEffect(() => {
    if (!endAt) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [endAt]);
  const left = Math.max(0, endAt - now);
  const judge = (target: string, right: boolean) => {
    setScores((s) => addPoints(s, { [accuser!]: right ? POINTS.tebakBenar : POINTS.tebakSalah }));
    if (right) setCaught((c) => [...c, target]);
    setLog((l) => [`${accuser} menebak misi ${target}: ${right ? "benar" : "salah"}`, ...l]);
    setAccuser(null);
    setPhase("main");
  };
  const finish = () => {
    setScores((s) => addPoints(s, Object.fromEntries(Object.entries(done).filter(([, v]) => v).map(([p]) => [p, POINTS.sukses]))));
    setPhase("selesai");
  };
  const free = players.filter((p) => !caught.includes(p));
  const [target, setTarget] = useState<string | null>(null);

  return (
    <ToolLayout title="Misi Rahasia">
      <div className="mx-auto max-w-2xl space-y-5">
        {phase === "setup" && (
          <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
            <PlayersField text={text} setText={setText} count={players.length} min={3} max={15} />
            <div className="space-y-2">
              <p className="text-sm font-medium">Jenis misi</p>
              <div className="flex flex-wrap gap-2">
                {KINDS.map((x) => (
                  <button key={x.k} onClick={() => toggle(x.k)} aria-pressed={kinds.includes(x.k)} className={pill(kinds.includes(x.k))}>
                    {x.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Lama permainan</p>
              <div className="flex flex-wrap gap-2">
                {[5, 10, 15, 30].map((n) => (
                  <button key={n} onClick={() => setMins(n)} className={pill(mins === n)}>
                    {n} menit
                  </button>
                ))}
              </div>
            </div>
            <p className="rounded-lg border border-line bg-bg p-3 text-sm text-muted">
              Tiap orang dapat misi rahasia, lalu ngobrol seperti biasa. Curiga seseorang sedang menjalankan misi? Tebak misinya. Benar +{POINTS.tebakBenar} dan misi dia gagal, salah {POINTS.tebakSalah}. Misi yang selesai tanpa ketahuan +{POINTS.sukses}.
            </p>
            <button onClick={start} disabled={players.length < 3} className="btn-tool-solid w-full py-3.5">
              <Users size={16} /> {players.length < 3 ? "Isi minimal 3 nama" : "Bagikan misi"}
            </button>
          </div>
        )}

        {phase === "pass" && players[seen] && <PassScreen to={players[seen]} note={`${seen} dari ${players.length} sudah melihat misi`} onReady={() => setPhase("lihat")} />}

        {phase === "lihat" && players[seen] && (
          <div className="space-y-4 rounded-xl border-2 border-ink bg-surface p-6 text-center">
            <p className="text-sm text-muted">Misi rahasia {players[seen]}</p>
            <p className="text-2xl font-semibold leading-snug">{missions[players[seen]]}</p>
            <button
              onClick={() => {
                if (seen + 1 < players.length) {
                  setSeen(seen + 1);
                  setPhase("pass");
                } else beginPlay();
              }}
              className="btn-tool-solid w-full py-3.5"
            >
              Sudah hafal, tutup
            </button>
          </div>
        )}

        {phase === "main" && (
          <div className="space-y-4">
            <div className="rounded-xl border-2 border-ink bg-surface p-6 text-center">
              <p className="text-sm text-muted">{left > 0 ? "Sisa waktu" : "Waktu habis"}</p>
              <p className={`text-5xl font-semibold tabular-nums ${left < 60_000 ? "text-maroon" : ""}`}>{fmtClock(left)}</p>
              <p className="mt-2 text-sm text-muted">
                {free.length} dari {players.length} misi masih aman
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setPhase("tuduh")} className="btn-tool py-3.5">
                <Crosshair size={16} /> Ada yang menebak
              </button>
              <button onClick={() => setPhase("cek")} className="btn-tool-solid py-3.5">
                Selesai
              </button>
            </div>
            {log.length > 0 && (
              <ul className="space-y-1 text-sm text-muted">
                {log.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {phase === "tuduh" && (
          <div className="space-y-3">
            <p className="text-center font-medium">Siapa yang menebak?</p>
            <NameGrid
              names={players}
              onPick={(p) => {
                setAccuser(p);
                setTarget(null);
                setPhase("tertuduh");
              }}
            />
            <button onClick={() => setPhase("main")} className="btn-tool w-full">
              Batal
            </button>
          </div>
        )}

        {phase === "tertuduh" && accuser && (
          <div className="space-y-3">
            {!target ? (
              <>
                <p className="text-center font-medium">{accuser} menebak misi siapa?</p>
                <NameGrid names={free.filter((p) => p !== accuser)} onPick={setTarget} />
              </>
            ) : (
              <div className="space-y-4 rounded-xl border-2 border-ink bg-surface p-6 text-center">
                <p>
                  {accuser}, ucapkan tebakanmu. Lalu <b>{target}</b> lihat misinya di bawah dan jawab jujur.
                </p>
                <details className="rounded-lg border border-line p-3 text-left">
                  <summary className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-muted">
                    <Eye size={14} /> Misi {target} (hanya untuk dicocokkan)
                  </summary>
                  <p className="mt-2 font-medium">{missions[target]}</p>
                </details>
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => judge(target, false)} className="btn-tool py-3.5">
                    <X size={16} /> Salah
                  </button>
                  <button onClick={() => judge(target, true)} className="btn-tool-solid py-3.5">
                    <Check size={16} /> Benar
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {phase === "cek" && (
          <div className="space-y-3">
            <p className="text-center font-medium">Siapa yang berhasil menyelesaikan misinya?</p>
            {free.map((p) => (
              <button key={p} onClick={() => setDone((d) => ({ ...d, [p]: !d[p] }))} aria-pressed={!!done[p]} className={`flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left ${done[p] ? "border-term border-2" : "border-line"} bg-surface`}>
                <span>
                  <b>{p}</b>
                  <span className="block text-sm text-muted">{missions[p]}</span>
                </span>
                <span className={done[p] ? "text-term" : "text-muted"}>{done[p] ? "Berhasil" : "Belum"}</span>
              </button>
            ))}
            {free.length === 0 && <p className="text-center text-muted">Semua misi ketahuan.</p>}
            <button onClick={finish} className="btn-tool-solid w-full py-3.5">
              Lihat skor
            </button>
          </div>
        )}

        {phase === "selesai" && (
          <div className="space-y-3">
            <ul className="space-y-2">
              {players.map((p) => (
                <li key={p} className="rounded-xl border border-line bg-surface p-3 text-sm">
                  <b>{p}</b> <span className={caught.includes(p) ? "text-maroon" : done[p] ? "text-term" : "text-muted"}>{caught.includes(p) ? "ketahuan" : done[p] ? "berhasil" : "tidak selesai"}</span>
                  <span className="block text-muted">{missions[p]}</span>
                </li>
              ))}
            </ul>
            <button onClick={start} className="btn-tool-solid w-full py-3.5">
              Main lagi, misi baru
            </button>
          </div>
        )}

        {phase !== "setup" && phase !== "pass" && phase !== "lihat" && <Scoreboard scores={scores} />}
        {phase !== "setup" && (
          <button onClick={() => setPhase("setup")} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
            <RotateCcw size={14} /> Ubah pemain atau aturan
          </button>
        )}
      </div>
    </ToolLayout>
  );
}
