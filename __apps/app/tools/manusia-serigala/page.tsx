"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Moon, Play, Plus, RotateCcw, Sun, Trophy, Volume2, VolumeX, X } from "lucide-react";
import ToolLayout from "@/components/ToolLayout";
import { useLocalStorage } from "@/lib/useLocalStorage";
import { MAX_PLAYERS, MIN_PLAYERS, OPTIONAL_ROLES, ROLE_INFO, assignRoles, countsOk, hasLiving, kill, nightDeaths, nightVictim, suggestedCounts, winner, type Player, type Role, type RoleCounts, type Winner } from "@/lib/serigala";
import { beep, unlockAudio } from "@/lib/sound";

interface Settings {
  names: string[];
  counts: RoleCounts;
  talkMinutes: number;
  revealRole: boolean;
  voice: boolean;
}

const DEFAULT_NAMES = ["Pemain 1", "Pemain 2", "Pemain 3", "Pemain 4", "Pemain 5", "Pemain 6"];
const DEFAULTS: Settings = { names: DEFAULT_NAMES, counts: suggestedCounts(6), talkMinutes: 3, revealRole: true, voice: true };

type Phase = "setup" | "bagi" | "malam" | "pagi" | "siang" | "vote" | "tembak" | "usir" | "selesai";
type NightRole = "serigala" | "peramal" | "pelindung" | "penyihir";
const NIGHT_ORDER: NightRole[] = ["serigala", "peramal", "pelindung", "penyihir"];
const WAKE: Record<NightRole, string> = {
  serigala: "Serigala, buka mata. Sepakati satu korban, lalu pilih di layar.",
  peramal: "Peramal, buka mata. Pilih satu orang untuk diterawang.",
  pelindung: "Pelindung, buka mata. Pilih satu orang untuk dilindungi.",
  penyihir: "Penyihir, buka mata. Pakai ramuanmu atau lewati.",
};
const SLEEP: Record<NightRole, string> = {
  serigala: "Serigala, tutup mata.",
  peramal: "Peramal, tutup mata.",
  pelindung: "Pelindung, tutup mata.",
  penyihir: "Penyihir, tutup mata.",
};

