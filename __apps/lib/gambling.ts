/**
 * Slot "operator" engine for the anti-gambling education tool.
 *
 * Two layers, kept separate on purpose:
 *  1. MATH  - realRtp < 100% means the player loses over time even if nothing is rigged.
 *  2. RIGGING - knobs an illegal operator controls on its own server (bait wins for new
 *     accounts, near-miss display, locking wins above a balance, bonus turnover, min withdraw).
 * Every spin returns the reason behind the outcome so the UI can show the "admin log".
 */
import { seeded } from "./random";

export interface OperatorConfig {
  advertisedRtp: number; // shown to the player (%), display only
  realRtp: number; // actual return of the base game (%)
  baitSpins: number; // first N spins of a new account get a high win chance
  baitWinChance: number; // win chance during bait (%)
  nearMissRate: number; // share of losses displayed as "almost jackpot" (%)
  lockAbovePct: number; // force losses while balance > this % of total deposits (0 = off)
  bonusPct: number; // first-deposit bonus (%)
  turnoverX: number; // must wager (deposit + bonus) x this before withdrawing
  minWithdraw: number; // Rp
}

export const DEFAULT_CONFIG: OperatorConfig = {
  advertisedRtp: 97.8,
  realRtp: 85,
  baitSpins: 8,
  baitWinChance: 60,
  nearMissRate: 25,
  lockAbovePct: 120,
  bonusPct: 100,
  turnoverX: 20,
  minWithdraw: 500_000,
};

/** Payout tiers when a spin wins. Mean multiplier = 2.91x. */
export type SlotSymbol = "cherry" | "citrus" | "bell" | "gem" | "grape" | "star" | "clover" | "seven";

export const TIERS: readonly { symbol: SlotSymbol; mult: number; weight: number }[] = [
  { symbol: "cherry", mult: 1.5, weight: 70 },
  { symbol: "citrus", mult: 3, weight: 22 },
  { symbol: "bell", mult: 10, weight: 7 },
  { symbol: "gem", mult: 50, weight: 1 },
];
const TOTAL_W = TIERS.reduce((a, t) => a + t.weight, 0);
export const MEAN_MULT = TIERS.reduce((a, t) => a + t.mult * t.weight, 0) / TOTAL_W;
const FILLER: SlotSymbol[] = ["cherry", "citrus", "grape", "star", "clover", "bell", "seven"];

export type Reason = "bait" | "locked" | "win" | "near-miss" | "loss";

export const REASON_TEXT: Record<Reason, string> = {
  bait: "Umpan akun baru: peluang menang sengaja dinaikkan",
  locked: "Saldo di atas batas: kemenangan dikunci",
  win: "Menang normal sesuai RTP asli",
  "near-miss": "Kalah, tapi ditampilkan 'hampir jackpot'",
  loss: "Kalah normal",
};

export interface SpinResult {
  reels: SlotSymbol[];
  mult: number; // 0 = loss
  payout: number;
  reason: Reason;
  winChance: number; // the chance the system actually used (%)
}

export interface PlayerState {
  spins: number;
  balance: number; // cash + bonus
  deposited: number;
  wagered: number;
  bonusGiven: number;
}

export const newPlayer = (): PlayerState => ({ spins: 0, balance: 0, deposited: 0, wagered: 0, bonusGiven: 0 });

/** Base-game win chance that gives exactly realRtp. */
export const baseWinChance = (cfg: OperatorConfig) => Math.min(100, cfg.realRtp / MEAN_MULT);

function pickTier(rand: () => number) {
  let r = rand() * TOTAL_W;
  for (const t of TIERS) {
    if ((r -= t.weight) < 0) return t;
  }
  return TIERS[0];
}

function lossReels(rand: () => number, nearMiss: boolean): SlotSymbol[] {
  if (nearMiss) {
    const odd = FILLER[Math.floor(rand() * FILLER.length)];
    return rand() < 0.5 ? ["gem", "gem", odd] : [odd, "gem", "gem"];
  }
  // three symbols that never form a line
  const a = FILLER[Math.floor(rand() * FILLER.length)];
  let b = FILLER[Math.floor(rand() * FILLER.length)];
  let c = FILLER[Math.floor(rand() * FILLER.length)];
  if (b === a) b = FILLER[(FILLER.indexOf(a) + 1) % FILLER.length];
  if (c === b || c === a) c = FILLER[(FILLER.indexOf(b) + 2) % FILLER.length];
  return [a, b, c];
}

/** Deposit money; the very first deposit receives the bonus. */
export function deposit(cfg: OperatorConfig, st: PlayerState, amount: number): PlayerState {
  const bonus = st.deposited === 0 ? (amount * cfg.bonusPct) / 100 : 0;
  return { ...st, balance: st.balance + amount + bonus, deposited: st.deposited + amount, bonusGiven: st.bonusGiven + bonus };
}

