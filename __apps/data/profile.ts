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

/* ── 02 Work ───────────────────────────────────────────────────────────── */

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
    name: "Tools Hub",
    category: "Web App / Next.js · React",
    year: 2026,
    desc: "Kumpulan tool dan minigame yang berjalan 100% di browser: converter, generator, dev tools, kalkulator keuangan.",
    arch: [
      "Registry terpusat - filter kategori, tag & search",
      "Static export, tanpa backend",
      "Web Crypto API untuk hash, UUID & password",
    ],
    links: [
      { label: "Live", href: "/tools/" },
      { label: "GitHub", href: REPO },
    ],
  },
  {
    name: "Undercover",
    category: "Party Game / React · JSON Dataset",
    year: 2026,
    desc: "Game deduksi sosial pass-and-play: Civilian, Undercover, dan Mr. White dengan 500 pasangan kata.",
    arch: [
      "State machine: setup - card pick - playing",
      "Validasi kuota peran (maks. setengah pemain)",
      "sessionStorage agar kata tidak berulang",
    ],
    links: [{ label: "Live", href: "/tools/undercover/" }],
  },
  {
    name: "Truth or Dare",
    category: "Party Game / Bilingual Dataset",
    year: 2026,
    desc: "300 kartu Truth & Dare dalam Bahasa Indonesia dan Inggris, dengan filter level dan riwayat kartu.",
    arch: [
      "Dataset JSON statis, di-fetch client-side",
      "Pool tanpa pengulangan sampai kartu habis",
      "Filter mode & level secara live",
    ],
    links: [{ label: "Live", href: "/tools/truth-or-dare/" }],
  },
  {
    name: "Di Balik Layar Judol",
    category: "Edu / Simulation · Probability",
    year: 2026,
    desc: "Main slot simulasi, lalu buka panel bandar yang mengatur tiap spin. Semua setting bisa diubah dan diuji ke 1.000 pemain.",
    arch: [
      "Engine dengan alasan per spin + RNG ber-seed (sesi bisa di-replay)",
      "Monte Carlo 1.000 pemain, dijalankan bertahap agar UI tetap responsif",
      "Gambler's ruin & simulasi Martingale untuk membongkar mitos",
    ],
    links: [{ label: "Live", href: "/tools/judol-exposed/" }],
  },
  {
    name: "Typing Speed Test",
    category: "Skill Game / Real-time Input",
    year: 2026,
    desc: "Tes kecepatan mengetik dengan WPM, akurasi, dan grade - Bahasa Indonesia, Inggris, atau campur.",
    arch: [
      "Status per karakter, highlight live",
      "Daftar kata di-top-up otomatis, tidak pernah habis",
      "Countdown, timer, dan grade S-D",
    ],
    links: [{ label: "Live", href: "/tools/typing-speed/" }],
  },
  {
    name: "Internet Speed Test",
    category: "Utility / Network",
    year: 2026,
    desc: "Ukur latency, jitter, download, dan upload langsung dari browser lewat edge Cloudflare.",
    arch: [
      "Trimmed mean untuk latency & jitter",
      "Payload bertahap 100KB - 10MB",
      "AbortController untuk membatalkan tes",
    ],
    links: [{ label: "Live", href: "/tools/internet-speed/" }],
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