function say(text: string, on: boolean) {
  if (!on || typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "id-ID";
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
}

export default function ManusiaSerigalaPage() {
  const [cfg, setCfg] = useLocalStorage<Settings>("ms-settings", DEFAULTS);
  const [phase, setPhase] = useState<Phase>("setup");
  const [players, setPlayers] = useState<Player[]>([]);
  const [seen, setSeen] = useState<Set<number>>(new Set());
  const [peek, setPeek] = useState<number | null>(null);
  const [peekOpen, setPeekOpen] = useState(false);
  const [day, setDay] = useState(1);
  const [stepIdx, setStepIdx] = useState(0);
  const [sub, setSub] = useState<"pilih" | "hasil" | "tutup">("pilih");
  const [target, setTarget] = useState<number | null>(null);
  const [protect, setProtect] = useState<number | null>(null);
  const [lastProtect, setLastProtect] = useState<number | null>(null);
  const [seerPick, setSeerPick] = useState<number | null>(null);
  const [news, setNews] = useState<string[]>([]);
  const [hunterNext, setHunterNext] = useState<"siang" | "usir">("siang");
  const [pendingHunter, setPendingHunter] = useState(false);
  const [talkEnd, setTalkEnd] = useState(0);
  const [now, setNow] = useState(0);
  const [won, setWon] = useState<Winner>(null);
  const waitRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // timeouts run with old closures: read the latest players and night choices from refs
  const playersRef = useRef<Player[]>([]);
  const targetRef = useRef<number | null>(null);
  const protectRef = useRef<number | null>(null);
  // penyihir: ramuan sekali pakai per permainan, pilihan malam ini lewat ref (dibaca saat fajar)
  const [potions, setPotions] = useState({ heal: true, poison: true });
  const [witchSave, setWitchSave] = useState(false);
  const [witchPoison, setWitchPoison] = useState<number | null>(null);
  const saveRef = useRef(false);
  const poisonRef = useRef<number | null>(null);
  const [princeShown, setPrinceShown] = useState(false);
  const setPs = (ps: Player[]) => {
    playersRef.current = ps;
    setPlayers(ps);
  };
  const pickTarget = (i: number) => {
    targetRef.current = i;
    setTarget(i);
  };
  const pickProtect = (i: number) => {
    protectRef.current = i;
    setProtect(i);
  };

  const steps = NIGHT_ORDER.filter((r) => (r === "serigala" ? true : !!cfg.counts[r]));
  const step = steps[stepIdx];
  const alive = players.map((p, i) => ({ ...p, i })).filter((p) => p.alive);

  useEffect(() => () => void (waitRef.current && clearTimeout(waitRef.current)), []);

  // discussion timer
  useEffect(() => {
    if (phase !== "siang") return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [phase]);

  const finishIfWon = (ps: Player[]) => {
    const w = winner(ps);
    if (w) {
      setWon(w);
      setPhase("selesai");
      say(w === "serigala" ? "Serigala menang." : "Warga menang.", cfg.voice);
      return true;
    }
    return false;
  };

  const start = () => {
    unlockAudio();
    setPs(assignRoles(cfg.names.map((n, i) => n.trim() || `Pemain ${i + 1}`), cfg.counts));
    setSeen(new Set());
    setPeek(null);
    setDay(1);
    setLastProtect(null);
    setPotions({ heal: true, poison: true });
    setPrinceShown(false);
    setWon(null);
    setPhase("bagi");
  };

  const beginNight = () => {
    setStepIdx(0);
    setTarget(null);
    setProtect(null);
    targetRef.current = null;
    protectRef.current = null;
    setSeerPick(null);
    setWitchSave(false);
    setWitchPoison(null);
    saveRef.current = false;
    poisonRef.current = null;
    setPhase("malam");
    say("Malam tiba. Semua tutup mata.", cfg.voice);
    setSub("tutup");
    // short pause before the first role wakes
    waitRef.current = setTimeout(() => wakeStep(0), 3500);
  };

  const wakeStep = (k: number) => {
    setStepIdx(k);
    setSub("pilih");
    const r = steps[k];
    say(WAKE[r], cfg.voice);
    beep(440, 120, "sine", 0.06);
    // a dead role still "wakes" so the others can't tell who is gone
    if (!hasLiving(playersRef.current, r)) {
      waitRef.current = setTimeout(() => sleepStep(k), 5000 + Math.random() * 4000);
    }
  };

  const sleepStep = (k: number) => {
    setSub("tutup");
    say(SLEEP[steps[k]], cfg.voice);
    waitRef.current = setTimeout(
      () => {
        if (k + 1 < steps.length) wakeStep(k + 1);
        else dawn();
      },
      2500 + Math.random() * 2000,
    );
  };

  const dawn = () => {
    const pr = protectRef.current;
    setLastProtect(pr);
    const ps = playersRef.current;
    const deaths = nightDeaths(targetRef.current, pr, saveRef.current, poisonRef.current);
    if (saveRef.current || poisonRef.current !== null) setPotions((p) => ({ heal: p.heal && !saveRef.current, poison: p.poison && poisonRef.current === null }));
    setPs(deaths.reduce((acc, i) => kill(acc, i), ps));
    const lines = deaths.length
      ? deaths.flatMap((v) => [`Semalam ${ps[v].name} mati.`, ...(cfg.revealRole ? [`${ps[v].name} adalah ${ROLE_INFO[ps[v].role].label}.`] : [])])
      : ["Semalam tidak ada yang mati."];
    setNews(lines);
    setPendingHunter(deaths.some((v) => ps[v].role === "pemburu"));
    say(`Pagi tiba, semua buka mata. ${lines.join(" ")}`, cfg.voice);
    setPhase("pagi");
  };

  const afterMorning = () => {
    if (finishIfWon(playersRef.current)) return;
    if (pendingHunter) {
      setPendingHunter(false);
      setHunterNext("siang");
      setPhase("tembak");
      say("Pemburu, pilih satu orang untuk ditembak.", cfg.voice);
      return;
    }
    startTalk();
  };

  const startTalk = () => {
    setTalkEnd(Date.now() + cfg.talkMinutes * 60_000);
    setNow(Date.now());
    setPhase("siang");
  };

  const vote = (i: number | null) => {
    if (i === null) {
      setNews(["Tidak ada yang diusir hari ini."]);
      say("Tidak ada yang diusir hari ini.", cfg.voice);
      setPhase("usir");
      return;
    }
    if (players[i].role === "pangeran" && !princeShown) {
      setPrinceShown(true);
      const line = `${players[i].name} ternyata Pangeran, jadi batal diusir.`;
      setNews([line]);
      say(line, cfg.voice);
      setPhase("usir");
      return;
    }
    const after = kill(players, i);
    setPs(after);
    const line = `${players[i].name} diusir warga${cfg.revealRole ? `, ternyata ${ROLE_INFO[players[i].role].label}` : ""}.`;
    setNews([line]);
    say(line, cfg.voice);
    if (finishIfWon(after)) return;
    if (players[i].role === "pemburu") {
      setHunterNext("usir");
      setPhase("tembak");
      say("Pemburu, pilih satu orang untuk ditembak.", cfg.voice);
      return;
    }
    setPhase("usir");
  };

  const shoot = (i: number) => {
    const after = kill(players, i);
    setPs(after);
    const line = `Pemburu menembak ${players[i].name}${cfg.revealRole ? `, ternyata ${ROLE_INFO[players[i].role].label}` : ""}.`;
    setNews((n) => [...n, line]);
    say(line, cfg.voice);
    if (finishIfWon(after)) return;
    if (hunterNext === "siang") startTalk();
    else setPhase("usir");
  };

  const nextNight = () => {
    setDay((d) => d + 1);
    beginNight();
  };

  const Wrap = ({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) => (
    <ToolLayout title="Manusia Serigala">
      <div className={`mx-auto max-w-xl space-y-4 ${dark ? "rounded-2xl bg-neutral-950 p-5 text-neutral-100" : ""}`}>{children}</div>
    </ToolLayout>
  );

  const PickList = ({ items, onPick, selected, dark }: { items: { i: number; name: string }[]; onPick: (i: number) => void; selected?: number | null; dark?: boolean }) => (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {items.map((p) => (
        <button
          key={p.i}
          type="button"
          onClick={() => onPick(p.i)}
          className={`rounded-lg border-2 px-3 py-3 font-medium ${
            dark ? (selected === p.i ? "border-neutral-100 bg-neutral-100 text-neutral-950" : "border-neutral-100/30 hover:border-neutral-100") : selected === p.i ? "border-ink bg-ink text-bg" : "border-line bg-surface hover:border-ink"
          }`}
        >
          {p.name}
        </button>
      ))}
    </div>
  );

  // ---------- setup ----------
  if (phase === "setup") {
    const n = cfg.names.length;
    const ok = countsOk(n, cfg.counts);
    const setNames = (names: string[]) => setCfg({ ...cfg, names, counts: suggestedCounts(names.length) });
    const toggle = (r: (typeof OPTIONAL_ROLES)[number]) => setCfg({ ...cfg, counts: { ...cfg.counts, [r]: !cfg.counts[r] } });
    return (
      <ToolLayout title="Manusia Serigala">
        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="min-w-0 space-y-3 rounded-xl border border-line bg-surface p-5">
            <p className="font-medium">
              Pemain ({n}, {MIN_PLAYERS}-{MAX_PLAYERS} orang)
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {cfg.names.map((nm, i) => (
                <div key={i} className="flex gap-1">
                  <input
                    value={nm}
                    onChange={(e) => setCfg({ ...cfg, names: cfg.names.map((x, k) => (k === i ? e.target.value.slice(0, 16) : x)) })}
                    aria-label={`Nama pemain ${i + 1}`}
                    className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-2"
                  />
                  {n > MIN_PLAYERS && (
                    <button type="button" onClick={() => setNames(cfg.names.filter((_, k) => k !== i))} className="btn-tool px-2" aria-label="Hapus pemain">
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {n < MAX_PLAYERS && (
              <button type="button" onClick={() => setNames([...cfg.names, `Pemain ${n + 1}`])} className="btn-tool w-full">
                <Plus size={15} /> Tambah pemain
              </button>
            )}
          </div>
          <div className="min-w-0 space-y-4">
            <div className="space-y-3 rounded-xl border border-line bg-surface p-5 text-sm">
              <p className="font-medium">Peran</p>
              <div className="flex items-center justify-between">
                <span>Serigala</span>
                <span className="flex items-center gap-2">
                  <button type="button" className="btn-tool px-3" onClick={() => setCfg({ ...cfg, counts: { ...cfg.counts, serigala: Math.max(1, cfg.counts.serigala - 1) } })}>
                    -
                  </button>
                  <span className="w-6 text-center font-semibold tabular-nums">{cfg.counts.serigala}</span>
                  <button type="button" className="btn-tool px-3" onClick={() => setCfg({ ...cfg, counts: { ...cfg.counts, serigala: cfg.counts.serigala + 1 } })}>
                    +
                  </button>
                </span>
              </div>
              {OPTIONAL_ROLES.map((r) => (
                <label key={r} className="flex items-start gap-2">
                  <input type="checkbox" className="mt-1" checked={!!cfg.counts[r]} onChange={() => toggle(r)} />
                  <span>
                    {ROLE_INFO[r].label}
                    {(r === "penyihir" || r === "pangeran") && <span className="block text-xs text-muted">{ROLE_INFO[r].desc}</span>}
                  </span>
                </label>
              ))}
              <p className="text-xs text-muted">Sisanya jadi Warga. Saran: 1 serigala tiap 4 pemain.</p>
              {!ok && <p className="text-maroon">Jumlah serigala harus kurang dari separuh pemain.</p>}
              <p className="pt-2 font-medium">Waktu diskusi siang</p>
              <div className="grid grid-cols-4 gap-2">
                {[2, 3, 5, 8].map((m) => (
                  <button key={m} type="button" onClick={() => setCfg({ ...cfg, talkMinutes: m })} className={cfg.talkMinutes === m ? "btn-tool-solid px-2" : "btn-tool px-2"}>
                    {m} mnt
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={cfg.revealRole} onChange={(e) => setCfg({ ...cfg, revealRole: e.target.checked })} />
                Umumkan peran orang yang mati
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={cfg.voice} onChange={(e) => setCfg({ ...cfg, voice: e.target.checked })} />
                Narator suara (pakai suara bawaan perangkat)
              </label>
            </div>
            <button type="button" onClick={start} disabled={!ok} className="btn-tool-solid w-full py-3.5">
              <Play size={16} /> Bagikan peran
            </button>
          </div>
          <div className="rounded-xl border border-line bg-surface p-5 text-sm text-muted lg:col-span-2">
            <p className="mb-1 font-medium text-ink">Alur permainan</p>
            HP ini jadi moderator. Pertama, tiap pemain bergiliran melihat perannya sendiri. Malam hari semua tutup mata; layar (dan narator) memanggil Serigala, Peramal, Pelindung, lalu Penyihir (kalau dipakai) satu per satu
            untuk memilih di HP yang ditaruh di tengah. Pagi hari diumumkan siapa yang mati, lalu semua berdiskusi dan voting siapa yang diusir. Warga menang kalau semua serigala terusir, serigala
            menang kalau jumlahnya sama dengan sisa warga.
          </div>
        </div>
      </ToolLayout>
    );
  }

  // ---------- role reveal ----------
  if (phase === "bagi") {
    if (peek !== null) {
      const p = players[peek];
      return (
        <Wrap dark={peekOpen}>
          {!peekOpen ? (
            <div className="space-y-4 rounded-xl border-2 border-ink bg-surface p-6 text-center">
              <p className="text-lg">
                Pastikan cuma <b>{p.name}</b> yang melihat layar.
              </p>
              <button type="button" onClick={() => setPeekOpen(true)} className="btn-tool-solid w-full py-3.5">
                <Eye size={16} /> Lihat peranku
              </button>
              <button type="button" onClick={() => setPeek(null)} className="btn-tool w-full">
                Batal
              </button>
            </div>
          ) : (
            <div className="space-y-4 text-center">
              <p className="opacity-70">{p.name}, kamu adalah</p>
              <p className={`text-4xl font-bold ${p.role === "serigala" ? "text-red-500" : ""}`}>{ROLE_INFO[p.role].label}</p>
              <p className="opacity-80">{ROLE_INFO[p.role].desc}</p>
              {p.role === "serigala" && cfg.counts.serigala > 1 && (
                <p className="text-sm opacity-80">
                  Teman serigalamu:{" "}
                  {players
                    .filter((x, k) => x.role === "serigala" && k !== peek)
                    .map((x) => x.name)
                    .join(", ")}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setSeen((s) => new Set(s).add(peek));
                  setPeek(null);
                  setPeekOpen(false);
                }}
                className="w-full rounded-lg border-2 border-neutral-100 py-3.5 font-semibold"
              >
                <EyeOff size={16} className="mr-1 inline" /> Sembunyikan, lalu oper HP
              </button>
            </div>
          )}
        </Wrap>
      );
    }
    return (
      <Wrap>
        <p className="text-center text-muted">Oper HP bergiliran. Ketuk namamu untuk melihat peran ({seen.size} dari {players.length} sudah).</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {players.map((p, i) => (
            <button key={i} type="button" onClick={() => setPeek(i)} className={`rounded-lg border-2 px-3 py-3 font-medium ${seen.has(i) ? "border-line text-muted" : "border-ink bg-surface"}`}>
              {p.name}
              {seen.has(i) && <span className="block text-xs">sudah</span>}
            </button>
          ))}
        </div>
        <button type="button" onClick={beginNight} disabled={seen.size < players.length} className="btn-tool-solid w-full py-3.5">
          <Moon size={16} /> Mulai malam pertama
        </button>
      </Wrap>
    );
  }

  // ---------- night ----------
  if (phase === "malam") {
    const r = step;
    const roleAlive = r && hasLiving(players, r);
    return (
      <Wrap dark>
        <p className="text-center text-sm opacity-70">
          <Moon size={14} className="mr-1 inline" /> Malam ke-{day}
        </p>
        {sub === "tutup" || !r ? (
          <p className="py-16 text-center text-2xl font-semibold">{r && stepIdx >= 0 && sub === "tutup" ? SLEEP[r] : "Semua tutup mata."}</p>
        ) : (
          <>
            <p className="text-center text-xl font-semibold">{WAKE[r]}</p>
            {!roleAlive ? (
              <p className="py-10 text-center opacity-70">Tunggu sebentar...</p>
            ) : r === "serigala" ? (
              <>
                <PickList dark items={alive.filter((p) => p.role !== "serigala")} selected={target} onPick={pickTarget} />
                <button type="button" disabled={target === null} onClick={() => sleepStep(stepIdx)} className="w-full rounded-lg bg-neutral-100 py-3.5 font-semibold text-neutral-950 disabled:opacity-40">
                  Pilih korban
                </button>
              </>
            ) : r === "peramal" ? (
              sub === "hasil" && seerPick !== null ? (
                <div className="space-y-4 text-center">
                  <p className="text-lg">
                    {players[seerPick].name} <b className={players[seerPick].role === "serigala" ? "text-red-500" : ""}>{players[seerPick].role === "serigala" ? "adalah SERIGALA" : "bukan serigala"}</b>.
                  </p>
                  <button type="button" onClick={() => sleepStep(stepIdx)} className="w-full rounded-lg bg-neutral-100 py-3.5 font-semibold text-neutral-950">
                    Sudah lihat
                  </button>
                </div>
              ) : (
                <>
                  <PickList dark items={alive.filter((p) => p.role !== "peramal")} selected={seerPick} onPick={setSeerPick} />
                  <button type="button" disabled={seerPick === null} onClick={() => setSub("hasil")} className="w-full rounded-lg bg-neutral-100 py-3.5 font-semibold text-neutral-950 disabled:opacity-40">
                    Terawang
                  </button>
                </>
              )
            ) : r === "penyihir" ? (
              (() => {
                const v = nightVictim(target, protect);
                return (
                  <div className="space-y-4">
                    <p className="text-center">{v !== null ? <>Malam ini <b className="text-red-500">{players[v].name}</b> diserang serigala.</> : "Malam ini tidak ada yang terluka."}</p>
                    {potions.heal && v !== null && (
                      <button
                        type="button"
                        onClick={() => {
                          saveRef.current = !witchSave;
                          setWitchSave(!witchSave);
                        }}
                        className={`w-full rounded-lg border-2 py-3 font-semibold ${witchSave ? "border-neutral-100 bg-neutral-100 text-neutral-950" : "border-neutral-100/40"}`}
                      >
                        {witchSave ? "Diselamatkan" : "Pakai ramuan penyelamat"}
                      </button>
                    )}
                    {potions.poison ? (
                      <>
                        <p className="text-center text-sm opacity-70">Racun (opsional): pilih satu orang, ketuk lagi untuk batal.</p>
                        <PickList
                          dark
                          items={alive.filter((p) => p.role !== "penyihir")}
                          selected={witchPoison}
                          onPick={(i) => {
                            const nv = witchPoison === i ? null : i;
                            poisonRef.current = nv;
                            setWitchPoison(nv);
                          }}
                        />
                      </>
                    ) : (
                      <p className="text-center text-sm opacity-70">Racun sudah dipakai.</p>
                    )}
                    {!potions.heal && <p className="text-center text-sm opacity-70">Ramuan penyelamat sudah dipakai.</p>}
                    <button type="button" onClick={() => sleepStep(stepIdx)} className="w-full rounded-lg bg-neutral-100 py-3.5 font-semibold text-neutral-950">
                      Selesai
                    </button>
                  </div>
                );
              })()
            ) : (
              <>
                <PickList dark items={alive.filter((p) => p.i !== lastProtect)} selected={protect} onPick={pickProtect} />
                {lastProtect !== null && <p className="text-center text-xs opacity-70">{players[lastProtect].name} dilindungi semalam, jadi tidak bisa dipilih lagi.</p>}
                <button type="button" disabled={protect === null} onClick={() => sleepStep(stepIdx)} className="w-full rounded-lg bg-neutral-100 py-3.5 font-semibold text-neutral-950 disabled:opacity-40">
                  Lindungi
                </button>
              </>
            )}
          </>
        )}
      </Wrap>
    );
  }

  // ---------- morning ----------
  if (phase === "pagi") {
    return (
      <Wrap>
        <div className="space-y-3 rounded-xl border-2 border-ink bg-surface p-6 text-center">
          <Sun className="mx-auto text-amber-400" />
          <p className="text-sm text-muted">Pagi hari ke-{day}</p>
          {news.map((l, i) => (
            <p key={i} className="text-lg font-semibold">
              {l}
            </p>
          ))}
          <button type="button" onClick={afterMorning} className="btn-tool-solid w-full py-3.5">
            Lanjut
          </button>
        </div>
        <AliveList players={players} reveal={cfg.revealRole} />
      </Wrap>
    );
  }

  // ---------- hunter ----------
  if (phase === "tembak") {
    return (
      <Wrap>
        <div className="space-y-3 rounded-xl border-2 border-ink bg-surface p-5 text-center">
          <p className="text-lg font-semibold">Pemburu mati dan sempat menembak. Siapa sasarannya?</p>
          <PickList items={alive} onPick={shoot} />
        </div>
      </Wrap>
    );
  }

  // ---------- day talk ----------
  if (phase === "siang") {
    const left = Math.max(0, Math.ceil((talkEnd - now) / 1000));
    return (
      <Wrap>
        <div className="space-y-3 rounded-xl border-2 border-ink bg-surface p-6 text-center">
          <p className="text-sm text-muted">Diskusi hari ke-{day}</p>
          <p className={`font-mono text-6xl font-bold tabular-nums ${left <= 15 ? "text-maroon" : ""}`}>
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
          </p>
          <p className="text-muted">{left === 0 ? "Waktu diskusi habis." : "Siapa yang mencurigakan? Setelah diskusi, voting satu orang untuk diusir."}</p>
          <button type="button" onClick={() => setPhase("vote")} className="btn-tool-solid w-full py-3.5">
            Mulai voting
          </button>
        </div>
        <AliveList players={players} reveal={cfg.revealRole} />
      </Wrap>
    );
  }

  // ---------- vote ----------
  if (phase === "vote") {
    return (
      <Wrap>
        <div className="space-y-3 rounded-xl border-2 border-ink bg-surface p-5">
          <p className="text-center font-semibold">Hasil voting: siapa yang diusir?</p>
          <PickList items={alive} onPick={(i) => confirm(`Usir ${players[i].name}?`) && vote(i)} />
          <button type="button" onClick={() => vote(null)} className="btn-tool w-full">
            Tidak ada yang diusir (seri atau batal)
          </button>
        </div>
      </Wrap>
    );
  }

  // ---------- after the vote ----------
  if (phase === "usir") {
    return (
      <Wrap>
        <div className="space-y-3 rounded-xl border-2 border-ink bg-surface p-6 text-center">
          <p className="text-sm text-muted">Akhir hari ke-{day}</p>
          {news.map((l, i) => (
            <p key={i} className="text-lg font-semibold">
              {l}
            </p>
          ))}
          <button type="button" onClick={nextNight} className="btn-tool-solid w-full py-3.5">
            <Moon size={16} /> Malam tiba
          </button>
        </div>
        <AliveList players={players} reveal={cfg.revealRole} />
      </Wrap>
    );
  }

  // ---------- end ----------
  return (
    <Wrap>
      <div className="space-y-3 rounded-xl border-2 border-ink bg-surface p-6 text-center">
        <Trophy className="mx-auto text-term" />
        <p className="text-2xl font-semibold">{won === "serigala" ? "Serigala menang" : "Warga menang"}</p>
        <p className="text-muted">Selesai di hari ke-{day}.</p>
        {news.length > 0 && <p className="text-sm text-muted">{news[news.length - 1]}</p>}
      </div>
      <ul className="divide-y divide-line rounded-xl border border-line bg-surface text-sm">
        {players.map((p, i) => (
          <li key={i} className="flex items-center justify-between p-3">
            <span className={p.alive ? "" : "text-muted line-through"}>{p.name}</span>
            <span className={p.role === "serigala" ? "font-semibold text-maroon" : ""}>{ROLE_INFO[p.role].label}</span>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <button type="button" onClick={start} className="btn-tool-solid flex-1">
          <RotateCcw size={15} /> Main lagi
        </button>
        <button type="button" onClick={() => setPhase("setup")} className="btn-tool flex-1">
          Ubah pemain
        </button>
        <button type="button" onClick={() => setCfg({ ...cfg, voice: !cfg.voice })} className="btn-tool" aria-label="Narator suara">
          {cfg.voice ? <Volume2 size={15} /> : <VolumeX size={15} />}
        </button>
      </div>
    </Wrap>
  );
}

function AliveList({ players, reveal }: { players: Player[]; reveal: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-1.5 text-sm sm:grid-cols-3">
      {players.map((p, i) => (
        <li key={i} className={`rounded-md border px-3 py-2 ${p.alive ? "border-line bg-surface" : "border-transparent text-muted line-through"}`}>
          {p.name}
          {!p.alive && reveal && <span className="block text-xs no-underline">{ROLE_INFO[p.role as Role].label}</span>}
        </li>
      ))}
    </ul>
  );
}
