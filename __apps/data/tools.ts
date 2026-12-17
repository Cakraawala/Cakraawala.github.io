/**
 * Registry of every tool & minigame shown on /tools (and counted on the home page).
 * Array order = display order. A new tool needs an entry here to appear in the hub.
 */
import {
  Calculator,
  Timer,
  Palette,
  Hash,
  Code2,
  Ruler,
  Binary,
  Globe,
  KeyRound,
  Link2,
  FileKey,
  Shuffle,
  Keyboard,
  Brain,
  Grid3X3,
  Flame,
  ArrowLeftRight,
  HelpCircle,
  Wifi,
  Percent,
  Receipt,
  CalendarDays,
  HardDrive,
  Fingerprint,
  Bot,
  FlashlightOff,
  ScanEye,
  Wallet,
  MessageCircle,
  UserSearch,
  Sheet,
  Images,
  FileStack,
  Store,
  Megaphone,
  QrCode,
  Type,
  Diff,
  PiggyBank,
  Gift,
  ReceiptText,
  Webhook,
  type LucideIcon,
} from "lucide-react";

export type Category = "tool" | "minigame";
export type Status = "ready" | "soon";

export const ALL_TAGS = ["converter", "generator", "formatter", "decoder", "encoder", "crypto", "text", "math", "network", "utility", "team", "fun", "game", "finance"] as const;
export type Tag = typeof ALL_TAGS[number];

export type Group = "everyday" | "files" | "finance" | "convert" | "dev" | "games" | "edu";

/** Display order + labels of the hub sections. */
export const GROUPS: { key: Group; label: string; desc: string }[] = [
  { key: "everyday", label: "Sehari-hari", desc: "Hitung, acak, cek koneksi" },
  { key: "files", label: "Gambar & dokumen", desc: "Kompres, potong, gabung. File tidak diunggah" },
  { key: "finance", label: "Keuangan", desc: "Cicilan, gaji, THR, tabungan, jualan, dan patungan" },
  { key: "games", label: "Game", desc: "Main bareng teman atau sendiri" },
  { key: "edu", label: "Edukasi anti-judi", desc: "Bongkar cara kerja judi online" },
  { key: "convert", label: "Konverter", desc: "Satuan, waktu, warna, ukuran file" },
  { key: "dev", label: "Developer", desc: "JSON, diff, webhook, hash, encode, token" },
];

export interface ToolItem {
  group: Group;
  /** ISO date the tool was added; shows a "Baru" badge for NEW_DAYS days. */
  addedAt?: string;
  label: string;
  desc: string;
  icon: LucideIcon;
  href: string;
  status: Status;
  category: Category;
  tags: Tag[];
  /** Who it is for: 1 anyone, 2 a specific group (sellers, writers), 3 technical. Defaults by group. */
  audience?: 1 | 2 | 3;
}

