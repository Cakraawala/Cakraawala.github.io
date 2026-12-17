/** Ular Tangga: 10x10 board, squares 1-100 snaking up from the bottom left. */
type Rand = () => number;

export interface Jump {
  from: number;
  to: number;
}
export interface Layout {
  ladders: Jump[];
  snakes: Jump[];
}

/** Our own default board. */
export const DEFAULT_LAYOUT: Layout = {
  ladders: [
    { from: 3, to: 22 },
    { from: 8, to: 30 },
    { from: 20, to: 41 },
    { from: 28, to: 55 },
    { from: 36, to: 57 },
    { from: 51, to: 72 },
    { from: 63, to: 81 },
    { from: 71, to: 92 },
  ],
  snakes: [
    { from: 25, to: 5 },
    { from: 34, to: 12 },
    { from: 47, to: 19 },
    { from: 62, to: 43 },
    { from: 69, to: 48 },
    { from: 87, to: 24 },
    { from: 93, to: 73 },
    { from: 95, to: 75 },
    { from: 98, to: 79 },
  ],
};

export const rowOf = (n: number) => Math.floor((n - 1) / 10);
/** Column 0-9 from the left; rows alternate direction. */
export const colOf = (n: number) => (rowOf(n) % 2 === 0 ? (n - 1) % 10 : 9 - ((n - 1) % 10));
/** Centre of a square in a 100x100 view box (y grows downwards). */
export const centre = (n: number) => ({ x: colOf(n) * 10 + 5, y: (9 - rowOf(n)) * 10 + 5 });

export function jumpMap(l: Layout): Map<number, number> {
  const m = new Map<number, number>();
  for (const j of [...l.ladders, ...l.snakes]) m.set(j.from, j.to);
  return m;
}

/** Board rules: every endpoint distinct, ladders go up, snakes go down, nothing starts on 1 or 100, no square chains into another jump. */
export function validLayout(l: Layout): boolean {
  const ends = [...l.ladders, ...l.snakes].flatMap((j) => [j.from, j.to]);
  if (new Set(ends).size !== ends.length) return false;
  if (ends.some((n) => n < 1 || n > 100)) return false;
  if (l.ladders.some((j) => j.to <= j.from || j.from === 1)) return false;
  if (l.snakes.some((j) => j.to >= j.from || j.from === 100)) return false;
  return true;
}

/** Random board: 8 ladders and 9 snakes, each spanning at least one row. */
export function randomLayout(rand: Rand = Math.random): Layout {
  for (let attempt = 0; attempt < 500; attempt++) {
    const used = new Set<number>([1, 100]);
    const take = (lo: number, hi: number) => {
      for (let k = 0; k < 50; k++) {
        const n = lo + Math.floor(rand() * (hi - lo + 1));
        if (!used.has(n)) {
          used.add(n);
          return n;
        }
      }
      return -1;
    };
    const ladders: Jump[] = [];
    const snakes: Jump[] = [];
    let ok = true;
    for (let i = 0; i < 8 && ok; i++) {
      const from = take(2, 85);
      const to = from < 0 ? -1 : take(Math.min(99, (rowOf(from) + 1) * 10 + 1), Math.min(99, from + 40));
      if (from < 0 || to < 0) ok = false;
      else ladders.push({ from, to });
    }
    for (let i = 0; i < 9 && ok; i++) {
      const from = take(15, 99);
      const to = from < 0 ? -1 : take(Math.max(2, from - 45), rowOf(from) * 10);
      if (from < 0 || to < 0) ok = false;
      else snakes.push({ from, to });
    }
    const l = { ladders, snakes };
    if (ok && validLayout(l)) return l;
  }
  return DEFAULT_LAYOUT;
}

export interface MoveOutcome {
  /** squares stepped on, one per pip (bounces included) */
  path: number[];
  /** square after the dice move, before any snake or ladder */
  landed: number;
  jump: (Jump & { kind: "tangga" | "ular" }) | null;
  final: number;
}

/** Move a token. With `exact`, overshooting 100 bounces back by the extra pips; without it the token stops at 100. */
export function moveToken(pos: number, roll: number, l: Layout, exact: boolean): MoveOutcome {
  const path: number[] = [];
  let cur = pos;
  let dir = 1;
  for (let k = 0; k < roll; k++) {
    if (cur === 100) {
      if (!exact) break;
      dir = -1;
    }
    cur += dir;
    path.push(cur);
  }
  const landed = cur;
  const ladder = l.ladders.find((j) => j.from === landed);
  const snake = l.snakes.find((j) => j.from === landed);
  const jump = ladder ? { ...ladder, kind: "tangga" as const } : snake ? { ...snake, kind: "ular" as const } : null;
  return { path, landed, jump, final: jump ? jump.to : landed };
}
