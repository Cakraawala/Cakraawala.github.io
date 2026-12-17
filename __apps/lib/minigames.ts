/** Pure logic for the small solo and party games (Hitung Cepat, Susun Kata, Tebak Provinsi, Bom Waktu, Ikuti Pola, Siapa Paling). */
import { shuffle } from "@/lib/random";

type Rand = () => number;
const int = (min: number, max: number, rand: Rand) => min + Math.floor(rand() * (max - min + 1));
const pick = <T,>(xs: readonly T[], rand: Rand) => xs[Math.floor(rand() * xs.length)];

/* ---------- Hitung Cepat ---------- */

export type MathLevel = "mudah" | "sedang" | "sulit";
export interface MathProblem {
  text: string;
  answer: number;
}

/** One arithmetic question. Answers are always whole numbers, never negative. */
export function mathProblem(level: MathLevel, rand: Rand = Math.random): MathProblem {
  const ops = level === "mudah" ? ["+", "-"] : ["+", "-", "×", ":"];
  const op = pick(ops, rand);
  const max = level === "mudah" ? 20 : level === "sedang" ? 50 : 200;
  const tbl = level === "sulit" ? 25 : 12;
  if (op === "+") {
    const a = int(1, max, rand);
    const b = int(1, max, rand);
    return { text: `${a} + ${b}`, answer: a + b };
  }
  if (op === "-") {
    const a = int(2, max, rand);
    const b = int(1, a, rand);
    return { text: `${a} - ${b}`, answer: a - b };
  }
  const a = int(2, tbl, rand);
  const b = int(2, level === "sulit" ? 15 : 10, rand);
  if (op === "×") return { text: `${a} × ${b}`, answer: a * b };
  return { text: `${a * b} : ${b}`, answer: a };
}

/** Points for a correct answer: harder levels and longer streaks earn more. */
export const mathPoints = (level: MathLevel, streak: number) => ({ mudah: 1, sedang: 2, sulit: 3 })[level] + Math.min(Math.floor(streak / 5), 3);

/* ---------- Susun Kata ---------- */

const lettersKey = (w: string) => [...w.toUpperCase()].sort().join("");

/** Shuffle the letters of a word so the result never equals the word itself (unless every letter is the same). */
export function scramble(word: string, rand: Rand = Math.random): string[] {
  const letters = [...word.toUpperCase()];
  if (new Set(letters).size < 2) return letters;
  for (let i = 0; i < 20; i++) {
    const s = shuffle(letters, rand);
    if (s.join("") !== letters.join("")) return s;
  }
  return [...letters.slice(1), letters[0]];
}

/** A guess counts if it is the target, or another listed word that uses exactly the same letters. */
export function wordAccepted(guess: string, target: string, dictionary: ReadonlySet<string>): boolean {
  const g = guess.toUpperCase();
  if (g === target.toUpperCase()) return true;
  return lettersKey(g) === lettersKey(target) && dictionary.has(g);
}

/* ---------- Tebak Provinsi ---------- */

export interface Province {
  name: string;
  capital: string | null;
  island: string;
  food: string | null;
}
export type ProvinceMode = "ibukota" | "provinsi" | "makanan";
export interface ProvinceQuestion {
  prompt: string;
  answer: string;
  options: string[];
  province: string;
}

/** n multiple-choice questions with 4 options each. Distractors come from the same island group when possible. */
export function provinceQuiz(data: readonly Province[], mode: ProvinceMode, n: number, rand: Rand = Math.random): ProvinceQuestion[] {
  // capital questions skip provinces named after their capital (Jambi, Bengkulu, ...): the prompt would give the answer away
  const usable = data.filter((p) => (mode === "makanan" ? p.food : p.capital && !p.name.includes(p.capital)));
  const value = (p: Province) => (mode === "ibukota" ? p.capital! : p.name);
  return shuffle(usable, rand)
    .slice(0, n)
    .map((p) => {
      const near = shuffle(usable.filter((o) => o !== p && o.island === p.island), rand);
      const far = shuffle(usable.filter((o) => o !== p && o.island !== p.island), rand);
      const wrong = [...near.slice(0, 2), ...far].slice(0, 3).map(value);
      const prompt = mode === "ibukota" ? p.name : mode === "provinsi" ? p.capital! : p.food!;
      return { prompt, answer: value(p), options: shuffle([value(p), ...wrong], rand), province: p.name };
    });
}

/* ---------- Bom Waktu ---------- */

export const FUSES = {
  pendek: [10, 25],
  sedang: [20, 45],
  panjang: [35, 70],
} as const;
export type FuseLength = keyof typeof FUSES;

/** Hidden fuse length in milliseconds. */
export const fuseMs = (len: FuseLength, rand: Rand = Math.random) => {
  const [a, b] = FUSES[len];
  return Math.round((a + rand() * (b - a)) * 1000);
};

/** Tick interval: slow at the start, fast near the end, so nobody can count the exact second. */
export const tickGap = (left: number, total: number) => Math.round(180 + 620 * Math.max(0, Math.min(1, left / total)));

/** Letters that start enough common Indonesian words to be fair. */
export const START_LETTERS = "ABCDGHJKLMPRST".split("");

/* ---------- Ikuti Pola ---------- */

/** Next step of the pattern: a random pad, never the same pad three times in a row. */
export function extendPattern(seq: readonly number[], pads: number, rand: Rand = Math.random): number[] {
  let next = Math.floor(rand() * pads);
  const n = seq.length;
  if (n >= 2 && seq[n - 1] === next && seq[n - 2] === next) next = (next + 1 + Math.floor(rand() * (pads - 1))) % pads;
  return [...seq, next];
}

/** How long each pad lights up while the pattern plays; faster as it grows. */
export const flashMs = (length: number) => Math.max(220, 560 - length * 22);

/* ---------- Siapa Paling ---------- */

/** Vote totals per player, plus everyone who tied for the most votes. */
export function tally(players: readonly string[], votes: readonly string[]) {
  const counts = players.map((p) => ({ name: p, votes: votes.filter((v) => v === p).length }));
  const top = Math.max(0, ...counts.map((c) => c.votes));
  return { counts: [...counts].sort((a, b) => b.votes - a.votes), winners: top ? counts.filter((c) => c.votes === top).map((c) => c.name) : [] };
}

/* ---------- Tes Waktu Reaksi ---------- */

/** Assumed spread of simple visual reaction times on a screen (rough, for a friendly comparison only). */
export const REACTION_MEAN = 270;
export const REACTION_SD = 55;

/** Normal CDF (Abramowitz-Stegun approximation). */
function normCdf(z: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - p : p;
}

/** Rough share of people (0-99) slower than this average reaction time. */
export const fasterThan = (ms: number) => Math.max(1, Math.min(99, Math.round((1 - normCdf((ms - REACTION_MEAN) / REACTION_SD)) * 100)));

/** Random wait before the screen turns green, in ms. */
export const reactionDelay = (rand: () => number = Math.random) => Math.round(1500 + rand() * 3500);