export const TOOLS: ToolItem[] = [
    // ── Tools: General / Everyday (top) ───────────────────────────────────
    {
      label: "Internet Speed Test",
      desc: "Ukur download, upload, dan ping. Riwayat tes tersimpan.",
      icon: Wifi,
      href: "/tools/internet-speed",
      group: "everyday",
      status: "ready",
      category: "tool",
      tags: ["network", "utility"],
    },
    {
      label: "Random Picker",
      desc: "Acak nama atau bagi tim. Bisa diseimbangkan per gender.",
      icon: Shuffle,
      href: "/tools/random-picker",
      group: "everyday",
      status: "ready",
      category: "tool",
      tags: ["utility", "fun", "team"],
    },
    {
      label: "Typing Speed Test",
      desc: "Tes WPM dan akurasi, bahasa Indonesia atau Inggris.",
      icon: Keyboard,
      href: "/tools/typing-speed",
      group: "games",
      status: "ready",
      category: "minigame",
      tags: ["game", "text"],
    },
    {
      label: "Truth or Dare",
      desc: "300 kartu Truth & Dare, giliran pemain otomatis.",
      icon: Flame,
      href: "/tools/truth-or-dare",
      group: "games",
      status: "ready",
      category: "minigame",
      tags: ["game", "fun"],
    },
    {
      label: "Undercover",
      desc: "Game tebak penyusup buat main bareng satu HP.",
      icon: FlashlightOff,
      href: "/tools/undercover",
      group: "games",
      status: "ready",
      category: "minigame",
      tags: ["game", "fun"],
    },

    {
      label: "Kalkulator Cicilan",
      desc: "Hitung cicilan, bandingkan dua penawaran, lihat bunga efektifnya.",
      icon: Percent,
      href: "/tools/loan-calculator",
      group: "finance",
      status: "ready",
      category: "tool",
      tags: ["finance", "math", "utility"],
    },
    {
      label: "Split Bill Calculator",
      desc: "Bagi tagihan per item atau rata, termasuk PPN dan service.",
      icon: Receipt,
      href: "/tools/split-bill",
      group: "finance",
      status: "ready",
      category: "tool",
      tags: ["finance", "utility", "math"],
    },
    {
      label: "Password Generator",
      desc: "Password acak atau passphrase, lengkap dengan estimasi kekuatan.",
      icon: KeyRound,
      href: "/tools/password-generator",
      group: "everyday",
      status: "ready",
      category: "tool",
      tags: ["generator", "crypto"],
    },
    {
      label: "Color Picker",
      desc: "HEX, RGB, HSL, cek kontras teks, dan palet warna.",
      icon: Palette,
      href: "/tools/color-picker",
      group: "convert",
      status: "ready",
      category: "tool",
      tags: ["converter", "utility"],
    },
    {
      label: "Unit Converter",
      desc: "Panjang, luas, volume, berat, suhu, dan kecepatan dalam satu tempat.",
      icon: Ruler,
      href: "/tools/unit-converter",
      group: "convert",
      addedAt: "2026-12-15",
      status: "ready",
      category: "tool",
      tags: ["converter"],
    },
    {
      label: "Timezone Converter",
      desc: "Cocokkan jam di beberapa kota, cocok buat atur jadwal meeting.",
      icon: Globe,
      href: "/tools/timezone",
      group: "convert",
      status: "ready",
      category: "tool",
      tags: ["converter", "network"],
    },
    {
      label: "Timestamp Converter",
      desc: "Unix timestamp ke tanggal dan sebaliknya.",
      icon: Timer,
      href: "/tools/timestamp",
      group: "convert",
      status: "ready",
      category: "tool",
      tags: ["converter", "utility"],
    },
    {
      label: "Age Calculator",
      desc: "Umur pas, hitung mundur ulang tahun, zodiak, dan shio.",
      icon: CalendarDays,
      href: "/tools/age-calculator",
      group: "everyday",
      status: "ready",
      category: "tool",
      tags: ["utility", "converter"],
    },
    {
      label: "File Size Converter",
      desc: "KB, MB, GB (1000 atau 1024) plus estimasi waktu download.",
      icon: HardDrive,
      href: "/tools/file-size",
      group: "convert",
      status: "ready",
      category: "tool",
      tags: ["converter", "utility"],
    },



    // ── Tools: Calculator (middle) ────────────────────────────────────────
    {
      label: "Calculator",
      desc: "Kalkulator biasa, bisa pakai keyboard, ada riwayat.",
      icon: Calculator,
      href: "/tools/calculator",
      group: "everyday",
      status: "ready",
      category: "tool",
      tags: ["utility", "math"],
    },

    // ── Tools: Developer / Technical (toward end) ─────────────────────────
    {
      label: "UUID Generator",
      desc: "UUID v4 dan v7, satu atau banyak sekaligus.",
      icon: Fingerprint,
      href: "/tools/uuid-generator",
      group: "dev",
      status: "ready",
      category: "tool",
      tags: ["generator", "utility", "crypto"],
    },
    {
      label: "Fake Data Generator",
      desc: "Data dummy Indonesia buat testing, ekspor CSV/JSON/SQL.",
      icon: Bot,
      href: "/tools/fake-data",
      group: "dev",
      status: "ready",
      category: "tool",
      tags: ["generator", "utility", "text"],
    },
    {
      label: "JSON Formatter",
      desc: "Rapikan dan cek JSON, lihat sebagai tree atau tipe TypeScript.",
      icon: Code2,
      href: "/tools/json-formatter",
      group: "dev",
      status: "ready",
      category: "tool",
      tags: ["formatter", "text", "utility"],
    },
    {
      label: "Hash Generator",
      desc: "SHA dan HMAC dari teks atau file, plus cek checksum.",
      icon: Hash,
      href: "/tools/hash-generator",
      group: "dev",
      status: "ready",
      category: "tool",
      tags: ["generator", "crypto", "text"],
    },
    {
      label: "Base Converter",
      desc: "Biner, oktal, desimal, heksa. Angka sebesar apa pun.",
      icon: Binary,
      href: "/tools/base-converter",
      group: "dev",
      status: "ready",
      category: "tool",
      tags: ["converter", "math"],
    },
    {
      label: "URL Encoder / Decoder",
      desc: "Encode/decode URL dan Base64, lihat isi query string.",
      icon: Link2,
      href: "/tools/url-encoder",
      group: "dev",
      status: "ready",
      category: "tool",
      tags: ["encoder", "decoder", "text"],
    },
    {
      label: "JWT Decoder",
      desc: "Baca isi JWT, cek expired, verifikasi signature HS256.",
      icon: FileKey,
      href: "/tools/jwt-decoder",
      group: "dev",
      status: "ready",
      category: "tool",
      tags: ["decoder", "crypto", "text"],
    },

    {
      label: "Kalkulator Gaji Bersih",
      desc: "Gaji bersih setelah PPh 21 dan BPJS, lengkap dengan rincian pajak setahun.",
      icon: Wallet,
      href: "/tools/gaji-bersih",
      group: "finance",
      addedAt: "2026-12-15",
      status: "ready",
      category: "tool",
      tags: ["finance", "math"],
    },
    {
      label: "WhatsApp Link & Template",
      desc: "Bikin link wa.me dengan pesan otomatis, atau rancang template WhatsApp Business.",
      icon: MessageCircle,
      href: "/tools/whatsapp-link",
      group: "everyday",
      addedAt: "2026-12-15",
      status: "ready",
      category: "tool",
      tags: ["generator", "text", "utility"],
    },
    {
      label: "Siapa Mata-mata",
      desc: "70 lokasi. Satu orang tidak tahu lokasinya, tanya jawab sampai mata-mata ketahuan.",
      icon: UserSearch,
      href: "/tools/siapa-mata-mata",
      group: "games",
      addedAt: "2026-12-15",
      status: "ready",
      category: "minigame",
      tags: ["game", "fun"],
    },
    {
      label: "CSV Analyzer",
      desc: "Buka file CSV, lihat statistik tiap kolom, urutkan, kelompokkan, dan ekspor.",
      icon: Sheet,
      href: "/tools/csv-analyzer",
      group: "dev",
      addedAt: "2026-12-15",
      status: "ready",
      category: "tool",
      tags: ["utility", "math", "formatter"],
    },
    {
      label: "Diff Checker",
      desc: "Bandingkan dua teks atau JSON. Baris dan kata yang berubah ditandai warna.",
      icon: Diff,
      href: "/tools/diff-checker",
      group: "dev",
      addedAt: "2026-12-17",
      status: "ready",
      category: "tool",
      tags: ["text", "formatter", "utility"],
    },
    {
      label: "Webhook Inspector",
      desc: "Tempel payload webhook WhatsApp, Meta, atau payment gateway, lalu salin path field-nya.",
      icon: Webhook,
      href: "/tools/webhook-inspector",
      group: "dev",
      addedAt: "2026-12-17",
      status: "ready",
      category: "tool",
      tags: ["decoder", "formatter", "network"],
    },
    {
      label: "Alat Gambar",
      desc: "Kompres, ubah format, potong, hapus EXIF, Base64, SVG ke PNG, dan favicon. Foto tidak diunggah.",
      icon: Images,
      href: "/tools/alat-gambar",
      group: "files",
      addedAt: "2026-12-16",
      status: "ready",
      category: "tool",
      tags: ["converter", "utility"],
    },
    {
      label: "Alat PDF",
      desc: "Foto ke PDF, gabung, pisah atau ambil halaman, dan PDF ke gambar. Dokumen tidak diunggah.",
      icon: FileStack,
      href: "/tools/alat-pdf",
      group: "files",
      addedAt: "2026-12-16",
      status: "ready",
      category: "tool",
      tags: ["converter", "utility"],
    },
    {
      label: "Kalkulator Jualan",
      desc: "Harga jual dari modal plus potongan marketplace, diskon bertingkat, markup vs margin, titik impas, untung rugi, dan ROI.",
      icon: Store,
      href: "/tools/kalkulator-jualan",
      group: "finance",
      addedAt: "2026-12-16",
      audience: 2,
      status: "ready",
      category: "tool",
      tags: ["finance", "math"],
    },
    {
      label: "Kalkulator Iklan Meta",
      desc: "Baca CPM, CTR, CPC, CPA, dan ROAS, hitung budget untuk target penjualan, dan cek batas ROAS supaya tidak rugi.",
      icon: Megaphone,
      href: "/tools/kalkulator-iklan",
      group: "finance",
      addedAt: "2026-12-16",
      audience: 3,
      status: "ready",
      category: "tool",
      tags: ["finance", "math"],
    },
    {
      label: "Kalkulator Tabungan & Investasi",
      desc: "Bunga majemuk, target tabungan, dana darurat, inflasi, DCA, dan imbal hasil per tahun.",
      icon: PiggyBank,
      href: "/tools/kalkulator-tabungan",
      group: "finance",
      addedAt: "2026-12-17",
      status: "ready",
      category: "tool",
      tags: ["finance", "math"],
    },
    {
      label: "Kalkulator THR",
      desc: "THR penuh atau prorata sesuai masa kerja, untuk satu atau banyak karyawan.",
      icon: Gift,
      href: "/tools/kalkulator-thr",
      group: "finance",
      addedAt: "2026-12-17",
      status: "ready",
      category: "tool",
      tags: ["finance", "math"],
    },
    {
      label: "Terbilang & Kuitansi",
      desc: "Ubah angka jadi kata, lalu buat kuitansi PDF lengkap dengan tanda meterai.",
      icon: ReceiptText,
      href: "/tools/terbilang",
      group: "finance",
      addedAt: "2026-12-17",
      audience: 2,
      status: "ready",
      category: "tool",
      tags: ["finance", "text", "generator"],
    },
    {
      label: "QR Code & Barcode",
      desc: "QR untuk link, WiFi, kontak, dan WhatsApp, barcode produk, plus scan QR pakai kamera.",
      icon: QrCode,
      href: "/tools/qr-code",
      group: "everyday",
      addedAt: "2026-12-16",
      status: "ready",
      category: "tool",
      tags: ["generator", "utility"],
    },
    {
      label: "Text Toolkit",
      desc: "Hitung kata, ubah huruf, urutkan baris, buat slug, dan cek email dalam satu halaman.",
      icon: Type,
      href: "/tools/text-toolkit",
      group: "everyday",
      addedAt: "2026-12-17",
      audience: 2,
      status: "ready",
      category: "tool",
      tags: ["text", "utility", "formatter"],
    },
    // ── Minigames (ready) ──────────────────────────────────────────────────

    {
      label: "Di Balik Layar Judol",
      desc: "Main slot simulasi, lalu lihat pengaturan bandar di balik setiap spin.",
      icon: ScanEye,
      href: "/tools/judol-exposed",
      group: "edu",
      addedAt: "2026-12-15",
      status: "ready",
      category: "minigame",
      tags: ["game", "math", "finance"],
    },

    // ── Games (were "soon", ready since 2026-12-16) ─────────────────────────
    {
      label: "Memory Card Game",
      desc: "Buka dua kartu, cari pasangannya. Empat level, rekor langkah dan waktu tersimpan.",
      icon: Brain,
      href: "/tools/memory-card",
      group: "games",
      addedAt: "2026-12-16",
      status: "ready",
      category: "minigame",
      tags: ["game"],
    },
    {
      label: "Mini Puzzle",
      desc: "Puzzle geser 3x3 sampai 5x5 pakai angka atau foto sendiri. Selalu bisa diselesaikan.",
      icon: Grid3X3,
      href: "/tools/mini-puzzle",
      group: "games",
      addedAt: "2026-12-16",
      status: "ready",
      category: "minigame",
      tags: ["game"],
    },
    {
      label: "Would You Rather",
      desc: "325 dilema dalam 11 kategori. Tiap orang vote, lalu lihat siapa pilih apa.",
      icon: ArrowLeftRight,
      href: "/tools/would-you-rather",
      group: "games",
      addedAt: "2026-12-15",
      status: "ready",
      category: "minigame",
      tags: ["game", "fun"],
    },
    {
      label: "Random Question",
      desc: "420 pertanyaan dalam 14 kategori, dari kenalan sampai deep talk.",
      icon: HelpCircle,
      href: "/tools/random-question",
      group: "games",
      addedAt: "2026-12-15",
      status: "ready",
      category: "minigame",
      tags: ["game", "fun"],
    },
];

