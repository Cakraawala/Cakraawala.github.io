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
