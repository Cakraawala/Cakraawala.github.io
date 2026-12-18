import { shuffle } from "@/lib/random";

/** Nama pemain dari textarea (koma atau baris baru), unik, dipotong ke `max`. */
export function parsePlayers(text: string, max = 15): string[] {
  return Array.from(new Set(text.split(/[,\n]/).map((p) => p.trim()).filter(Boolean))).slice(0, max);
}

/** Tambah poin ke beberapa pemain sekaligus. */
export function addPoints(scores: Record<string, number>, gains: Record<string, number>): Record<string, number> {
  const out = { ...scores };
  for (const [k, v] of Object.entries(gains)) out[k] = (out[k] ?? 0) + v;
  return out;
}

/** Urutkan papan skor, tertinggi dulu; nama sebagai pemecah seri. */
export const ranked = (scores: Record<string, number>) => Object.entries(scores).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

// ── Percaya atau Khianat ───────────────────────────────────────────────
export type Choice = "percaya" | "khianat";
export const TRUST_PAYOFF = { both: 3, betrayer: 5, sucker: 0, none: 1 } as const;

export function trustScore(a: Choice, b: Choice): [number, number] {
  if (a === "percaya" && b === "percaya") return [TRUST_PAYOFF.both, TRUST_PAYOFF.both];
  if (a === "khianat" && b === "khianat") return [TRUST_PAYOFF.none, TRUST_PAYOFF.none];
  return a === "khianat" ? [TRUST_PAYOFF.betrayer, TRUST_PAYOFF.sucker] : [TRUST_PAYOFF.sucker, TRUST_PAYOFF.betrayer];
}

/** Pasangkan pemain acak. Kalau ganjil, satu orang istirahat (diutamakan yang paling jarang istirahat). */
export function pairUp(players: readonly string[], rested: Record<string, number> = {}, rand = Math.random): { pairs: [string, string][]; rest: string | null } {
  let list = shuffle(players, rand);
  let rest: string | null = null;
  if (list.length % 2) {
    const min = Math.min(...list.map((p) => rested[p] ?? 0));
    rest = list.find((p) => (rested[p] ?? 0) === min)!;
    list = list.filter((p) => p !== rest);
  }
  const pairs: [string, string][] = [];
  for (let i = 0; i < list.length; i += 2) pairs.push([list[i], list[i + 1]]);
  return { pairs, rest };
}

// ── Dua Jujur Satu Bohong ──────────────────────────────────────────────
/** Penebak benar dapat 1. Pencerita dapat 1 untuk tiap orang yang tertipu. */
export function liarRound(teller: string, lie: number, guesses: Record<string, number>): Record<string, number> {
  const gains: Record<string, number> = { [teller]: 0 };
  for (const [who, g] of Object.entries(guesses)) {
    if (who === teller) continue;
    if (g === lie) gains[who] = (gains[who] ?? 0) + 1;
    else gains[teller] += 1;
  }
  return gains;
}

// ── Lanjutkan Kalimat ──────────────────────────────────────────────────
export interface Answer {
  author: string;
  text: string;
}
/** Suara ke jawaban sendiri diabaikan. Poin = jumlah suara yang diterima. */
export function sentenceVotes(answers: readonly Answer[], votes: Record<string, number>): { votes: number[]; gains: Record<string, number> } {
  const count = answers.map(() => 0);
  for (const [voter, idx] of Object.entries(votes)) {
    const a = answers[idx];
    if (!a || a.author === voter) continue;
    count[idx]++;
  }
  const gains: Record<string, number> = {};
  answers.forEach((a, i) => (gains[a.author] = (gains[a.author] ?? 0) + count[i]));
  return { votes: count, gains };
}

// ── Adu Debat ──────────────────────────────────────────────────────────
/** Dua pemain berbeda, sisi pro/kontra diacak. Yang paling jarang tampil diutamakan. */
export function pickDebaters(players: readonly string[], played: Record<string, number> = {}, rand = Math.random): { pro: string; kontra: string } {
  const order = shuffle(players, rand).sort((a, b) => (played[a] ?? 0) - (played[b] ?? 0));
  const [a, b] = [order[0], order[1]];
  return rand() < 0.5 ? { pro: a, kontra: b } : { pro: b, kontra: a };
}

// ── Cerita Sambung ─────────────────────────────────────────────────────
export type WordLimit = 1 | 3 | 12;
/** Rapikan masukan satu giliran: buang spasi ganda, potong ke batas kata. */
export function clipWords(input: string, limit: WordLimit): string {
  return input.trim().split(/\s+/).filter(Boolean).slice(0, limit).join(" ");
}
/** Gabungkan potongan jadi cerita, dengan huruf besar setelah titik. */
export function joinStory(parts: readonly string[]): string {
  const s = parts.join(" ").replace(/\s+([.,!?])/g, "$1");
  return s.replace(/(^|[.!?]\s+)([a-z])/g, (_, p, c) => p + c.toUpperCase());
}

// ── Ranking Buta ───────────────────────────────────────────────────────
/** Taruh item di slot kosong. Slot yang sudah terisi tidak bisa ditimpa. */
export function placeBlind(slots: readonly (string | null)[], slot: number, item: string): (string | null)[] {
  if (slots[slot] !== null) return [...slots];
  const out = [...slots];
  out[slot] = item;
  return out;
}

/** Petunjuk Tebak Emoji: jumlah kata dan huruf pertama tiap kata, alternatif "(atau ...)" diabaikan. */
export function answerHint(answer: string): string {
  const main = answer.split(" (")[0].trim();
  const words = main.split(/\s+/).filter(Boolean);
  return `${words.length} kata: ${words.map((w) => w[0].toUpperCase() + "_".repeat(Math.max(0, w.replace(/[^\p{L}\p{N}]/gu, "").length - 1))).join(" ")}`;
}
