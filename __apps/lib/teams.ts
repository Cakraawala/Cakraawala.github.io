/** Team splitting for Random Picker. */

export type Gender = "M" | "F" | "X";

export interface Person {
  id: string;
  name: string;
  gender: Gender;
}

/** Fisher-Yates shuffle */
export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Distribute people into N teams, balanced by gender */
export function distributeTeams(people: Person[], numTeams: number): Person[][] {
  const teams: Person[][] = Array.from({ length: numTeams }, () => []);

  // Separate by gender, shuffle each group
  const males   = shuffle(people.filter((p) => p.gender === "M"));
  const females = shuffle(people.filter((p) => p.gender === "F"));
  const others  = shuffle(people.filter((p) => p.gender === "X"));

  // Round-robin with ONE running counter across groups, so team sizes differ by at most 1
  // (restarting at team 0 for every gender made 3M+3F into 4 vs 2).
  // Random start so the "extra" member doesn't always land in team 1.
  let k = Math.floor(Math.random() * numTeams);
  const distribute = (group: Person[]) => {
    group.forEach((p) => teams[k++ % numTeams].push(p));
  };

  distribute(males);
  distribute(females);
  distribute(others);

  // Final shuffle within each team for visual variety
  return teams.map((t) => shuffle(t));
}

// ── Bagi tim berdasarkan kemampuan ─────────────────────────────────────

export interface Skilled {
  name: string;
  skill: number;
}

/** Baris "Nama 4" atau "Nama, 4". Tanpa angka = 3. Skill dibatasi 1-5. */
export function parseSkilled(text: string): Skilled[] {
  const seen = new Set<string>();
  const out: Skilled[] = [];
  for (const raw of text.split("\n")) {
    const m = raw.trim().match(/^(.*?)[\s,;:]*([1-5])?$/);
    const name = m?.[1]?.trim();
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    out.push({ name, skill: m?.[2] ? Number(m[2]) : 3 });
  }
  return out;
}

const total = (t: Skilled[]) => t.reduce((s, p) => s + p.skill, 0);
const spread = (teams: Skilled[][]) => {
  const sums = teams.map(total);
  return Math.max(...sums) - Math.min(...sums);
};

/**
 * Tim dengan jumlah skill serapat mungkin, ukuran tim beda maksimal 1.
 * Greedy (yang terkuat ke tim terlemah) lalu tukar pemain antar tim selama selisih mengecil.
 * Urutan awal diacak supaya tiap klik bisa memberi susunan lain yang sama seimbang.
 */
export function balanceBySkill(people: Skilled[], numTeams: number, rand: () => number = Math.random): Skilled[][] {
  const n = Math.max(1, Math.min(numTeams, people.length));
  const teams: Skilled[][] = Array.from({ length: n }, () => []);
  const order = [...people].map((p) => ({ p, r: rand() })).sort((a, b) => b.p.skill - a.p.skill || a.r - b.r).map((x) => x.p);
  for (const p of order) {
    const minSize = Math.min(...teams.map((t) => t.length));
    const cands = teams.filter((t) => t.length === minSize);
    cands.sort((a, b) => total(a) - total(b) || rand() - 0.5);
    cands[0].push(p);
  }
  // perbaiki dengan tukar satu lawan satu (ukuran tim tetap)
  let best = spread(teams);
  for (let improved = true, guard = 0; improved && guard < 200; guard++) {
    improved = false;
    for (let a = 0; a < n && !improved; a++)
      for (let b = a + 1; b < n && !improved; b++)
        for (let i = 0; i < teams[a].length && !improved; i++)
          for (let j = 0; j < teams[b].length && !improved; j++) {
            if (teams[a][i].skill === teams[b][j].skill) continue;
            [teams[a][i], teams[b][j]] = [teams[b][j], teams[a][i]];
            const s = spread(teams);
            if (s < best) {
              best = s;
              improved = true;
            } else [teams[a][i], teams[b][j]] = [teams[b][j], teams[a][i]];
          }
  }
  return teams;
}
