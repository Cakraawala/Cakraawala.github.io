"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ToolLayout from "@/components/ToolLayout";
import ShareResultButton from "@/components/ShareResultButton";
import { Bell, Cherry, Citrus, Clover, Flame, Gem, Grape, PartyPopper, Smartphone, Star, Bike, Utensils, type LucideIcon } from "lucide-react";
import { fmtIDR, fmtIDRShort } from "@/lib/format";
import { seeded } from "@/lib/random";
import {
  DEFAULT_BEHAVIOUR,
  DEFAULT_CONFIG,
  REASON_TEXT,
  baseWinChance,
  deposit,
  newPlayer,
  ruinReachProbability,
  simulatePlayer,
  spin,
  withdrawBlock,
  type Behaviour,
  type OperatorConfig,
  type PlayerState,
  type Reason,
  type SimPlayer,
  type SlotSymbol,
  type SpinResult,
} from "@/lib/gambling";

const SYMBOL_ICON: Record<SlotSymbol, { icon: LucideIcon | null; color: string }> = {
  cherry: { icon: Cherry, color: "text-red-700" },
  citrus: { icon: Citrus, color: "text-amber-700" },
  bell: { icon: Bell, color: "text-yellow-700" },
  gem: { icon: Gem, color: "text-sky-700" },
  grape: { icon: Grape, color: "text-purple-700" },
  star: { icon: Star, color: "text-orange-700" },
  clover: { icon: Clover, color: "text-green-700" },
  seven: { icon: null, color: "text-maroon" },
};

function SlotIcon({ s, size = 48 }: { s: SlotSymbol; size?: number }) {
  const { icon: Icon, color } = SYMBOL_ICON[s];
  return Icon ? <Icon size={size} strokeWidth={1.75} className={color} aria-label={s} /> : <span className={`font-bold ${color}`} style={{ fontSize: size * 0.9, lineHeight: 1 }}>7</span>;
}

const ALL_SYMBOLS = Object.keys(SYMBOL_ICON) as SlotSymbol[];

type Tab = "play" | "reveal" | "lab" | "myth";

interface LogEntry {
  n: number;
  bet: number;
  result: SpinResult;
  balance: number;
}

const REASON_STYLE: Record<Reason, string> = {
  bait: "border-amber-700 text-amber-700",
  locked: "border-maroon text-maroon",
  "near-miss": "border-purple-700 text-purple-700",
  win: "border-term text-term",
  loss: "border-line text-muted",
};

const FAKE_NAMES = ["us***88", "ga***ok", "rz***21", "dw***99", "bo***07", "sa***12", "jk***45", "an***30", "mr***77", "ty***03"];
const DEPOSIT = 100_000;

/* ── Small UI helpers ─────────────────────────────────────────────────── */

function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = "",
  hint,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  hint?: string;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  return (
    <label className="block">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-muted">{label}</span>
        <span className="font-bold tabular-nums">{format ? format(value) : `${value}${suffix}`}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-maroon" />
      {hint && <span className="text-[10px] text-muted">{hint}</span>}
    </label>
  );
}

function Stat({ label, value, tone = "" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="border border-line bg-surface p-3">
      <p className="text-[10px] text-muted">{label}</p>
      <p className={`text-lg font-bold tabular-nums ${tone}`}>{value}</p>
    </div>
  );
}

/* ── Page ─────────────────────────────────────────────────────────────── */