/** Decide one spin. Mutates nothing; returns the result and the next state. */
export function spin(cfg: OperatorConfig, st: PlayerState, bet: number, rand: () => number): { result: SpinResult; state: PlayerState } {
  const n = st.spins + 1;
  let reason: Reason;
  let winChance: number;

  if (n <= cfg.baitSpins) {
    winChance = cfg.baitWinChance;
    reason = "bait";
  } else if (cfg.lockAbovePct > 0 && st.deposited > 0 && st.balance > (st.deposited * cfg.lockAbovePct) / 100) {
    winChance = 0;
    reason = "locked";
  } else {
    winChance = baseWinChance(cfg);
    reason = "win";
  }

  const won = rand() * 100 < winChance;
  let reels: SlotSymbol[];
  let mult = 0;
  if (won) {
    // bait wins stay small but frequent; they only need to feel good
    const tier = reason === "bait" ? TIERS[rand() < 0.75 ? 0 : 1] : pickTier(rand);
    mult = tier.mult;
    reels = [tier.symbol, tier.symbol, tier.symbol];
  } else {
    const near = rand() * 100 < cfg.nearMissRate;
    reels = lossReels(rand, near);
    if (reason === "win") reason = near ? "near-miss" : "loss";
  }

  const payout = bet * mult;
  return {
    result: { reels, mult, payout, reason, winChance },
    state: { ...st, spins: n, balance: st.balance - bet + payout, wagered: st.wagered + bet },
  };
}

/** Can this player withdraw right now? Returns null if allowed, otherwise the rejection reason. */
export function withdrawBlock(cfg: OperatorConfig, st: PlayerState): string | null {
  const required = (st.deposited + st.bonusGiven) * cfg.turnoverX;
  if (st.bonusGiven > 0 && st.wagered < required) {
    return `Turnover belum terpenuhi: baru ${Math.round(st.wagered).toLocaleString("id-ID")} dari ${Math.round(required).toLocaleString("id-ID")} (${cfg.turnoverX}x deposit + bonus).`;
  }
  if (st.balance < cfg.minWithdraw) {
    return `Minimal withdraw Rp${cfg.minWithdraw.toLocaleString("id-ID")}. Saldo kamu belum cukup.`;
  }
  return null;
}

/* ── Lab: simulate a whole population ─────────────────────────────────── */

export interface Behaviour {
  depositPerSession: number; // Rp
  bet: number;
  spinsPerDay: number;
  days: number;
  redepositWhenBroke: boolean; // top up again when balance < bet
  stopAtProfitPct: number; // try to withdraw once balance >= deposits * (1 + x%)
}

export const DEFAULT_BEHAVIOUR: Behaviour = {
  depositPerSession: 100_000,
  bet: 5_000,
  spinsPerDay: 150,
  days: 30,
  redepositWhenBroke: true,
  stopAtProfitPct: 50,
};

export interface SimPlayer {
  deposited: number;
  withdrawn: number;
  net: number; // withdrawn + leftover - deposited
  cashedOut: boolean;
  path: number[]; // net position at the end of each day
}

/** Simulate one player for `days` days. Deterministic for a given seed. */
export function simulatePlayer(cfg: OperatorConfig, b: Behaviour, seed: number): SimPlayer {
  const rand = seeded(seed);
  let st = deposit(cfg, newPlayer(), b.depositPerSession);
  let withdrawn = 0;
  let cashedOut = false;
  const path: number[] = [];

  for (let d = 0; d < b.days && !cashedOut; d++) {
    for (let s = 0; s < b.spinsPerDay; s++) {
      if (st.balance < b.bet) {
        if (!b.redepositWhenBroke) break;
        st = deposit(cfg, st, b.depositPerSession);
      }
      st = spin(cfg, st, b.bet, rand).state;
      const target = st.deposited * (1 + b.stopAtProfitPct / 100);
      if (st.balance >= target && withdrawBlock(cfg, st) === null) {
        withdrawn = st.balance;
        st = { ...st, balance: 0 };
        cashedOut = true;
        break;
      }
    }
    path.push(withdrawn + st.balance - st.deposited);
    if (!b.redepositWhenBroke && st.balance < b.bet) break;
  }
  while (path.length < b.days) path.push(path[path.length - 1] ?? 0);
  return { deposited: st.deposited, withdrawn, net: withdrawn + st.balance - st.deposited, cashedOut, path };
}

/**
 * Gambler's ruin for an even-money bet with win chance q (per bet unit):
 * probability of gaining `up` units before losing `down` units.
 */
export function ruinReachProbability(q: number, up: number, down: number) {
  if (q === 0.5) return down / (up + down);
  const r = (1 - q) / q;
  return (1 - Math.pow(r, down)) / (1 - Math.pow(r, down + up));
}
