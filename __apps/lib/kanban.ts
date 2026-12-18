/** Papan kanban sederhana. Semua fungsi murni: mengembalikan papan baru. */

export const LABELS = ["none", "merah", "kuning", "hijau", "biru"] as const;
export type Label = (typeof LABELS)[number];

export interface Card {
  id: string;
  title: string;
  note: string;
  label: Label;
  created: number;
}
export interface Column {
  id: string;
  title: string;
  cards: Card[];
}
export interface Board {
  version: 1;
  columns: Column[];
}

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const DEFAULT_BOARD: Board = {
  version: 1,
  columns: [
    { id: "todo", title: "Akan dikerjakan", cards: [] },
    { id: "doing", title: "Sedang dikerjakan", cards: [] },
    { id: "done", title: "Selesai", cards: [] },
  ],
};

export function addCard(b: Board, colId: string, title: string): Board {
  const t = title.trim();
  if (!t) return b;
  const card: Card = { id: newId(), title: t, note: "", label: "none", created: Date.now() };
  return { ...b, columns: b.columns.map((c) => (c.id === colId ? { ...c, cards: [...c.cards, card] } : c)) };
}

export function updateCard(b: Board, cardId: string, patch: Partial<Omit<Card, "id">>): Board {
  return { ...b, columns: b.columns.map((c) => ({ ...c, cards: c.cards.map((x) => (x.id === cardId ? { ...x, ...patch } : x)) })) };
}

export function removeCard(b: Board, cardId: string): Board {
  return { ...b, columns: b.columns.map((c) => ({ ...c, cards: c.cards.filter((x) => x.id !== cardId) })) };
}

export function findCard(b: Board, cardId: string): { col: number; index: number } | null {
  for (let col = 0; col < b.columns.length; col++) {
    const index = b.columns[col].cards.findIndex((x) => x.id === cardId);
    if (index >= 0) return { col, index };
  }
  return null;
}

/** Pindahkan kartu ke kolom `toCol` di posisi `toIndex` (dibatasi ke panjang kolom). */
export function moveCard(b: Board, cardId: string, toCol: number, toIndex: number): Board {
  const from = findCard(b, cardId);
  if (!from || toCol < 0 || toCol >= b.columns.length) return b;
  const cols = b.columns.map((c) => ({ ...c, cards: [...c.cards] }));
  const [card] = cols[from.col].cards.splice(from.index, 1);
  const target = cols[toCol].cards;
  target.splice(Math.max(0, Math.min(toIndex, target.length)), 0, card);
  return { ...b, columns: cols };
}

/** Geser kartu satu langkah: kiri/kanan pindah kolom (taruh di bawah), atas/bawah ubah urutan. */
export function nudge(b: Board, cardId: string, dir: "left" | "right" | "up" | "down"): Board {
  const at = findCard(b, cardId);
  if (!at) return b;
  if (dir === "left" || dir === "right") {
    const to = at.col + (dir === "left" ? -1 : 1);
    if (to < 0 || to >= b.columns.length) return b;
    return moveCard(b, cardId, to, b.columns[to].cards.length);
  }
  const to = at.index + (dir === "up" ? -1 : 1);
  if (to < 0 || to >= b.columns[at.col].cards.length) return b;
  return moveCard(b, cardId, at.col, to);
}

export function addColumn(b: Board, title: string): Board {
  return { ...b, columns: [...b.columns, { id: newId(), title: title.trim() || "Kolom baru", cards: [] }] };
}
export function renameColumn(b: Board, colId: string, title: string): Board {
  return { ...b, columns: b.columns.map((c) => (c.id === colId ? { ...c, title } : c)) };
}
/** Kolom hanya bisa dihapus kalau kosong, supaya kartu tidak hilang tanpa sengaja. */
export function removeColumn(b: Board, colId: string): Board {
  const c = b.columns.find((x) => x.id === colId);
  if (!c || c.cards.length || b.columns.length <= 1) return b;
  return { ...b, columns: b.columns.filter((x) => x.id !== colId) };
}

/** Validasi file impor. Mengembalikan papan atau null kalau formatnya salah. */
export function parseBoard(json: string): Board | null {
  try {
    const d = JSON.parse(json);
    if (!d || !Array.isArray(d.columns)) return null;
    const columns: Column[] = d.columns.slice(0, 12).map((c: Partial<Column>) => ({
      id: String(c.id ?? newId()),
      title: String(c.title ?? "Kolom"),
      cards: (Array.isArray(c.cards) ? c.cards : []).slice(0, 500).map((x: Partial<Card>) => ({
        id: String(x.id ?? newId()),
        title: String(x.title ?? "").slice(0, 300),
        note: String(x.note ?? "").slice(0, 4000),
        label: LABELS.includes(x.label as Label) ? (x.label as Label) : "none",
        created: Number(x.created) || Date.now(),
      })),
    }));
    return columns.length ? { version: 1, columns } : null;
  } catch {
    return null;
  }
}
