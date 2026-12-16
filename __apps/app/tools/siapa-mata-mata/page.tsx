"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import ToolLayout from "@/components/ToolLayout";
import ShareResultButton from "@/components/ShareResultButton";
import { BookOpen, Eye, EyeOff, Minus, Plus, RotateCcw, Shuffle, Timer, UserSearch, MapPin, Trophy } from "lucide-react";
import InfoModal from "@/components/InfoModal";
import Tutorial from "./_parts/Tutorial";
import { LOCATIONS } from "@/data/games/spy-locations";
import { shuffle } from "@/lib/random";
import { useLocalStorage } from "@/lib/useLocalStorage";

type Phase = "setup" | "reveal" | "play" | "result";
type Location = (typeof LOCATIONS)[number];

/** Locations shown per round. The full list is long, so each round picks a subset that always includes the real one. */
const ROUND_SIZE = 30;

function roundPool(loc: Location): Location[] {
  const others = shuffle(LOCATIONS.filter((l) => l.id !== loc.id)).slice(0, ROUND_SIZE - 1);
  return [loc, ...others].sort((a, b) => a.name.localeCompare(b.name, "id"));
}

interface Player {
  name: string;
  spy: boolean;
  role: string;
}

interface Result {
  spyWins: boolean;
  reason: string;
}

