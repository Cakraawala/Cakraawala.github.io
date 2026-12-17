/** Manusia Serigala: roles, night resolution and win check. The page is the moderator. */
import { shuffle } from "./random";

export type Role = "serigala" | "peramal" | "pelindung" | "pemburu" | "warga";

export const ROLE_INFO: Record<Role, { label: string; team: "serigala" | "warga"; desc: string }> = {
  serigala: { label: "Serigala", team: "serigala", desc: "Tiap malam, bersama serigala lain, pilih satu warga untuk dimangsa. Siang hari, menyamarlah jadi warga biasa." },
  peramal: { label: "Peramal", team: "warga", desc: "Tiap malam, pilih satu orang untuk diterawang: kamu akan tahu dia serigala atau bukan." },
  pelindung: { label: "Pelindung", team: "warga", desc: "Tiap malam, pilih satu orang (boleh diri sendiri) untuk dilindungi dari serigala. Tidak boleh orang yang sama dua malam berturut-turut." },
  pemburu: { label: "Pemburu", team: "warga", desc: "Kalau kamu mati, malam maupun siang, kamu langsung menembak satu orang untuk ikut mati." },
  warga: { label: "Warga", team: "warga", desc: "Tidak punya kemampuan khusus. Diskusi, curigai, dan ikut voting untuk mengusir serigala." },
};

export interface RoleCounts {
  serigala: number;
  peramal: boolean;
  pelindung: boolean;
  pemburu: boolean;
}

export interface Player {
  name: string;
  role: Role;
  alive: boolean;
}

export const MIN_PLAYERS = 6;
export const MAX_PLAYERS = 15;

/** About one wolf per four players. */
export const suggestedWolves = (n: number) => Math.max(1, Math.floor(n / 4));

export function suggestedCounts(n: number): RoleCounts {
  return { serigala: suggestedWolves(n), peramal: true, pelindung: n >= 7, pemburu: n >= 9 };
}

/** Is this setup playable: at least one wolf, wolves fewer than the others, specials fit. */
export function countsOk(n: number, c: RoleCounts): boolean {
  const special = c.serigala + Number(c.peramal) + Number(c.pelindung) + Number(c.pemburu);
  return n >= MIN_PLAYERS && n <= MAX_PLAYERS && c.serigala >= 1 && c.serigala * 2 < n && special <= n;
}

export function assignRoles(names: readonly string[], c: RoleCounts, rand: () => number = Math.random): Player[] {
  const roles: Role[] = [];
  for (let i = 0; i < c.serigala; i++) roles.push("serigala");
  if (c.peramal) roles.push("peramal");
  if (c.pelindung) roles.push("pelindung");
  if (c.pemburu) roles.push("pemburu");
  while (roles.length < names.length) roles.push("warga");
  const mixed = shuffle(roles, rand);
  return names.map((name, i) => ({ name, role: mixed[i], alive: true }));
}

/** The wolves' target dies unless the protector chose the same person. */
export const nightVictim = (target: number | null, protect: number | null) => (target !== null && target !== protect ? target : null);

export type Winner = "serigala" | "warga" | null;

export function winner(players: readonly Player[]): Winner {
  const alive = players.filter((p) => p.alive);
  const wolves = alive.filter((p) => p.role === "serigala").length;
  if (wolves === 0) return "warga";
  if (wolves >= alive.length - wolves) return "serigala";
  return null;
}

export const kill = (players: readonly Player[], i: number): Player[] => players.map((p, k) => (k === i ? { ...p, alive: false } : p));

export const hasLiving = (players: readonly Player[], role: Role) => players.some((p) => p.alive && p.role === role);