export default function JudolExposedPage() {
  const [tab, setTab] = useState<Tab>("play");

  // Act 1: the player's session (operator uses DEFAULT_CONFIG, hidden from the player)
  const [seed, setSeed] = useState(1);
  const randRef = useRef<() => number>(seeded(1));
  const [player, setPlayer] = useState<PlayerState>(newPlayer());
  const [log, setLog] = useState<LogEntry[]>([]);
  const [deposits, setDeposits] = useState<number[]>([]); // spin index at which each deposit happened
  const [bet, setBet] = useState(5_000);
  const [reels, setReels] = useState<SlotSymbol[]>(["seven", "seven", "seven"]);
  const [spinning, setSpinning] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [ticker, setTicker] = useState(0);

  // Act 3: lab config, shared with the replay in act 2
  const [cfg, setCfg] = useState<OperatorConfig>(DEFAULT_CONFIG);
  const [beh, setBeh] = useState<Behaviour>(DEFAULT_BEHAVIOUR);

  useEffect(() => {
    const s = Math.floor(Math.random() * 1e9) + 1;
    setSeed(s);
    randRef.current = seeded(s);
    const t = setInterval(() => setTicker((x) => x + 1), 2600);
    return () => clearInterval(t);
  }, []);

  const spinsPlayed = log.length;
  const canSpin = player.balance >= bet && !spinning;

  const doDeposit = () => {
    setPlayer((p) => deposit(DEFAULT_CONFIG, p, DEPOSIT));
    setDeposits((d) => [...d, log.length]);
    setNotice(player.deposited === 0 ? `Bonus new member ${DEFAULT_CONFIG.bonusPct}%! Saldo jadi ${fmtIDR(DEPOSIT * 2)}.` : null);
  };

  const doSpin = (count = 1) => {
    if (!canSpin) return;
    setSpinning(true);
    setNotice(null);
    let st = player;
    const entries: LogEntry[] = [];
    for (let i = 0; i < count && st.balance >= bet; i++) {
      const { result, state } = spin(DEFAULT_CONFIG, st, bet, randRef.current);
      st = state;
      entries.push({ n: st.spins, bet, result, balance: st.balance });
    }
    // short reel animation, then show the last result
    const last = entries[entries.length - 1];
    let frames = 0;
    const anim = setInterval(() => {
      frames++;
      setReels([...ALL_SYMBOLS].sort(() => Math.random() - 0.5).slice(0, 3));
      if (frames >= 6) {
        clearInterval(anim);
        setReels(last.result.reels);
        setPlayer(st);
        setLog((l) => [...l, ...entries]);
        setSpinning(false);
        if (last.result.reason === "near-miss") setNotice("Hampir jackpot! Tinggal satu lagi...");
        else if (last.result.mult >= 10) setNotice(`MENANG BESAR x${last.result.mult}!`);
      }
    }, 60);
  };

  const tryWithdraw = () => {
    const block = withdrawBlock(DEFAULT_CONFIG, player);
    setNotice(block ? `Withdraw ditolak. ${block}` : "Withdraw diproses... (di situs asli, sering 'pending' berhari-hari)");
  };

  const resetSession = () => {
    const s = Math.floor(Math.random() * 1e9) + 1;
    setSeed(s);
    randRef.current = seeded(s);
    setPlayer(newPlayer());
    setLog([]);
    setDeposits([]);
    setReels(["seven", "seven", "seven"]);
    setNotice(null);
    setTab("play");
  };

  // Session summary for the reveal
  const summary = useMemo(() => {
    const wagered = log.reduce((a, e) => a + e.bet, 0);
    const paid = log.reduce((a, e) => a + e.result.payout, 0);
    const count = (r: Reason) => log.filter((e) => e.result.reason === r).length;
    const firstLossStreakAfterBait = log.findIndex((e) => e.result.reason !== "bait");
    return {
      wagered,
      paid,
      rtp: wagered ? (paid / wagered) * 100 : 0,
      bait: count("bait"),
      baitWins: log.filter((e) => e.result.reason === "bait" && e.result.mult > 0).length,
      locked: count("locked"),
      near: count("near-miss"),
      wins: count("win"),
      losses: count("loss"),
      firstLossStreakAfterBait,
    };
  }, [log]);

  // Replay: same seed, same bets and deposits, but with the lab settings
  const replay = useMemo(() => {
    if (!log.length) return null;
    const rand = seeded(seed);
    let st = newPlayer();
    let di = 0;
    for (let i = 0; i < log.length; i++) {
      while (di < deposits.length && deposits[di] <= i) {
        st = deposit(cfg, st, DEPOSIT);
        di++;
      }
      if (st.balance < log[i].bet) break;
      st = spin(cfg, st, log[i].bet, rand).state;
    }
    return st;
  }, [log, deposits, seed, cfg]);

  const tabs: { k: Tab; label: string }[] = [
    { k: "play", label: "1. Main" },
    { k: "reveal", label: "2. Panel bandar" },
    { k: "lab", label: "3. Lab: kamu bandarnya" },
    { k: "myth", label: "4. Mitos" },
  ];

  return (
    <ToolLayout
      title="Di Balik Layar Judol"
      description="Main dulu, lalu buka panel bandar yang mengatur setiap spin. Semua angka bisa kamu ubah dan buktikan sendiri."
    >
      <p className="mb-5 border border-ink bg-surface px-4 py-2.5 text-xs">
        SIMULASI EDUKASI. Tidak ada uang sungguhan, tidak meniru situs mana pun. Judi online ilegal di Indonesia.
      </p>

      <div className="flex flex-wrap gap-2 mb-6 text-xs">
        {tabs.map((t) => (
          <button key={t.k} onClick={() => setTab(t.k)} className={`px-3 py-1.5 border border-ink transition-colors ${tab === t.k ? "bg-ink text-bg" : "hover:bg-ink hover:text-bg"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── ACT 1: PLAY ───────────────────────────────────────────── */}
      {tab === "play" && (
        <div className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-6">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 text-[11px]">
              <span className="px-2 py-1 bg-term text-bg">RTP LIVE {DEFAULT_CONFIG.advertisedRtp}%</span>
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-maroon text-bg animate-pulse"><Flame size={12} /> Jam gacor</span>
              <span className="px-2 py-1 border border-ink">Bonus new member {DEFAULT_CONFIG.bonusPct}%</span>
            </div>

            <div className="border-2 border-ink bg-ink p-5 text-center">
              <div className="grid grid-cols-3 gap-3">
                {reels.map((r, i) => (
                  <div key={i} className={`aspect-square flex items-center justify-center bg-bg ${spinning ? "blur-[1px]" : ""}`}>
                    <SlotIcon s={r} size={56} />
                  </div>
                ))}
              </div>
              <p className="mt-3 h-5 text-xs text-bg">{notice ?? " "}</p>
            </div>

            {player.deposited === 0 ? (
              <button onClick={doDeposit} className="btn-tool-solid w-full justify-center py-4">
                Deposit {fmtIDR(DEPOSIT)} + bonus {DEFAULT_CONFIG.bonusPct}%
              </button>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-muted">bet:</span>
                  {[2_000, 5_000, 10_000, 25_000].map((b) => (
                    <button key={b} onClick={() => setBet(b)} className={`px-2.5 py-1 border ${bet === b ? "bg-ink text-bg border-ink" : "border-line hover:border-ink"}`}>
                      {fmtIDRShort(b)}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button onClick={() => doSpin(1)} disabled={!canSpin} className="btn-tool-solid justify-center col-span-2 py-4 disabled:opacity-40">
                    Spin
                  </button>
                  <button onClick={() => doSpin(10)} disabled={!canSpin} className="btn-tool justify-center py-4 disabled:opacity-40">
                    Auto x10
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={doDeposit} className="btn-tool justify-center py-2.5">
                    Deposit lagi {fmtIDRShort(DEPOSIT)}
                  </button>
                  <button onClick={tryWithdraw} className="btn-tool justify-center py-2.5">
                    Withdraw
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Saldo" value={fmtIDR(player.balance)} />
              <Stat label="Total deposit" value={fmtIDR(player.deposited)} />
              <Stat label="Spin" value={String(spinsPlayed)} />
              <Stat
                label="Untung / rugi"
                value={fmtIDR(player.balance - player.deposited)}
                tone={player.balance - player.deposited >= 0 ? "text-term" : "text-maroon"}
              />
            </div>

            <div className="border border-line bg-surface p-3 text-xs overflow-hidden">
              <p className="text-muted mb-1">Pemenang terbaru</p>
              <p key={ticker} className="flex items-center gap-1.5">
                <PartyPopper size={13} className="text-amber-700" /> {FAKE_NAMES[ticker % FAKE_NAMES.length]} menang {fmtIDR(((ticker * 7919) % 40 + 2) * 300_000)}
              </p>
            </div>

            {(spinsPlayed >= 25 || (player.deposited > 0 && player.balance < 2_000)) && (
              <button onClick={() => setTab("reveal")} className="w-full border-2 border-maroon text-maroon p-4 text-left hover:bg-maroon hover:text-bg transition-colors">
                <p className="font-bold">Sudah {spinsPlayed} spin. Mau lihat apa yang sebenarnya terjadi?</p>
                <p className="text-xs mt-1 opacity-80">Buka panel bandar →</p>
              </button>
            )}
            {spinsPlayed > 0 && spinsPlayed < 25 && (
              <p className="text-xs text-muted">Main minimal 25 spin, atau buka tab &quot;Panel bandar&quot; kapan saja.</p>
            )}
          </div>
        </div>
      )}

      {/* ── ACT 2: REVEAL ─────────────────────────────────────────── */}
      {tab === "reveal" && (
        <div className="space-y-6">
          {!log.length ? (
            <p className="border border-line p-6 text-center text-muted">Main dulu di tab 1, minimal beberapa spin.</p>
          ) : (
            <>
              <div className="border-2 border-ink p-5">
                <p className="font-mono text-xs text-maroon mb-2">Ini bukan nasib. ini konfigurasi.</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <Stat label="RTP yang diiklankan" value={`${DEFAULT_CONFIG.advertisedRtp}%`} />
                  <Stat label="RTP yang kamu alami" value={`${summary.rtp.toFixed(1)}%`} tone={summary.rtp < 100 ? "text-maroon" : "text-term"} />
                  <Stat label="Uang masuk ke bandar" value={fmtIDR(player.deposited - player.balance)} tone="text-maroon" />
                  <Stat label="Spin diatur sistem" value={`${summary.bait + summary.locked + summary.near} / ${log.length}`} />
                </div>
                <ul className="mt-4 space-y-1.5 text-sm">
                  <li>
                    • <b>{summary.bait} spin pertama</b> diberi peluang menang {DEFAULT_CONFIG.baitWinChance}% (normalnya {baseWinChance(DEFAULT_CONFIG).toFixed(0)}%), dan kamu menang {summary.baitWins}x. Itu
                    umpan supaya kamu merasa &quot;lagi hoki&quot;.
                  </li>
                  <li>
                    • <b>{summary.near} kekalahan</b> sengaja ditampilkan sebagai &quot;hampir jackpot&quot; (dua berlian). Hasilnya sudah kalah sebelum reel berhenti.
                  </li>
                  {summary.locked > 0 && (
                    <li>
                      • <b>{summary.locked} spin dikunci kalah</b> karena saldomu di atas {DEFAULT_CONFIG.lockAbovePct}% total deposit.
                    </li>
                  )}
                  <li>
                    • Bonus {DEFAULT_CONFIG.bonusPct}% mewajibkan turnover {DEFAULT_CONFIG.turnoverX}x. Kamu baru bertaruh {fmtIDR(player.wagered)} dari{" "}
                    {fmtIDR((player.deposited + player.bonusGiven) * DEFAULT_CONFIG.turnoverX)} yang disyaratkan. Selama itu, saldo tidak bisa ditarik.
                  </li>
                  <li>• Daftar &quot;pemenang terbaru&quot; dan badge &quot;RTP LIVE&quot; / &quot;jam gacor&quot; dibuat oleh halaman ini sendiri. Tidak ada data apa pun di baliknya.</li>
                </ul>
              </div>

              <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-6">
                <div className="border border-ink">
                  <p className="px-4 py-2.5 border-b border-ink text-xs bg-ink text-bg">Admin panel (aktif selama kamu main)</p>
                  <table className="w-full text-xs">
                    <tbody>
                      {(
                        [
                          ["RTP asli", `${DEFAULT_CONFIG.realRtp}%`],
                          ["Spin umpan akun baru", `${DEFAULT_CONFIG.baitSpins} spin @ ${DEFAULT_CONFIG.baitWinChance}%`],
                          ["Near-miss pada kekalahan", `${DEFAULT_CONFIG.nearMissRate}%`],
                          ["Kunci menang jika saldo >", `${DEFAULT_CONFIG.lockAbovePct}% deposit`],
                          ["Turnover bonus", `${DEFAULT_CONFIG.turnoverX}x`],
                          ["Minimal withdraw", fmtIDR(DEFAULT_CONFIG.minWithdraw)],
                        ] as const
                      ).map(([k, v]) => (
                        <tr key={k} className="border-b border-line last:border-0">
                          <td className="px-4 py-2 text-muted">{k}</td>
                          <td className="px-4 py-2 text-right font-bold">{v}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {replay && (
                    <div className="border-t border-ink p-4 text-xs space-y-1">
                      <p className="font-mono text-muted">Replay sesi yang sama dengan setting Lab</p>
                      <p>
                        Saldo akhir: <b>{fmtIDR(replay.balance)}</b> (kamu: {fmtIDR(player.balance)})
                      </p>
                      <button onClick={() => setTab("lab")} className="underline underline-offset-4 hover:text-maroon">
                        Ubah setting di Lab →
                      </button>
                    </div>
                  )}
                </div>

                <div className="border border-line">
                  <p className="px-4 py-2.5 border-b border-line text-xs">Log keputusan sistem ({log.length} spin)</p>
                  <div className="max-h-96 overflow-auto">
                    <table className="w-full text-xs">
                      <tbody>
                        {[...log].reverse().map((e) => (
                          <tr key={e.n} className="border-b border-line/60">
                            <td className="px-3 py-1.5 text-muted">#{e.n}</td>
                            <td className="px-2 py-1.5">
                              <span className="flex gap-0.5">{e.result.reels.map((r, i) => <SlotIcon key={i} s={r} size={14} />)}</span>
                            </td>
                            <td className={`px-2 py-1.5 text-right tabular-nums ${e.result.mult ? "text-term" : "text-maroon"}`}>
                              {e.result.mult ? `+${fmtIDRShort(e.result.payout - e.bet)}` : `-${fmtIDRShort(e.bet)}`}
                            </td>
                            <td className="px-3 py-1.5">
                              <span className={`px-1.5 py-0.5 border text-[10px] ${REASON_STYLE[e.result.reason]}`} title={`peluang menang dipakai: ${e.result.winChance.toFixed(0)}%`}>
                                {REASON_TEXT[e.result.reason]}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button onClick={resetSession} className="btn-tool">Main lagi (akun baru)</button>
                <ShareResultButton
                  filename="judol-panel-bandar"
                  text="Aku coba simulasi judol, ternyata begini cara bandar mengatur setiap spin."
                  card={{
                    kicker: "Di Balik Layar Judol",
                    headline: `RTP ${summary.rtp.toFixed(1)}%`,
                    sub: `Diiklankan ${DEFAULT_CONFIG.advertisedRtp}%. ${summary.bait + summary.locked + summary.near} dari ${log.length} spin diatur sistem.`,
                    rows: [
                      ["Total deposit", fmtIDR(player.deposited)],
                      ["Masuk ke bandar", fmtIDR(player.deposited - player.balance)],
                      ["Spin umpan", String(summary.bait)],
                      ["Hampir jackpot palsu", String(summary.near)],
                    ],
                    path: "/tools/judol-exposed",
                    tone: "maroon",
                  }}
                />
                <button onClick={() => setTab("lab")} className="btn-tool-solid">Jadi bandar di Lab →</button>
              </div>
            </>
          )}
        </div>
      )}

      {tab === "lab" && <Lab cfg={cfg} setCfg={setCfg} beh={beh} setBeh={setBeh} />}
      {tab === "myth" && <Myths cfg={cfg} />}

      <div className="mt-10 border-t border-ink pt-6 grid md:grid-cols-2 gap-6 text-sm">
        <div>
          <p className="font-mono text-xs text-maroon mb-2">Dua hal yang berbeda</p>
          <p className="text-muted">
            <b className="text-ink">Matematika:</b> selama RTP di bawah 100%, pemain pasti rugi dalam jangka panjang, bahkan kalau mesinnya jujur. Coba di Lab: matikan semua kecurangan dan pakai RTP 96%.
          </p>
          <p className="text-muted mt-2">
            <b className="text-ink">Manipulasi:</b> di situs ilegal, semua setting di atas ada di server bandar. Tidak ada yang mengaudit, dan &quot;RTP live&quot; di layar hanyalah angka yang ditampilkan.
          </p>
        </div>
        <div>
          <p className="font-mono text-xs text-maroon mb-2">Kalau sudah terlanjur</p>
          <p className="text-muted">
            Berhenti mengejar kekalahan (lihat tab Mitos). Ceritakan ke orang yang kamu percaya, minta tolong pegang keuangan sementara, dan cari bantuan profesional seperti psikolog,
            psikiater, atau layanan kesehatan jiwa di puskesmas. Kecanduan judi adalah masalah kesehatan, bukan sekadar kurang iman atau kurang niat.
          </p>
        </div>
      </div>
    </ToolLayout>
  );
}

/* ── ACT 3: LAB ───────────────────────────────────────────────────────── */

const PRESETS: { name: string; cfg: Partial<OperatorConfig> }[] = [
  { name: "Situs judol (default)", cfg: DEFAULT_CONFIG },
  { name: "Kasino legal (RTP 96%, tanpa curang)", cfg: { realRtp: 96, baitSpins: 0, nearMissRate: 0, lockAbovePct: 0, bonusPct: 0, turnoverX: 0, minWithdraw: 0 } },
  { name: "Adil 100% (tidak ada di dunia nyata)", cfg: { realRtp: 100, baitSpins: 0, nearMissRate: 0, lockAbovePct: 0, bonusPct: 0, turnoverX: 0, minWithdraw: 0 } },
];

function Lab({
  cfg,
  setCfg,
  beh,
  setBeh,
}: {
  cfg: OperatorConfig;
  setCfg: (f: (c: OperatorConfig) => OperatorConfig) => void;
  beh: Behaviour;
  setBeh: (f: (b: Behaviour) => Behaviour) => void;
}) {
  const N = 1000;
  const [results, setResults] = useState<SimPlayer[] | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const cancel = useRef(0);

  const c = (k: keyof OperatorConfig) => (v: number) => setCfg((x) => ({ ...x, [k]: v }));
  const b = (k: keyof Behaviour) => (v: number | boolean) => setBeh((x) => ({ ...x, [k]: v }));

  const run = async () => {
    const id = ++cancel.current;
    const out: SimPlayer[] = [];
    setProgress(0);
    for (let i = 0; i < N; i += 25) {
      for (let j = i; j < Math.min(N, i + 25); j++) out.push(simulatePlayer(cfg, beh, j + 1));
      setProgress(Math.round((out.length / N) * 100));
      await new Promise((r) => setTimeout(r, 0)); // keep the UI responsive
      if (id !== cancel.current) return;
    }
    setResults(out);
    setProgress(null);
  };

  const stats = useMemo(() => {
    if (!results) return null;
    const cashed = results.filter((r) => r.cashedOut).length;
    const nets = results.map((r) => r.net);
    const totalDep = results.reduce((a, r) => a + r.deposited, 0);
    const house = -nets.reduce((a, x) => a + x, 0);
    const losers = nets.filter((x) => x < 0).length;
    const avgLoss = -nets.reduce((a, x) => a + x, 0) / results.length;
    const sorted = [...nets].sort((x, y) => x - y);
    return { cashed, losers, avgLoss, house, totalDep, median: sorted[Math.floor(sorted.length / 2)] };
  }, [results]);

  // Spaghetti chart of 20 players
  const chart = useMemo(() => {
    if (!results) return null;
    const sample = results.slice(0, 20);
    const all = sample.flatMap((r) => r.path);
    const min = Math.min(0, ...all);
    const max = Math.max(0, ...all);
    const W = 600, H = 200;
    const y = (v: number) => H - ((v - min) / (max - min || 1)) * H;
    const x = (i: number, len: number) => (i / Math.max(1, len - 1)) * W;
    return { sample, y, x, W, H, zero: y(0), min, max };
  }, [results]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button key={p.name} onClick={() => setCfg((x) => ({ ...x, ...p.cfg }))} className="px-3 py-1.5 border border-line text-xs hover:border-ink">
            {p.name}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="border border-ink p-5 space-y-4">
          <p className="font-mono text-xs text-maroon">Setting bandar</p>
          <Slider label="RTP asli" value={cfg.realRtp} min={50} max={100} suffix="%" onChange={c("realRtp")} hint={`Peluang menang dasar: ${baseWinChance(cfg).toFixed(1)}% per spin`} />
          <Slider label="Spin umpan akun baru" value={cfg.baitSpins} min={0} max={30} onChange={c("baitSpins")} />
          <Slider label="Peluang menang saat umpan" value={cfg.baitWinChance} min={0} max={90} suffix="%" onChange={c("baitWinChance")} />
          <Slider label="Near-miss pada kekalahan" value={cfg.nearMissRate} min={0} max={80} suffix="%" onChange={c("nearMissRate")} hint="Tidak mengubah uang, hanya tampilan. Efeknya ke psikologi pemain." />
          <Slider label="Kunci menang jika saldo di atas" value={cfg.lockAbovePct} min={0} max={300} step={10} onChange={c("lockAbovePct")} format={(v) => (v ? `${v}% deposit` : "mati")} />
          <Slider label="Bonus deposit pertama" value={cfg.bonusPct} min={0} max={200} step={10} suffix="%" onChange={c("bonusPct")} />
          <Slider label="Syarat turnover bonus" value={cfg.turnoverX} min={0} max={50} suffix="x" onChange={c("turnoverX")} />
          <Slider label="Minimal withdraw" value={cfg.minWithdraw} min={0} max={2_000_000} step={50_000} onChange={c("minWithdraw")} format={fmtIDRShort} />
        </div>

        <div className="border border-line p-5 space-y-4">
          <p className="font-mono text-xs text-muted">Perilaku pemain</p>
          <Slider label="Deposit tiap isi ulang" value={beh.depositPerSession} min={20_000} max={1_000_000} step={10_000} onChange={b("depositPerSession")} format={fmtIDRShort} />
          <Slider label="Bet per spin" value={beh.bet} min={1_000} max={50_000} step={1_000} onChange={b("bet")} format={fmtIDRShort} />
          <Slider label="Spin per hari" value={beh.spinsPerDay} min={10} max={500} step={10} onChange={b("spinsPerDay")} />
          <Slider label="Lama main" value={beh.days} min={1} max={90} suffix=" hari" onChange={b("days")} />
          <Slider label="Berhenti & withdraw saat untung" value={beh.stopAtProfitPct} min={10} max={300} step={10} suffix="%" onChange={b("stopAtProfitPct")} />
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={beh.redepositWhenBroke} onChange={(e) => b("redepositWhenBroke")(e.target.checked)} className="accent-ink" />
            Deposit lagi setiap saldo habis (kejar kekalahan)
          </label>
          <button onClick={run} disabled={progress !== null} className="btn-tool-solid w-full justify-center disabled:opacity-50">
            {progress !== null ? `Mensimulasikan... ${progress}%` : `Simulasikan ${N.toLocaleString("id-ID")} pemain`}
          </button>
        </div>
      </div>

      {stats && chart && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <Stat label="Berhasil withdraw" value={`${((stats.cashed / N) * 100).toFixed(1)}%`} tone={stats.cashed / N < 0.2 ? "text-maroon" : ""} />
            <Stat label="Pemain rugi" value={`${((stats.losers / N) * 100).toFixed(1)}%`} />
            <Stat label="Rata-rata rugi / orang" value={fmtIDR(stats.avgLoss)} tone="text-maroon" />
            <Stat label="Profit bandar" value={fmtIDRShort(stats.house)} />
          </div>

          <div className="border border-line bg-surface p-4">
            <div className="flex justify-between text-[11px] text-muted mb-2">
              <span>Untung/rugi 20 pemain per hari</span>
              <span>
                {fmtIDRShort(chart.max)} / {fmtIDRShort(chart.min)}
              </span>
            </div>
            <svg viewBox={`0 0 ${chart.W} ${chart.H}`} className="w-full h-48" preserveAspectRatio="none" role="img" aria-label="Grafik untung rugi 20 pemain">
              <line x1="0" x2={chart.W} y1={chart.zero} y2={chart.zero} className="stroke-ink" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
              {chart.sample.map((r, i) => (
                <polyline
                  key={i}
                  fill="none"
                  className={r.net >= 0 ? "stroke-term" : "stroke-maroon"}
                  strokeOpacity={0.6}
                  strokeWidth={1.5}
                  vectorEffect="non-scaling-stroke"
                  points={r.path.map((v, d) => `${chart.x(d, r.path.length)},${chart.y(v)}`).join(" ")}
                />
              ))}
            </svg>
            <p className="text-[11px] text-muted mt-1">Garis putus-putus = impas. Merah = berakhir rugi, hijau = berakhir untung.</p>
          </div>

          <div className="border border-maroon p-4 text-sm">
            <p className="font-bold text-maroon">Rugi rata-rata {fmtIDR(stats.avgLoss)} dalam {beh.days} hari itu setara:</p>
            <ul className="mt-2 grid sm:grid-cols-3 gap-2 text-muted">
              <li className="flex items-center gap-2"><Utensils size={14} /> {Math.round(stats.avgLoss / 50_000)} hari uang makan (Rp50 rb/hari)</li>
              <li className="flex items-center gap-2"><Bike size={14} /> {(stats.avgLoss / 800_000).toFixed(1)}x cicilan motor (Rp800 rb)</li>
              <li className="flex items-center gap-2"><Smartphone size={14} /> {(stats.avgLoss / 100_000).toFixed(0)} bulan paket data (Rp100 rb)</li>
            </ul>
            <p className="text-[11px] text-muted mt-2">Median pemain: {fmtIDR(stats.median)}. Semua dihitung dari {N.toLocaleString("id-ID")} pemain simulasi dengan seed tetap, jadi bisa diulang.</p>
          </div>
          <ShareResultButton
            filename="judol-lab-1000-pemain"
            text="1.000 pemain judi online disimulasikan. Hasilnya:"
            card={{
              kicker: "Simulasi 1.000 pemain judol",
              headline: `${((stats.cashed / N) * 100).toFixed(1)}% bisa withdraw`,
              sub: `Main ${beh.days} hari, bet ${fmtIDRShort(beh.bet)}, RTP asli ${cfg.realRtp}%.`,
              rows: [
                ["Pemain rugi", `${((stats.losers / N) * 100).toFixed(1)}%`],
                ["Rata-rata rugi", fmtIDR(stats.avgLoss)],
                ["Profit bandar", fmtIDRShort(stats.house)],
              ],
              path: "/tools/judol-exposed",
              tone: "maroon",
            }}
          />
        </div>
      )}
    </div>
  );
}

/* ── MYTHS ────────────────────────────────────────────────────────────── */

function Myths({ cfg }: { cfg: OperatorConfig }) {
  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <FallacyCard cfg={cfg} />
      <PatternCard cfg={cfg} />
      <MartingaleCard />
      <ChaseCard cfg={cfg} />
    </div>
  );
}

function Card({ title, claim, children }: { title: string; claim: string; children: React.ReactNode }) {
  return (
    <div className="border border-ink p-5 space-y-3">
      <p className="font-mono text-xs text-maroon">{title}</p>
      <p className="font-bold">&quot;{claim}&quot;</p>
      {children}
    </div>
  );
}

/** Win rate right after k losses in a row - stays flat, every spin is independent. */
function FallacyCard({ cfg }: { cfg: OperatorConfig }) {
  const rows = useMemo(() => {
    const clean = { ...cfg, baitSpins: 0, lockAbovePct: 0 };
    const rand = seeded(42);
    let st = deposit(clean, newPlayer(), 1e12);
    const after: { n: number; w: number }[] = Array.from({ length: 11 }, () => ({ n: 0, w: 0 }));
    let streak = 0;
    for (let i = 0; i < 200_000; i++) {
      const { result, state } = spin(clean, st, 1, rand);
      st = state;
      const won = result.mult > 0;
      const k = Math.min(streak, 10);
      after[k].n++;
      if (won) after[k].w++;
      streak = won ? 0 : streak + 1;
    }
    return after;
  }, [cfg]);
  return (
    <Card title="Mitos 1 · gambler's fallacy" claim="Sudah kalah 10 kali, berikutnya pasti menang.">
      <div className="space-y-1">
        {rows.map((r, k) =>
          r.n > 50 ? (
            <div key={k} className="flex items-center gap-2 text-[11px]">
              <span className="w-24 text-muted">setelah {k}{k === 10 ? "+" : ""} kalah</span>
              <div className="flex-1 h-2 bg-ink/10">
                <div className="h-full bg-ink" style={{ width: `${(r.w / r.n) * 100 * 2}%` }} />
              </div>
              <span className="w-12 text-right tabular-nums">{((r.w / r.n) * 100).toFixed(1)}%</span>
            </div>
          ) : null
        )}
      </div>
      <p className="text-xs text-muted">200.000 spin dengan RTP {cfg.realRtp}%. Peluang menang tetap sama berapa pun kekalahan sebelumnya. Mesin tidak punya &quot;giliran&quot;.</p>
    </Card>
  );
}

/** Different "patterns" on the same machine give the same return. */
function PatternCard({ cfg }: { cfg: OperatorConfig }) {
  const rows = useMemo(() => {
    const clean = { ...cfg, baitSpins: 0, lockAbovePct: 0 };
    const patterns: { name: string; betFor: (lossStreak: number, i: number) => number }[] = [
      { name: "Spin biasa, bet tetap", betFor: () => 1 },
      { name: "10x manual lalu turbo", betFor: () => 1 },
      { name: "Main di 'jam gacor'", betFor: () => 1 },
      { name: "Naikkan bet setelah 5x kalah", betFor: (ls) => (ls >= 5 ? 3 : 1) },
    ];
    return patterns.map((p, pi) => {
      const rand = seeded(1000 + pi);
      let st = deposit(clean, newPlayer(), 1e12);
      let wag = 0, paid = 0, ls = 0;
      for (let i = 0; i < 300_000; i++) {
        const bet = p.betFor(ls, i);
        const { result, state } = spin(clean, st, bet, rand);
        st = state;
        wag += bet;
        paid += result.payout;
        ls = result.mult > 0 ? 0 : ls + 1;
      }
      return { name: p.name, rtp: (paid / wag) * 100 };
    });
  }, [cfg]);
  return (
    <Card title="Mitos 2 · pola gacor" claim="Ada pola dan jam tertentu yang bikin mesin gampang pecah.">
      <table className="w-full text-xs">
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className="border-b border-line last:border-0">
              <td className="py-1.5 text-muted">{r.name}</td>
              <td className="py-1.5 text-right font-bold tabular-nums">RTP {r.rtp.toFixed(1)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-muted">300.000 spin per pola. Hasil diputuskan server sebelum animasi; cara kamu menekan tombol atau jam berapa kamu main tidak pernah masuk ke rumusnya.</p>
    </Card>
  );
}

/** Double after every loss until bankroll can't cover the next bet. */
function MartingaleCard() {
  const [bankroll, setBankroll] = useState(1_000_000);
  const [base, setBase] = useState(10_000);
  const res = useMemo(() => {
    const q = 18 / 37; // even-money bet on European roulette
    const target = bankroll * 1.2;
    let bust = 0, reached = 0, avg = 0;
    for (let s = 0; s < 2000; s++) {
      const rand = seeded(500 + s);
      let money = bankroll, bet = base;
      for (let r = 0; r < 2000 && money < target; r++) {
        if (bet > money) break;
        if (rand() < q) {
          money += bet;
          bet = base;
        } else {
          money -= bet;
          bet *= 2;
        }
      }
      if (money >= target) reached++;
      else bust++;
      avg += money - bankroll;
    }
    let maxLosses = 0, need = base;
    while (need <= bankroll) {
      maxLosses++;
      need += base * 2 ** maxLosses;
    }
    return { bust, reached, avg: avg / 2000, maxLosses };
  }, [bankroll, base]);
  return (
    <Card title="Mitos 3 · strategi gandakan taruhan" claim="Kalau kalah, gandakan saja. Sekali menang pasti balik modal.">
      <Slider label="Modal" value={bankroll} min={100_000} max={10_000_000} step={100_000} onChange={setBankroll} format={fmtIDRShort} />
      <Slider label="Bet awal" value={base} min={1_000} max={100_000} step={1_000} onChange={setBase} format={fmtIDRShort} />
      <p className="text-sm">
        Modalmu cuma kuat <b>{res.maxLosses} kekalahan beruntun</b>. Target untung 20%:{" "}
        <b className="text-term">{((res.reached / 2000) * 100).toFixed(0)}% berhasil</b>, <b className="text-maroon">{((res.bust / 2000) * 100).toFixed(0)}% bangkrut</b>.
      </p>
      <p className="text-xs text-muted">
        2.000 sesi taruhan merah/hitam (peluang 18/37). Rata-rata hasil: {fmtIDR(res.avg)}. Martingale sering menang kecil, tapi sekali kalah beruntun menghapus semuanya.
      </p>
    </Card>
  );
}

/** Gambler's ruin: chance of getting back to break-even before losing the rest. */
function ChaseCard({ cfg }: { cfg: OperatorConfig }) {
  const [lost, setLost] = useState(2_000_000);
  const [budget, setBudget] = useState(1_000_000);
  const [bet, setBet] = useState(50_000);
  const q = Math.min(0.5, cfg.realRtp / 200); // even-money game with the same house edge
  const up = Math.ceil(lost / bet);
  const down = Math.floor(budget / bet);
  const p = down > 0 ? ruinReachProbability(q, up, down) : 0;
  return (
    <Card title="Mitos 4 · kejar kekalahan" claim="Main sekali lagi, pasti bisa balik modal.">
      <Slider label="Sudah kalah" value={lost} min={100_000} max={20_000_000} step={100_000} onChange={setLost} format={fmtIDRShort} />
      <Slider label="Uang yang masih dipertaruhkan" value={budget} min={100_000} max={20_000_000} step={100_000} onChange={setBudget} format={fmtIDRShort} />
      <Slider label="Bet" value={bet} min={10_000} max={1_000_000} step={10_000} onChange={setBet} format={fmtIDRShort} />
      <p className="text-sm">
        Peluang balik modal sebelum sisa uangmu habis: <b className="text-term">{(p * 100).toFixed(2)}%</b>. Peluang kehilangan {fmtIDRShort(budget)} lagi:{" "}
        <b className="text-maroon">{((1 - p) * 100).toFixed(2)}%</b>.
      </p>
      <p className="text-xs text-muted">Rumus gambler&apos;s ruin, taruhan 2x lipat dengan house edge setara RTP {cfg.realRtp}%. Semakin besar kekalahan yang dikejar, semakin kecil peluangnya.</p>
    </Card>
  );
}