export default function SiapaMataMataPage() {
  const [names, setNames] = useLocalStorage<string[]>("spy-names", ["", "", "", ""]);
  const [spyCount, setSpyCount] = useState(1);
  const [minutes, setMinutes] = useState(8);
  const [phase, setPhase] = useState<Phase>("setup");
  const [players, setPlayers] = useState<Player[]>([]);
  const [location, setLocation] = useState<Location | null>(null);
  const [pool, setPool] = useState<Location[]>([]);
  const [help, setHelp] = useState(false);
  const closeHelp = useCallback(() => setHelp(false), []);
  const [revealIdx, setRevealIdx] = useState(0);
  const [showing, setShowing] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [firstAsker, setFirstAsker] = useState("");
  const [crossed, setCrossed] = useState<Set<number>>(new Set());
  const [action, setAction] = useState<"none" | "accuse" | "guess">("none");
  const [result, setResult] = useState<Result | null>(null);

  const filled = names.map((n) => n.trim()).filter(Boolean);
  const duplicate = new Set(filled.map((n) => n.toLowerCase())).size !== filled.length;
  const canStart = filled.length >= 3 && filled.length === names.length && spyCount < filled.length - 1 && !duplicate;

  useEffect(() => {
    if (phase !== "play" || timeLeft <= 0) return;
    const t = setTimeout(() => setTimeLeft((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, timeLeft]);

  const start = () => {
    const loc = LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)];
    const roles = shuffle(loc.roles);
    const spyIdx = new Set(shuffle(filled.map((_, i) => i)).slice(0, spyCount));
    let r = 0;
    const ps = filled.map((name, i) => (spyIdx.has(i) ? { name, spy: true, role: "Mata-mata" } : { name, spy: false, role: roles[r++ % roles.length] }));
    setLocation(loc);
    setPool(roundPool(loc));
    setPlayers(ps);
    setRevealIdx(0);
    setShowing(false);
    setCrossed(new Set());
    setAction("none");
    setResult(null);
    setPhase("reveal");
  };

  const nextReveal = () => {
    setShowing(false);
    if (revealIdx < players.length - 1) setRevealIdx((i) => i + 1);
    else {
      setTimeLeft(minutes * 60);
      setFirstAsker(players[Math.floor(Math.random() * players.length)].name);
      setPhase("play");
    }
  };

  const finish = (r: Result) => {
    setResult(r);
    setAction("none");
    setPhase("result");
  };

  const spies = useMemo(() => players.filter((p) => p.spy).map((p) => p.name), [players]);
  const helpModal = (
    <InfoModal open={help} onClose={closeHelp} title="Cara main Siapa Mata-mata">
      <Tutorial rounds={Math.min(ROUND_SIZE, LOCATIONS.length)} />
    </InfoModal>
  );
  const mmss = `${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, "0")}`;

  /* ── SETUP ── */
  if (phase === "setup") {
    return (
      <ToolLayout title="Siapa Mata-mata">
        <div className="mx-auto max-w-2xl space-y-5">
          <div className="space-y-2 rounded-lg border border-line bg-surface p-5 text-sm">
            <p className="font-semibold">Cara main</p>
            <p className="text-muted">
              Semua pemain tahu lokasi yang sama, misalnya <b className="text-ink">Warteg</b>, dan dapat peran masing-masing. Mata-mata tidak tahu lokasinya.
            </p>
            <p className="text-muted">
              Gantian saling tanya soal lokasi tanpa menyebut namanya. Warga mencari siapa mata-matanya, mata-mata berusaha menebak lokasi dari jawaban orang lain.
            </p>
            <button onClick={() => setHelp(true)} className="btn-tool mt-1">
              <BookOpen size={15} /> Cara main lengkap + contoh
            </button>
          </div>
          {helpModal}

          <div className="space-y-4 rounded-lg border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="font-semibold">Pemain ({names.length})</span>
              <div className="flex gap-2">
                <button onClick={() => names.length > 3 && setNames(names.slice(0, -1))} className="btn-tool px-2.5 py-1.5" aria-label="Kurangi pemain">
                  <Minus size={15} />
                </button>
                <button onClick={() => names.length < 12 && setNames([...names, ""])} className="btn-tool px-2.5 py-1.5" aria-label="Tambah pemain">
                  <Plus size={15} />
                </button>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {names.map((n, i) => (
                <input
                  key={i}
                  value={n}
                  maxLength={20}
                  placeholder={`Pemain ${i + 1}`}
                  onChange={(e) => setNames(names.map((x, j) => (j === i ? e.target.value : x)))}
                  className="rounded-lg border border-line bg-bg px-3 py-2.5 focus:border-ink focus:outline-none"
                />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-muted">Mata-mata:</span>
                {[1, 2].map((c) => (
                  <button key={c} onClick={() => setSpyCount(c)} className={`h-8 w-8 rounded-md border ${spyCount === c ? "border-ink bg-ink text-bg" : "border-line hover:border-ink"}`}>
                    {c}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted">Waktu:</span>
                {[5, 8, 10].map((m) => (
                  <button key={m} onClick={() => setMinutes(m)} className={`rounded-md border px-2.5 py-1 ${minutes === m ? "border-ink bg-ink text-bg" : "border-line hover:border-ink"}`}>
                    {m} mnt
                  </button>
                ))}
              </div>
            </div>
            {spyCount >= filled.length - 1 && filled.length >= 3 && <p className="text-sm text-maroon">Dua mata-mata butuh minimal 4 pemain.</p>}
            {duplicate && <p className="text-sm text-maroon">Ada nama yang sama. Bedakan sedikit, misalnya Budi A dan Budi B.</p>}
          </div>

          <button onClick={start} disabled={!canStart} className="btn-tool-solid w-full py-3.5">
            <Shuffle size={16} /> {canStart ? "Bagikan peran" : "Isi minimal 3 nama pemain"}
          </button>
        </div>
      </ToolLayout>
    );
  }

  /* ── REVEAL (pass the phone) ── */
  if (phase === "reveal") {
    const p = players[revealIdx];
    return (
      <ToolLayout title="Siapa Mata-mata">
        <div className="mx-auto max-w-md space-y-5 text-center">
          <p className="text-sm text-muted">
            Pemain {revealIdx + 1} dari {players.length}
          </p>
          <p className="text-2xl font-bold">Giliran {p.name}</p>
          <div className="flex min-h-48 flex-col items-center justify-center gap-2 rounded-xl border-2 border-ink bg-surface p-6">
            {!showing ? (
              <p className="text-muted">Pastikan cuma {p.name} yang lihat layar.</p>
            ) : p.spy ? (
              <>
                <UserSearch size={36} className="text-maroon" />
                <p className="text-2xl font-bold text-maroon">Kamu mata-mata</p>
                <p className="text-sm text-muted">Kamu tidak tahu lokasinya. Dengarkan, lalu tebak.</p>
              </>
            ) : (
              <>
                <MapPin size={30} />
                <p className="text-sm text-muted">Lokasi</p>
                <p className="text-3xl font-bold">{location?.name}</p>
                <p className="text-sm">
                  Peranmu: <b>{p.role}</b>
                </p>
              </>
            )}
          </div>
          {!showing ? (
            <button onClick={() => setShowing(true)} className="btn-tool-solid w-full py-3.5">
              <Eye size={16} /> Lihat peranku
            </button>
          ) : (
            <button onClick={nextReveal} className="btn-tool-solid w-full py-3.5">
              <EyeOff size={16} /> {revealIdx < players.length - 1 ? `Tutup, oper ke ${players[revealIdx + 1].name}` : "Tutup dan mulai main"}
            </button>
          )}
        </div>
      </ToolLayout>
    );
  }

  /* ── PLAY / RESULT ── */
  return (
    <ToolLayout title="Siapa Mata-mata">
      <div className="mx-auto max-w-3xl space-y-5">
        {phase === "result" && result ? (
          <div className="space-y-3 rounded-xl border-2 border-ink bg-surface p-5">
            <p className="flex items-center gap-2 text-2xl font-bold">
              <Trophy size={22} className="text-maroon" /> {result.spyWins ? "Mata-mata menang" : "Warga menang"}
            </p>
            <p className="text-muted">{result.reason}</p>
            <p>
              Lokasi: <b>{location?.name}</b> · Mata-mata: <b>{spies.join(", ")}</b>
            </p>
            <div className="flex flex-wrap gap-1.5 text-sm">
              {players.map((p) => (
                <span key={p.name} className={`rounded-md border px-2 py-0.5 ${p.spy ? "border-maroon text-maroon" : "border-line"}`}>
                  {p.name}: {p.role}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button onClick={start} className="btn-tool-solid">
                <Shuffle size={15} /> Ronde baru
              </button>
              <button onClick={() => setPhase("setup")} className="btn-tool">
                <RotateCcw size={15} /> Ubah pemain
              </button>
              <ShareResultButton
                filename="siapa-mata-mata-hasil"
                card={{
                  kicker: "Siapa Mata-mata",
                  headline: result.spyWins ? "Mata-mata menang" : "Warga menang",
                  sub: result.reason,
                  rows: [
                    ["Lokasi", location?.name ?? "-"],
                    ["Mata-mata", spies.join(", ")],
                    ["Pemain", String(players.length)],
                  ],
                  path: "/tools/siapa-mata-mata",
                }}
              />
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4">
              <div>
                <p className="text-sm text-muted">Yang bertanya pertama</p>
                <p className="text-xl font-bold">{firstAsker}</p>
              </div>
              <button onClick={() => setHelp(true)} className="btn-tool order-last px-3 py-1.5 text-sm sm:order-none">
                <BookOpen size={14} /> Cara main
              </button>
              <div className={`flex items-center gap-2 text-3xl font-bold tabular-nums ${timeLeft <= 30 ? "text-maroon" : ""}`}>
                <Timer size={24} /> {timeLeft > 0 ? mmss : "Habis"}
              </div>
            </div>
            {timeLeft === 0 && <p className="rounded-lg border border-maroon p-3 text-sm text-maroon">Waktu habis. Diskusi singkat, lalu tuduh satu orang.</p>}

            <div className="grid gap-2 sm:grid-cols-2">
              <button onClick={() => setAction(action === "accuse" ? "none" : "accuse")} className={action === "accuse" ? "btn-tool-solid" : "btn-tool"}>
                <UserSearch size={16} /> Tuduh seseorang
              </button>
              <button onClick={() => setAction(action === "guess" ? "none" : "guess")} className={action === "guess" ? "btn-tool-solid" : "btn-tool"}>
                <MapPin size={16} /> Mata-mata menebak lokasi
              </button>
            </div>

            {action === "accuse" && (
              <div className="rounded-xl border border-ink bg-surface p-4">
                <p className="mb-2 text-sm text-muted">Siapa yang paling banyak dicurigai?</p>
                <div className="flex flex-wrap gap-2">
                  {players.map((p) => (
                    <button
                      key={p.name}
                      onClick={() =>
                        finish(
                          p.spy
                            ? { spyWins: false, reason: `${p.name} memang mata-mata dan berhasil ditangkap.` }
                            : { spyWins: true, reason: `${p.name} ternyata warga biasa. Mata-mata lolos.` }
                        )
                      }
                      className="btn-tool"
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {action === "guess" && (
              <div className="rounded-xl border border-ink bg-surface p-4">
                <p className="mb-2 text-sm text-muted">Mata-mata memilih lokasi. Sekali tebak, langsung selesai.</p>
                <div className="flex flex-wrap gap-2">
                  {pool.map((l) => (
                    <button
                      key={l.id}
                      onClick={() =>
                        finish(
                          l.id === location?.id
                            ? { spyWins: true, reason: `Mata-mata menebak "${l.name}" dengan benar.` }
                            : { spyWins: false, reason: `Mata-mata menebak "${l.name}", padahal lokasinya ${location?.name}.` }
                        )
                      }
                      className="rounded-md border border-line px-3 py-1.5 text-sm hover:border-ink"
                    >
                      {l.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-line bg-surface p-4">
              <p className="mb-2 text-sm text-muted">Daftar lokasi ronde ini ({pool.length} dari {LOCATIONS.length}). Tap untuk mencoret yang menurutmu bukan.</p>
              <div className="flex flex-wrap gap-1.5">
                {pool.map((l) => {
                  const off = crossed.has(l.id);
                  return (
                    <button
                      key={l.id}
                      onClick={() =>
                        setCrossed((s) => {
                          const n = new Set(s);
                          if (off) n.delete(l.id);
                          else n.add(l.id);
                          return n;
                        })
                      }
                      className={`rounded-md border px-2.5 py-1 text-sm ${off ? "border-line text-muted line-through" : "border-line hover:border-ink"}`}
                    >
                      {l.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
      {helpModal}
    </ToolLayout>
  );
}
