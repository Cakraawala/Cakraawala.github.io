# CAKRA // DEV

Personal portfolio of **Cakra**, full stack web developer (Laravel, React, Next.js), plus a collection of **90 tools and games that run entirely in the browser**: no sign-up, no ads, no backend.

**Live:** [cakraawala.github.io](https://cakraawala.github.io) · **Tools:** [cakraawala.github.io/tools](https://cakraawala.github.io/tools/)

[![Deploy](https://github.com/Cakraawala/Cakraawala.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/Cakraawala/Cakraawala.github.io/actions/workflows/deploy.yml)

| Light | Dark |
|---|---|
| ![Home page, light mode](docs/screenshots/home.jpg) | ![Home page, dark mode](docs/screenshots/home-dark.jpg) |

---

## What is in here

The site has two parts that share one look (paper background, ink lines, maroon accent):

1. **Portfolio** (`/`): hero, tech stack with skill bars, selected projects and experience. Styled like a terminal / zine on purpose.
2. **Tools & Games** (`/tools`): small, practical utilities and party games. Same colors, but a plain and easy interface so anyone can use them.

Everything is a static site. All calculations, parsing and game logic run in the visitor's browser, so nothing typed or uploaded into a tool is sent to a server: images, PDFs and videos are processed on the device (the only exception is Internet Speed Test, which has to talk to Cloudflare's speed endpoints).

![Tools hub](docs/screenshots/tools.jpg)

---

## Highlights

### Di Balik Layar Judol (anti online-gambling simulator)

An interactive explainer of how illegal online slot sites take people's money, in four steps:

1. **Play**: a slot machine with the usual tricks: a fake "RTP LIVE 97.8%" badge, a fake winners ticker, a 100% new-member bonus and withdrawals that get rejected.
2. **Operator panel**: after playing, the page reveals the log behind every spin: bait wins for new accounts, "almost jackpot" near-misses, wins locked when the balance gets too high, bonus turnover rules.
3. **Lab**: change every operator setting and simulate **1,000 players**. With the default settings, 0% of simulated players manage to withdraw.
4. **Myths**: simulations that debunk "gacor patterns", "I've lost 10 times so I'm due", doubling your bet (Martingale) and chasing losses (gambler's ruin formula).

The engine (`lib/gambling.ts`) returns a reason for every spin and uses a seeded RNG, so a session can be replayed with different settings. Its real return is verified by tests (85% configured, 85.2% measured).

![Di Balik Layar Judol](docs/screenshots/judol.jpg)

### Undercover (party game)

A pass-the-phone word game for 3 to 10 players with **782 word pairs in 19 categories**, automatic win detection, a guess for Mr. White, a discussion timer and a scoreboard.

![Undercover setup](docs/screenshots/undercover.jpg)

### Kalkulator Gaji Bersih (take-home pay)

Monthly take-home pay after Indonesian income tax (PPh 21, progressive rates under UU HPP) and BPJS contributions, with the full yearly tax breakdown and what the employer actually pays.

![Kalkulator Gaji Bersih](docs/screenshots/gaji.jpg)

### WhatsApp Link & Template

Builds `wa.me` links with a pre-filled message, and designs WhatsApp Business message templates with a live chat preview, character-limit checks and the JSON body for the Cloud API.

![WhatsApp Link & Template](docs/screenshots/whatsapp.jpg)

### Works on phones, light or dark

Every page is responsive. Dark mode follows the device setting and can be switched from the top bar. The site can be installed as an app (PWA) and opened tools keep working offline.

| Phone (dark) | Dark mode on a tool |
|---|---|
| ![Mobile screenshots](docs/screenshots/mobile.jpg) | ![Unit Converter in dark mode](docs/screenshots/unit-dark.jpg) |

---

## All 90 tools and games

Every item opens straight in the browser, no sign-up. Player counts are shown for games.

### Everyday (13)

- [Internet Speed Test](https://cakraawala.github.io/tools/internet-speed/) - Download, upload and ping test with saved history
- [Random Picker](https://cakraawala.github.io/tools/random-picker/) - Pick names, split teams balanced by gender or skill, spin wheel, numbers, coin, dice
- [Password Generator](https://cakraawala.github.io/tools/password-generator/) - Random passwords or passphrases with a strength estimate
- [Age Calculator](https://cakraawala.github.io/tools/age-calculator/) - Exact age, birthday countdown, zodiac and Chinese zodiac
- [Calculator](https://cakraawala.github.io/tools/calculator/) - Everyday calculator with keyboard support and history
- [WhatsApp Link & Template](https://cakraawala.github.io/tools/whatsapp-link/) - wa.me links with a pre-filled message, WhatsApp Business template designer
- [QR Code & Barcode](https://cakraawala.github.io/tools/qr-code/) - QR for links, WiFi, contacts and WhatsApp, product barcodes, camera QR scanner
- [Text Toolkit](https://cakraawala.github.io/tools/text-toolkit/) - Word count, case change, sort lines, slugs and email check
- [Timer & Pomodoro](https://cakraawala.github.io/tools/timer/) - Pomodoro, countdown and stopwatch with laps and browser notifications
- [Kalkulator Kesehatan](https://cakraawala.github.io/tools/kalkulator-kesehatan/) - BMI (Indonesian or WHO cutoffs), calories, water and sleep
- [Matriks Keputusan](https://cakraawala.github.io/tools/matriks-keputusan/) - Weighted decision matrix that ranks your options
- [Bagan Turnamen](https://cakraawala.github.io/tools/bagan-turnamen/) - Knockout brackets with automatic byes, or round robin with standings
- [Papan Kanban](https://cakraawala.github.io/tools/papan-kanban/) - Kanban board with drag and drop, labels and notes, JSON export

### Images, documents & audio (3)

- [Alat Gambar](https://cakraawala.github.io/tools/alat-gambar/) - Compress, convert, crop, strip EXIF, Base64, SVG to PNG, favicons
- [Alat PDF](https://cakraawala.github.io/tools/alat-pdf/) - Images to PDF, merge, split or extract pages, PDF to images
- [Video ke MP3](https://cakraawala.github.io/tools/video-ke-mp3/) - Extract MP3 audio from MP4, MOV or WebM video in the browser

### Finance & business (9)

- [Kalkulator Cicilan](https://cakraawala.github.io/tools/loan-calculator/) - Monthly installments, compare two offers, see the effective rate
- [Split Bill Calculator](https://cakraawala.github.io/tools/split-bill/) - Split a bill per item or evenly, with tax and service
- [Kalkulator Gaji Bersih](https://cakraawala.github.io/tools/gaji-bersih/) - Take-home pay after PPh 21 and BPJS, with the yearly tax breakdown
- [Kalkulator Jualan](https://cakraawala.github.io/tools/kalkulator-jualan/) - Selling price from cost plus marketplace fees, stacked discounts, markup vs margin, break-even
- [Kalkulator Iklan Meta](https://cakraawala.github.io/tools/kalkulator-iklan/) - Read CPM, CTR, CPC, CPA and ROAS, budget for a sales target, break-even ROAS
- [Kalkulator Tabungan & Investasi](https://cakraawala.github.io/tools/kalkulator-tabungan/) - Compound interest, savings goals, emergency fund, inflation, DCA
- [Kalkulator THR](https://cakraawala.github.io/tools/kalkulator-thr/) - Full or prorated holiday bonus (THR) for one or many employees
- [Terbilang & Kuitansi](https://cakraawala.github.io/tools/terbilang/) - Numbers to Indonesian words, plus a PDF receipt (kuitansi)
- [Invoice](https://cakraawala.github.io/tools/invoice/) - PDF invoices with logo, items, discount, VAT, down payment and amount in words

### Converters (5)

- [Color Picker](https://cakraawala.github.io/tools/color-picker/) - HEX, RGB, HSL, WCAG contrast check and palettes
- [Unit Converter](https://cakraawala.github.io/tools/unit-converter/) - Length, area, volume, weight, temperature and speed
- [Timezone Converter](https://cakraawala.github.io/tools/timezone/) - Compare times across cities to plan meetings
- [Timestamp Converter](https://cakraawala.github.io/tools/timestamp/) - Unix timestamp to date and back
- [File Size Converter](https://cakraawala.github.io/tools/file-size/) - KB/MB/GB (1000 or 1024) plus download time estimate

### Developer (15)

- [UUID Generator](https://cakraawala.github.io/tools/uuid-generator/) - UUID v4 and v7, one or in bulk
- [Fake Data Generator](https://cakraawala.github.io/tools/fake-data/) - Indonesian dummy data for testing, export to CSV/JSON/SQL
- [JSON Formatter](https://cakraawala.github.io/tools/json-formatter/) - Format and validate JSON, tree view, TypeScript types
- [Hash Generator](https://cakraawala.github.io/tools/hash-generator/) - SHA and HMAC for text or files, checksum compare
- [Base Converter](https://cakraawala.github.io/tools/base-converter/) - Binary, octal, decimal, hex with arbitrarily large numbers
- [URL Encoder / Decoder](https://cakraawala.github.io/tools/url-encoder/) - URL and Base64 encode/decode, query string viewer
- [JWT Decoder](https://cakraawala.github.io/tools/jwt-decoder/) - Read a JWT, check expiry, verify HS256 signatures
- [CSV Analyzer](https://cakraawala.github.io/tools/csv-analyzer/) - Open a CSV, per-column stats, sort, group and export
- [Diff Checker](https://cakraawala.github.io/tools/diff-checker/) - Compare two texts or JSON, changed lines and words highlighted
- [Webhook Inspector](https://cakraawala.github.io/tools/webhook-inspector/) - Paste a WhatsApp, Meta or payment webhook and copy field paths
- [Referensi Developer](https://cakraawala.github.io/tools/referensi-dev/) - Searchable HTTP status codes, headers and MIME types
- [Regex Tester & Explainer](https://cakraawala.github.io/tools/regex-tester/) - Test regex with match and group highlighting, replace, plain-language explanation
- [Meta Tag & OG Previewer](https://cakraawala.github.io/tools/meta-tag/) - Preview links on Google, WhatsApp, Facebook and X, then copy the tags
- [Konverter Data](https://cakraawala.github.io/tools/konverter-data/) - CSV and JSON, Markdown and HTML both ways, Excel paste to Markdown table
- [Editor Diagram](https://cakraawala.github.io/tools/editor-diagram/) - Live Mermaid editor: flowchart, ERD, sequence, gantt, mind map, export SVG/PNG

### Anti-gambling education (1)

- [Di Balik Layar Judol](https://cakraawala.github.io/tools/judol-exposed/) - Slot machine simulator that reveals the operator settings behind every spin

### Games (44)

#### Party games, one phone for the whole group (25)

Pass the phone around or put it in the middle. Player names are typed once and shared across games.

- [Truth or Dare](https://cakraawala.github.io/tools/truth-or-dare/) - 300 Truth or Dare cards with automatic turns _(2+ players)_
- [Undercover](https://cakraawala.github.io/tools/undercover/) - Find the impostor word game, 782 word pairs _(3-10 players)_
- [Siapa Mata-mata](https://cakraawala.github.io/tools/siapa-mata-mata/) - Spy game with 70 locations: one player does not know where you are _(3-12 players)_
- [Would You Rather](https://cakraawala.github.io/tools/would-you-rather/) - 325 dilemmas in 11 categories, everyone votes _(2+ players)_
- [Random Question](https://cakraawala.github.io/tools/random-question/) - 420 questions in 14 categories, from icebreakers to deep talk _(2+ players)_
- [Aku Belum Pernah](https://cakraawala.github.io/tools/aku-belum-pernah/) - Never Have I Ever, 227 cards in 3 levels with optional lives _(3+ players)_
- [Siapa Paling](https://cakraawala.github.io/tools/siapa-paling/) - Most Likely To, 200 questions with secret votes _(3-12 players)_
- [Bom Waktu](https://cakraawala.github.io/tools/bom-waktu/) - Pass the phone and answer before the hidden timer explodes, 119 topics _(3+ players)_
- [Ikuti Pola](https://cakraawala.github.io/tools/ikuti-pola/) - Memorize a growing color sequence, solo or 2-8 players taking turns _(1-8 players)_
- [Kata Terlarang](https://cakraawala.github.io/tools/kata-terlarang/) - Describe the word without saying 5 forbidden words, 200+ cards _(4+ players)_
- [Tebak Gaya](https://cakraawala.github.io/tools/tebak-gaya/) - Phone on your forehead, friends act it out, tilt to score _(2+ players)_
- [Manusia Serigala](https://cakraawala.github.io/tools/manusia-serigala/) - Werewolf moderator app: roles, night and day, witch and prince roles _(6-15 players)_
- [Percaya atau Khianat](https://cakraawala.github.io/tools/percaya-khianat/) - Trust or betray: random pairs, secret choice, dilemma scoring _(3-12 players)_
- [Adu Debat](https://cakraawala.github.io/tools/adu-debat/) - Random topic, pro vs con speakers on a timer, judges vote _(3-15 players)_
- [Tiga dalam Lima Detik](https://cakraawala.github.io/tools/lima-detik/) - Name three things before 5 seconds run out, 100+ prompts _(2-15 players)_
- [Ranking Buta](https://cakraawala.github.io/tools/ranking-buta/) - Rank five items as they appear one by one, no changing _(1-15 players)_
- [Lanjutkan Kalimat](https://cakraawala.github.io/tools/lanjutkan-kalimat/) - Finish funny sentences secretly, answers read anonymously, then vote _(3-12 players)_
- [Cerita Sambung](https://cakraawala.github.io/tools/cerita-sambung/) - Build a story one word or sentence per turn, read it at the end _(2-15 players)_
- [Dua Jujur Satu Bohong](https://cakraawala.github.io/tools/dua-jujur/) - Two truths and a lie with secret guesses and scoring _(3-12 players)_
- [Misi Rahasia](https://cakraawala.github.io/tools/misi-rahasia/) - Everyone gets a secret mission to sneak into the conversation _(3-15 players)_
- [Tebak Gambar](https://cakraawala.github.io/tools/tebak-gambar/) - Draw the secret word on the phone, others guess before time runs out _(3-15 players)_
- [Gambar Berantai](https://cakraawala.github.io/tools/gambar-berantai/) - Write, draw, guess, draw again: watch the sentence change _(3-15 players)_
- [Pelukis Gadungan](https://cakraawala.github.io/tools/pelukis-gadungan/) - Everyone draws one stroke at a time, one fake artist does not know the word _(4-8 players)_
- [Dadu Bohong](https://cakraawala.github.io/tools/dadu-bohong/) - Liar's dice for 2-6 players with pass-the-phone dice checks _(2-6 players)_
- [Tebak Emoji](https://cakraawala.github.io/tools/tebak-emoji/) - Guess films, proverbs, food and places from emoji, 169 puzzles _(2-15 players)_

#### Duels and split-screen (9)

Two to four people on one screen, or one player against the computer.

- [Hitung Cepat](https://cakraawala.github.io/tools/hitung-cepat/) - Mental math sprint for 60 seconds, or a two-player duel _(1-2 players)_
- [Empat Berderet](https://cakraawala.github.io/tools/empat-berderet/) - Connect four in a row against a 3-level computer or a friend _(1-2 players)_
- [Congklak](https://cakraawala.github.io/tools/congklak/) - Traditional Indonesian seed game vs computer or a friend _(1-2 players)_
- [Ular Tangga](https://cakraawala.github.io/tools/ular-tangga/) - Snakes and ladders for 1-4 players, computer can join _(1-4 players)_
- [Adu Tap](https://cakraawala.github.io/tools/adu-tap/) - 2-4 players share one screen and tap their zone as fast as possible _(2-4 players)_
- [Warna Menipu](https://cakraawala.github.io/tools/warna-menipu/) - Pick the ink color, not the word. Solo or split-screen duel _(1-2 players)_
- [Ubin Hitam](https://cakraawala.github.io/tools/ubin-hitam/) - Tap only the black tiles, solo record or split-screen duel _(1-2 players)_
- [Adu Pingpong](https://cakraawala.github.io/tools/adu-pingpong/) - Ping-pong on a phone vs a 3-level computer or a friend _(1-2 players)_
- [Hoki Meja](https://cakraawala.github.io/tools/hoki-meja/) - Air hockey for two on one screen _(2 players)_

#### Solo and brain games (10)

Puzzles and daily challenges with records saved in the browser.

- [Typing Speed Test](https://cakraawala.github.io/tools/typing-speed/) - WPM and accuracy test in Indonesian or English _(1 player)_
- [Memory Card Game](https://cakraawala.github.io/tools/memory-card/) - Flip two cards to find pairs, four levels, best moves and time _(1 player)_
- [Mini Puzzle](https://cakraawala.github.io/tools/mini-puzzle/) - Sliding puzzle 3x3 to 5x5 with numbers or your own photo _(1 player)_
- [Tebak Provinsi](https://cakraawala.github.io/tools/tebak-provinsi/) - Guess capitals and signature foods of Indonesia's 38 provinces _(1 player)_
- [Susun Kata](https://cakraawala.github.io/tools/susun-kata/) - Unscramble 292 words with category and letter hints _(1 player)_
- [Tes Waktu Reaksi](https://cakraawala.github.io/tools/tes-reaksi/) - Tap when the screen turns green, average of 5 tries _(1 player)_
- [Kuis Harian](https://cakraawala.github.io/tools/kuis-harian/) - 10 daily general-knowledge questions about Indonesia _(1 player)_
- [Tebak Kata Harian](https://cakraawala.github.io/tools/tebak-kata/) - Guess the daily 5-letter word from two number clues _(1 player)_
- [Sudoku](https://cakraawala.github.io/tools/sudoku/) - Random puzzles in 4 levels, always one solution, notes and hints _(1 player)_
- [Sapu Ranjau](https://cakraawala.github.io/tools/sapu-ranjau/) - Minesweeper-style board, safe first click, flag mode for phones _(1 player)_

Results from several tools and games can be shared as an image card straight to WhatsApp or Instagram.

---

## Tech stack

| Area | Choice |
|---|---|
| Framework | Next.js 15 (App Router, `output: "export"`), React 19, TypeScript |
| Styling | Tailwind CSS 3 with a CSS-variable palette (one set of classes for light and dark) |
| Fonts | Space Grotesk, JetBrains Mono via `next/font` |
| Icons | lucide-react |
| Tests | Vitest (377 tests) |
| Hosting | GitHub Pages, deployed by GitHub Actions |
| In-browser libraries | pdf-lib, pdfjs-dist, qrcode, JsBarcode, jsQR, lamejs (MP3), Mermaid. Each is loaded only on the page that needs it |
| Extras | Web manifest + service worker (offline), sitemap, robots, per-tool Open Graph images |

No backend, no database, no tracking.

## Engineering notes

- **Logic is separated from UI.** Money math, parsers and game rules live in `__apps/lib/` as plain functions (loan, PPh 21, invoice totals, tournament brackets, CSV, units, game rules, gambling engine, ...). Pages only render them.
- **Tests guard the numbers.** `__apps/tests/` covers loan and tax formulas, split-bill totals, the CSV parser, unit conversions, game rules and dataset integrity (every tool has a page, metadata and a share image; no duplicate word pairs). CI runs lint and tests before every build, so a broken formula never reaches the live site.
- **One registry.** `__apps/data/tools.ts` drives the hub, page titles, descriptions, sitemap and share images.
- **Accessible by default.** Lighthouse (local, mobile simulation) scores 100 for accessibility, best practices and SEO on the pages checked.

## Project structure

```
.
├── __apps/                 Next.js source
│   ├── app/                routes: / (portfolio), /tools/<slug>
│   ├── components/         Navbar, Footer, ToolLayout, theme toggle, home sections
│   ├── data/               tools registry, profile content, game datasets
│   ├── lib/                pure logic (tested)
│   ├── public/             images, icons, share images, JSON datasets, service worker
│   ├── scripts/            gen-assets.py (share images + app icons)
│   └── tests/              Vitest suites
├── docs/screenshots/       images used in this README
└── .github/workflows/      deploy to GitHub Pages
```

## Run locally

Requires Node.js 20 or newer.

```bash
cd __apps
npm install
npm run dev      # http://localhost:3000
npm test         # run the test suite
npm run build    # static export to __apps/out
```

After adding or renaming a tool, regenerate the share images and icons (needs Python with Pillow):

```bash
python scripts/gen-assets.py
```

## Contact

- Website: [cakraawala.github.io](https://cakraawala.github.io)
- LinkedIn: [linkedin.com/in/cakra-205ab8275](https://www.linkedin.com/in/cakra-205ab8275)
- GitHub: [@Cakraawala](https://github.com/Cakraawala)
