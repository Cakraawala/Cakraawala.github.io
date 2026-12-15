/**
 * Content for the home page (stack, projects, experience, socials).
 * Edit this file to update the portfolio; the components only render it.
 */

export const PROFILE = {
  handle: "CAKRA // DEV",
  name: "Cakra",
  role: "Full Stack Web Developer",
  location: "Indonesia",
  focus: "Full Stack Web",
  currentRole: "Fullstack Dev @ IT Solutions",
  activeSince: 2022,
  email: "anggercakrawala@gmail.com",
};

export const SOCIALS = [
  { label: "GitHub", href: "https://github.com/Cakraawala" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/cakra-205ab8275" },
  { label: "Instagram", href: "https://www.instagram.com/cakra.dev" },
  { label: "Email", href: `mailto:${PROFILE.email}` },
];

/* ── 01 Stack ──────────────────────────────────────────────────────────────
   `level` = self-rated 0-100, rendered as a bar. Skills without a level are
   rendered as tags (add a level later to turn them into a bar). */

export interface Skill {
  name: string;
  level?: number;
  note?: string; // e.g. "learning"
}

export interface StackModule {
  id: string;
  title: string;
  summary: string;
  skills: Skill[];
}

export const STACK: StackModule[] = [
  {
    id: "SYS.01",
    title: "Backend & API",
    summary: "Desain API, auth, dan skema data untuk aplikasi bisnis.",
    skills: [
      { name: "Laravel", level: 90 },
      { name: "PHP", level: 90 },
      { name: "REST API", level: 85 },
      { name: "MySQL", level: 85 },
      { name: "MongoDB", level: 80 },
    ],
  },
  {
    id: "SYS.02",
    title: "Frontend & Mobile",
    summary: "UI responsif, animasi fungsional, static export.",
    skills: [
      { name: "Tailwind CSS", level: 87 },
      { name: "React / Next.js", level: 80 },
      { name: "TypeScript", level: 75 },
      { name: "Flutter", level: 60 },
    ],
  },
  {
    id: "SYS.03",
    title: "Data & Analytics",
    summary: "Olah data, query, dan dashboard untuk kebutuhan analisis.",
    skills: [
      { name: "Python", level: 75 },
      { name: "SQL" },
      { name: "Data Dashboard" },
      { name: "Data Analysis" },
    ],
  },
  {
    id: "SYS.04",
    title: "Cloud & Integration",
    summary: "Setup Meta Business sampai onboarding & ads, integrasi WhatsApp Business API, serta deploy dan maintenance di Azure.",
    skills: [
      { name: "Meta Business Manager", note: "setup & onboarding" },
      { name: "Meta Developer Apps" },
      { name: "Meta Ads" },
      { name: "WhatsApp Business API", note: "Cloud API & webhook" },
      { name: "Azure App Service", note: "deploy & maintenance" },
      { name: "DevOps / CI-CD" },
    ],
  },
  {
    id: "SYS.05",
    title: "Tools / Environment",
    summary: "Versioning, CI/CD, dan deploy otomatis.",
    skills: [
      { name: "Git / GitHub", level: 90 },
      { name: "GitHub Actions" },
      { name: "GitHub Pages" },
      { name: "Laragon" },
      { name: "Docker", note: "learning" },
    ],
  },
];

/* ── 02 Selected tools (real client projects come later) ───────────────────────────────────────────────────────────── */

export interface Project {
  name: string;
  category: string;
  year: number;
  desc: string;
  arch: string[];
  links: { label: string; href: string }[];
}

const REPO = "https://github.com/Cakraawala/Cakraawala.github.io";

export const PROJECTS: Project[] = [
  {
    name: "Di Balik Layar Judol",
    category: "Edu / Simulation · Probability",
    year: 2026,
    desc: "Main slot simulasi, lalu buka panel bandar yang mengatur tiap spin. Semua setting bisa diubah dan diuji ke 1.000 pemain.",
    arch: ["Engine dengan alasan per spin + RNG ber-seed (sesi bisa di-replay)", "Monte Carlo 1.000 pemain, dijalankan bertahap agar UI tetap responsif", "Gambler's ruin & simulasi Martingale untuk membongkar mitos"],
    links: [
      { label: "Buka tool", href: "/tools/judol-exposed/" },
      { label: "Lihat kode", href: `${REPO}/tree/master/__apps/app/tools/judol-exposed` },
    ],
  },
  {
    name: "Undercover",
    category: "Party Game / React · JSON Dataset",
    year: 2026,
    desc: "Game tebak penyusup untuk 3-10 orang dengan 782 pasangan kata dalam 19 kategori.",
    arch: ["Cek menang otomatis + tebakan Mr. White", "Kategori dataset dirapikan jadi 19 grup", "Papan skor & timer diskusi tersimpan di browser"],
    links: [
      { label: "Buka tool", href: "/tools/undercover/" },
      { label: "Lihat kode", href: `${REPO}/tree/master/__apps/app/tools/undercover` },
    ],
  },
  {
    name: "Kalkulator Gaji Bersih",
    category: "Finance / Tax Logic",
    year: 2026,
    desc: "Gaji bersih setelah PPh 21 (tarif progresif UU HPP) dan BPJS, dengan rincian pajak setahun.",
    arch: ["Bruto termasuk premi JKK, JKM, BPJS Kesehatan bagian kantor", "Biaya jabatan, iuran pensiun, PTKP sesuai status", "Rumus terpisah di lib/ dan diuji otomatis"],
    links: [
      { label: "Buka tool", href: "/tools/gaji-bersih/" },
      { label: "Lihat kode", href: `${REPO}/tree/master/__apps/app/tools/gaji-bersih` },
    ],
  },
  {
    name: "CSV Analyzer",
    category: "Data / Parsing · Statistics",
    year: 2026,
    desc: "Buka file CSV di browser, lihat statistik tiap kolom, urutkan, kelompokkan, dan ekspor.",
    arch: ["Parser RFC 4180 sendiri + deteksi pemisah otomatis", "Deteksi tipe kolom, histogram, group by ala pivot", "Format angka Indonesia (1.234,5) dipahami"],
    links: [
      { label: "Buka tool", href: "/tools/csv-analyzer/" },
      { label: "Lihat kode", href: `${REPO}/tree/master/__apps/app/tools/csv-analyzer` },
    ],
  },
  {
    name: "WhatsApp Link & Template",
    category: "Integration / WhatsApp Business API",
    year: 2026,
    desc: "Link wa.me dengan pesan otomatis, dan perancang template WhatsApp Business lengkap dengan preview.",
    arch: ["Validasi batas karakter & variabel template", "Output JSON siap kirim ke Cloud API", "Normalisasi nomor 08xx ke 628xx"],
    links: [
      { label: "Buka tool", href: "/tools/whatsapp-link/" },
      { label: "Lihat kode", href: `${REPO}/tree/master/__apps/app/tools/whatsapp-link` },
    ],
  },
  {
    name: "Split Bill",
    category: "Finance / Everyday",
    year: 2026,
    desc: "Bagi tagihan per item atau rata, dengan PPN, service, diskon, dan ongkir yang dibagi proporsional.",
    arch: ["Centang siapa ikut makan apa", "PPN dihitung dari subtotal + service", "Kirim hasil langsung ke WhatsApp"],
    links: [
      { label: "Buka tool", href: "/tools/split-bill/" },
      { label: "Lihat kode", href: `${REPO}/tree/master/__apps/app/tools/split-bill` },
    ],
  },
  {
    name: "Kalkulator Cicilan",
    category: "Finance / Loan Math",
    year: 2026,
    desc: "Simulasi cicilan anuitas atau flat, bandingkan dua penawaran, dan lihat bunga efektif sebenarnya.",
    arch: ["Bunga flat dikonversi ke efektif (bisection)", "Simulasi pelunasan dipercepat", "Ekspor jadwal angsuran ke CSV"],
    links: [
      { label: "Buka tool", href: "/tools/loan-calculator/" },
      { label: "Lihat kode", href: `${REPO}/tree/master/__apps/app/tools/loan-calculator` },
    ],
  },
  {
    name: "Typing Speed Test",
    category: "Skill Game / Real-time Input",
    year: 2026,
    desc: "Tes WPM dan akurasi bahasa Indonesia atau Inggris, dengan rekor dan grafik per detik.",
    arch: ["Status per karakter, highlight live", "Rekor per bahasa & durasi", "Hasil bisa dibagikan sebagai gambar"],
    links: [
      { label: "Buka tool", href: "/tools/typing-speed/" },
      { label: "Lihat kode", href: `${REPO}/tree/master/__apps/app/tools/typing-speed` },
    ],
  },
];

/* ── 03 Experience ─────────────────────────────────────────────────────── */

export interface ExperienceItem {
  type: "work" | "edu";
  role: string;
  org: string;
  period: string;
  desc: string;
  tags: string[];
}

export const EXPERIENCE: ExperienceItem[] = [
  {
    type: "work",
    role: "Fullstack Developer",
    org: "IT Solutions",
    period: "2025 - Now",
    desc: "Mengembangkan dan memelihara aplikasi web fullstack dengan Laravel, React, dan Next.js. Membangun API yang scalable, integrasi frontend, dan optimasi performa sistem.",
    tags: ["Laravel", "React", "Next.js", "API Development"],
  },
  {
    type: "work",
    role: "Junior Web Developer",
    org: "IT Solutions",
    period: "2023 - 2025",
    desc: "Pengembangan aplikasi web dengan Laravel dan teknologi frontend modern: implementasi fitur, bug fixing, dan peningkatan performa dalam tim.",
    tags: ["Laravel", "PHP", "MySQL", "JavaScript"],
  },
  {
    type: "work",
    role: "Backend Developer Intern",
    org: "PT Manajemen Dewarangga",
    period: "Jan - Apr 2022",
    desc: "Magang sebagai backend developer: membangun fitur dengan Laravel, belajar workflow tim, version control, dan code review.",
    tags: ["Laravel", "Git", "PHP", "CSS"],
  },
  {
    type: "edu",
    role: "Siswa Rekayasa Perangkat Lunak (RPL)",
    org: "SMK Bina Mandiri Multimedia",
    period: "2020 - 2023",
    desc: "Dasar rekayasa perangkat lunak: pemrograman, algoritma, dan basis data, lewat project praktik dan kolaborasi.",
    tags: ["Programming", "Algorithms", "Database"],
  },
];
