/** Bagan turnamen: sistem gugur dan setengah kompetisi. */

// ── Sistem gugur ───────────────────────────────────────────────────────

/** Urutan unggulan standar: unggulan 1 dan 2 baru bisa bertemu di final. Untuk 8: 1,8,4,5,2,7,3,6. */
export function seedOrder(size: number): number[] {
  let order = [1];
  while (order.length < size) {
    const n = order.length * 2;
    order = order.flatMap((s) => [s, n + 1 - s]);
  }
  return order;
}

export const nextPow2 = (n: number) => 2 ** Math.ceil(Math.log2(Math.max(2, n)));

/** Slot babak pertama. null = bye. Bye jatuh ke unggulan teratas, tidak pernah bye lawan bye. */
export function firstRoundSlots(names: readonly string[]): (string | null)[] {
  const size = nextPow2(names.length);
  return seedOrder(size).map((s) => names[s - 1] ?? null);
}

export interface KoMatch {
  a: string | null;
  b: string | null;
  winner: string | null;
  /** true kalau salah satu sisi bye (lolos otomatis) */
  bye: boolean;
}

/**
 * Hitung semua babak dari slot awal + pilihan pemenang ("babak-indeks" -> nama).
 * Pilihan yang sudah tidak cocok (karena hasil sebelumnya berubah) diabaikan.
 */
export function knockoutRounds(slots: readonly (string | null)[], picks: Readonly<Record<string, string>>): KoMatch[][] {
  const rounds: KoMatch[][] = [];
  let entrants: (string | null)[] = [...slots];
  let r = 0;
  // babak pertama boleh berisi bye; babak selanjutnya "null" artinya belum ditentukan
  while (entrants.length >= 2) {
    const matches: KoMatch[] = [];
    for (let k = 0; k < entrants.length; k += 2) {
      const a = entrants[k];
      const b = entrants[k + 1];
      const bye = r === 0 && (a === null) !== (b === null);
      let winner: string | null = null;
      if (bye) winner = a ?? b;
      else if (a && b) {
        const p = picks[`${r}-${k / 2}`];
        winner = p === a || p === b ? p : null;
      }
      matches.push({ a, b, winner, bye });
    }
    rounds.push(matches);
    entrants = matches.map((m) => m.winner);
    r++;
  }
  return rounds;
}

export function roundName(roundIndex: number, totalRounds: number): string {
  const left = totalRounds - roundIndex;
  if (left === 1) return "Final";
  if (left === 2) return "Semifinal";
  if (left === 3) return "Perempat final";
  return `Babak ${2 ** left} besar`;
}

// ── Setengah kompetisi ─────────────────────────────────────────────────

/** Jadwal metode lingkaran: tiap peserta bertemu sekali. Ganjil = satu bye per pekan. */
export function roundRobin(names: readonly string[]): [string, string][][] {
  const list: (string | null)[] = [...names];
  if (list.length % 2) list.push(null);
  const n = list.length;
  const rounds: [string, string][][] = [];
  for (let r = 0; r < n - 1; r++) {
    const games: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = list[i];
      const b = list[n - 1 - i];
      if (a && b) games.push(r % 2 ? [b, a] : [a, b]);
    }
    rounds.push(games);
    list.splice(1, 0, list.pop()!); // putar, peserta pertama tetap
  }
  return rounds;
}

export interface Score {
  a: number;
  b: number;
}
export interface Standing {
  name: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
}
export const POINTS = { win: 3, draw: 1, loss: 0 };
export const gameKey = (a: string, b: string) => `${a}\u0000${b}`;

export function standings(names: readonly string[], schedule: [string, string][][], scores: Readonly<Record<string, Score>>): Standing[] {
  const t = new Map(names.map((n) => [n, { name: n, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, points: 0 }]));
  for (const [a, b] of schedule.flat()) {
    const s = scores[gameKey(a, b)];
    if (!s) continue;
    const A = t.get(a)!;
    const B = t.get(b)!;
    A.played++;
    B.played++;
    A.gf += s.a;
    A.ga += s.b;
    B.gf += s.b;
    B.ga += s.a;
    const [win, lose] = s.a > s.b ? [A, B] : s.a < s.b ? [B, A] : [null, null];
    if (win && lose) {
      win.won++;
      lose.lost++;
      win.points += POINTS.win;
    } else {
      A.drawn++;
      B.drawn++;
      A.points += POINTS.draw;
      B.points += POINTS.draw;
    }
  }
  return [...t.values()].sort((x, y) => y.points - x.points || y.gf - y.ga - (x.gf - x.ga) || y.gf - x.gf || x.name.localeCompare(y.name));
}
