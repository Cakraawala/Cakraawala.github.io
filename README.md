# CAKRA // DEV

Personal portfolio of **Cakra**, full stack web developer (Laravel, React, Next.js), plus a collection of **29 tools and games that run entirely in the browser**: no sign-up, no ads, no backend.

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

Everything is a static site. All calculations, parsing and game logic run in the visitor's browser, so nothing typed into a tool is sent to a server (the only exception is Internet Speed Test, which has to talk to Cloudflare's speed endpoints).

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

## All tools

| Group | Tools |
|---|---|
| Everyday | Internet Speed Test, Random Picker (balanced teams), Password Generator (passphrase + entropy), Age Calculator (with Chinese zodiac by lunar year), Calculator, WhatsApp Link & Template |
| Finance | Kalkulator Gaji Bersih, Kalkulator Cicilan (compare two loans, effective rate of flat interest), Split Bill (per item, tax and service) |
| Games | Undercover, Siapa Mata-mata (spy game, 30 locations), Truth or Dare (300 cards), Would You Rather, Random Question, Typing Speed Test |
| Anti-gambling | Di Balik Layar Judol |
| Converters | Unit Converter (length, area, volume, weight, temperature, speed), Timezone (meeting planner), Timestamp, File Size (SI vs IEC), Color Picker (WCAG contrast, palettes) |
| Developer | JSON Formatter (errors with line/column, tree view, TypeScript types), CSV Analyzer, Hash Generator (files, HMAC), Base Converter (BigInt), URL Encoder, JWT Decoder (HS256 verify), UUID v4/v7, Fake Data (valid-format NIK, CSV/JSON/SQL export) |

Results from several tools and games can be shared as an image card straight to WhatsApp or Instagram.

---

## Tech stack

| Area | Choice |
|---|---|
| Framework | Next.js 15 (App Router, `output: "export"`), React 19, TypeScript |
| Styling | Tailwind CSS 3 with a CSS-variable palette (one set of classes for light and dark) |
| Fonts | Space Grotesk, JetBrains Mono via `next/font` |
| Icons | lucide-react |
| Tests | Vitest (77 tests) |
| Hosting | GitHub Pages, deployed by GitHub Actions |
| Extras | Web manifest + service worker (offline), sitemap, robots, per-tool Open Graph images |

No backend, no database, no tracking.

## Engineering notes

- **Logic is separated from UI.** Money math, parsers and game rules live in `__apps/lib/` as plain functions (loan, PPh 21, split bill, CSV, units, gambling engine, ...). Pages only render them.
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
├── brain/                  internal documentation (one file per tool)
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
