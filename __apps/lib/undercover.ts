/** Undercover rules that do not depend on React: category grouping and win check. */

export interface RolePlayer {
  role: "civilian" | "undercover" | "mrwhite";
  isEliminated?: boolean;
}

/** The dataset has ~35 inconsistent categories; group them into a few pickable buckets. */
export const CATEGORY_GROUPS: Record<string, string[]> = {
    "Makanan & Minuman": ["Makanan", "Minuman", "Bumbu", "Buah", "Camilan", "Sayuran", "Bahan Makanan"],
    "Kuliner Nusantara": ["Kuliner Nusantara"],
    Hewan: ["Hewan"],
    "Alam & Cuaca": ["Alam", "Bencana", "Cuaca"],
    Benda: ["Benda", "Alat Musik", "Buku", "Media"],
    "Teknologi & Internet": ["Elektronik", "Aplikasi", "Teknologi", "Internet", "Internet & Gaming"],
    "Rumah Tangga": ["Rumah Tangga"],
    Tempat: ["Tempat"],
    Transportasi: ["Kendaraan", "Transportasi"],
    "Sekolah & Kerja": ["Sekolah & Kerja"],
    Profesi: ["Profesi"],
    Olahraga: ["Olahraga"],
    "Aktivitas & Hobi": ["Kegiatan", "Permainan", "Hobi"],
    "Film, Musik & Seni": ["Hiburan", "Seni", "Film & Musik"],
    "Budaya & Tradisi": ["Budaya & Tradisi"],
    "Tubuh & Kesehatan": ["Tubuh & Kesehatan"],
    Fashion: ["Pakaian", "Aksesoris", "Alas Kaki", "Kosmetik", "Fashion"],
    "Perasaan & Sifat": ["Ekspresi", "Perasaan & Sifat"],
    Abstrak: ["Konsep", "Abstrak", "Sains"],
};
export function groupOf(kategori: string): string {
    const head = kategori.split("/")[0].trim().toLowerCase();
    for (const [g, list] of Object.entries(CATEGORY_GROUPS)) if (list.some((x) => x.toLowerCase() === head)) return g;
    return "Lainnya";
}
export const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

export type Team = "civilian" | "infiltrator" | "mrwhite";
export interface Winner {
    team: Team;
    reason: string;
}

/** Civilians win when no infiltrator is left; infiltrators win once only 2 players remain. */
export function evaluateWin(ps: RolePlayer[]): Winner | null {
    const active = ps.filter((p) => !p.isEliminated);
    const infiltrators = active.filter((p) => p.role !== "civilian").length;
    if (infiltrators === 0) return { team: "civilian", reason: "Semua penyusup sudah tersingkir." };
    if (active.length <= 2) return { team: "infiltrator", reason: "Penyusup bertahan sampai tersisa 2 orang." };
    return null;
}