/** How long a tool counts as new. */
export const NEW_DAYS = 45;
export const isNewTool = (t: ToolItem, now: number) => !!t.addedAt && now - Date.parse(t.addedAt) < NEW_DAYS * 86_400_000;

export const READY_TOOLS = TOOLS.filter((t) => t.status === "ready");

const GROUP_AUDIENCE: Record<Group, 1 | 2 | 3> = { everyday: 1, games: 1, files: 1, finance: 1, convert: 2, edu: 2, dev: 3 };
export const audienceOf = (t: ToolItem) => t.audience ?? GROUP_AUDIENCE[t.group];

/** New tools, general-audience first, then newest first. */
export const newToolsByAudience = (tools: ToolItem[], now: number) =>
  tools.filter((t) => isNewTool(t, now)).sort((a, b) => audienceOf(a) - audienceOf(b) || b.addedAt!.localeCompare(a.addedAt!));

/** How many new tools the "Baru ditambahkan" highlight shows before "Lihat lainnya". */
export const NEW_HIGHLIGHT = 3;

/** Per-tool <title>/description, used by app/tools/<slug>/layout.tsx. */
export function toolMetadata(slug: string) {
  const t = TOOLS.find((x) => x.href === `/tools/${slug}`);
  if (!t) return {};
  return {
    title: t.label,
    description: t.desc,
    alternates: { canonical: `${t.href}/` },
    openGraph: {
      title: `${t.label} // CAKRA DEV`,
      description: t.desc,
      type: "website" as const,
      url: `${t.href}/`,
      images: [{ url: `/og/${slug}.png`, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image" as const },
  };
}
