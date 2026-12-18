// Editor Diagram (Mermaid): template dan link berbagi lewat hash URL (tidak pernah terkirim ke server).

export const TEMPLATES = [
  {
    id: "flowchart",
    label: "Flowchart",
    code: `flowchart TD
  A[Pesanan masuk] --> B{Stok ada?}
  B -- Ya --> C[Kemas barang]
  B -- Tidak --> D[Kabari pembeli]
  C --> E[Kirim ke kurir]
  D --> F[Batalkan atau tunggu restok]`,
  },
  {
    id: "erd",
    label: "ERD",
    code: `erDiagram
  PELANGGAN ||--o{ PESANAN : membuat
  PESANAN ||--|{ ITEM_PESANAN : berisi
  PRODUK ||--o{ ITEM_PESANAN : "dipesan di"
  PELANGGAN {
    int id PK
    string nama
    string email
  }
  PESANAN {
    int id PK
    int pelanggan_id FK
    date tanggal
  }
  ITEM_PESANAN {
    int pesanan_id FK
    int produk_id FK
    int jumlah
  }
  PRODUK {
    int id PK
    string nama
    int harga
  }`,
  },
  {
    id: "sequence",
    label: "Sequence",
    code: `sequenceDiagram
  participant P as Pembeli
  participant A as Aplikasi
  participant B as Bank
  P->>A: Bayar pesanan
  A->>B: Minta otorisasi
  B-->>A: Disetujui
  A-->>P: Pembayaran berhasil`,
  },
  {
    id: "class",
    label: "Class",
    code: `classDiagram
  class Akun {
    +string email
    +login()
  }
  class Admin {
    +hapusPengguna()
  }
  class Pelanggan {
    +int poin
    +belanja()
  }
  Akun <|-- Admin
  Akun <|-- Pelanggan`,
  },
  {
    id: "state",
    label: "State",
    code: `stateDiagram-v2
  [*] --> Draf
  Draf --> Diajukan: kirim
  Diajukan --> Disetujui: setuju
  Diajukan --> Draf: revisi
  Disetujui --> [*]`,
  },
  {
    id: "gantt",
    label: "Gantt",
    code: `gantt
  title Rencana rilis
  dateFormat YYYY-MM-DD
  section Desain
  Riset pengguna :a1, 2027-01-04, 5d
  Wireframe :after a1, 4d
  section Bangun
  Backend :b1, 2027-01-13, 10d
  Frontend :after b1, 8d`,
  },
  {
    id: "pie",
    label: "Pie",
    code: `pie title Pengeluaran bulanan
  "Makan" : 40
  "Kos" : 30
  "Transport" : 20
  "Hiburan" : 10`,
  },
  {
    id: "mindmap",
    label: "Mind map",
    code: `mindmap
  root((Liburan))
    Transport
      Kereta
      Pesawat
    Penginapan
      Hotel
      Homestay
    Budget`,
  },
] as const;

export const MAX_SHARE_CHARS = 6000;

/** Kode -> string aman untuk hash URL (base64url dari UTF-8). */
export function encodeShare(code: string): string {
  const bytes = new TextEncoder().encode(code);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Kebalikan encodeShare; null kalau rusak. */
export function decodeShare(s: string): string | null {
  try {
    const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

/** Ukuran gambar dari viewBox SVG, untuk ekspor PNG. */
export function svgSize(viewBox: string | null, fallbackW = 800, fallbackH = 600): { w: number; h: number } {
  const p = (viewBox ?? "").trim().split(/[\s,]+/).map(Number);
  if (p.length === 4 && p[2] > 0 && p[3] > 0) return { w: Math.ceil(p[2]), h: Math.ceil(p[3]) };
  return { w: fallbackW, h: fallbackH };
}

/** Pesan error Mermaid yang lebih pendek: baris pertama yang berguna saja. */
export function shortError(msg: string): string {
  const lines = msg.split("\n").map((l) => l.trim()).filter(Boolean);
  return lines.slice(0, 4).join("\n").slice(0, 400);
}
