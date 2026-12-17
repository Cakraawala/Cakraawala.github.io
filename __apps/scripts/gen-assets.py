"""
Generate static share images (Open Graph) and PWA icons.

Run from __apps/ after adding or renaming a tool:
    python scripts/gen-assets.py

Reads tool names/descriptions from data/tools.ts, writes:
    public/og/home.png, public/og/tools.png, public/og/<slug>.png   (1200x630)
    public/icons/icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
Needs Pillow. Uses Windows fonts when available, otherwise Pillow's default font.
"""
import os
import re
import textwrap

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAPER = (246, 245, 240)
GRID = (229, 228, 222)
INK = (17, 17, 17)
MUTED = (85, 85, 85)
MAROON = (139, 30, 30)

FONT_DIRS = ["C:/Windows/Fonts", "/usr/share/fonts/truetype/dejavu", "/Library/Fonts"]


def font(names, size):
    for d in FONT_DIRS:
        for n in names:
            p = os.path.join(d, n)
            if os.path.exists(p):
                return ImageFont.truetype(p, size)
    return ImageFont.load_default(size=size)


BOLD = lambda s: font(["segoeuib.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf"], s)
REG = lambda s: font(["segoeui.ttf", "arial.ttf", "DejaVuSans.ttf"], s)
MONO = lambda s: font(["consolab.ttf", "consola.ttf", "DejaVuSansMono.ttf"], s)


def read_tools():
    src = open(os.path.join(ROOT, "data", "tools.ts"), encoding="utf-8").read()
    pat = re.compile(r'label: "([^"]+)",\s*desc: "([^"]+)",\s*icon: \w+,\s*href: "/tools/([a-z0-9-]+)",\s*group: "\w+",\s*(?:addedAt: "[\d-]+",\s*)?(?:audience: \d,\s*)?status: "(\w+)"')
    return [(slug, label, desc) for label, desc, slug, status in pat.findall(src) if status == "ready"]


def canvas():
    img = Image.new("RGB", (1200, 630), PAPER)
    d = ImageDraw.Draw(img)
    for x in range(0, 1200, 30):
        d.line([(x, 0), (x, 630)], fill=GRID, width=1)
    for y in range(0, 630, 30):
        d.line([(0, y), (1200, y)], fill=GRID, width=1)
    d.rectangle([40, 40, 1160, 590], outline=INK, width=3)
    return img, d


def og(path, kicker, title, desc, footer):
    img, d = canvas()
    d.text((80, 80), kicker, font=MONO(26), fill=MAROON)
    size = 84 if len(title) <= 18 else 68 if len(title) <= 26 else 56
    y = 130
    for line in textwrap.wrap(title, width=22 if size == 84 else 28 if size == 68 else 34):
        d.text((80, y), line, font=BOLD(size), fill=INK)
        y += int(size * 1.15)
    y += 20
    for line in textwrap.wrap(desc, width=58)[:3]:
        d.text((80, y), line, font=REG(34), fill=MUTED)
        y += 46
    d.rectangle([80, 520, 160, 526], fill=MAROON)
    d.text((80, 538), footer, font=MONO(24), fill=INK)
    d.text((1120, 538), "CAKRA // DEV", font=MONO(24), fill=INK, anchor="ra")
    img.save(path, optimize=True)


def icon(path, size, maskable=False):
    img = Image.new("RGB", (size, size), INK if maskable else PAPER)
    d = ImageDraw.Draw(img)
    pad = 0 if maskable else int(size * 0.06)
    d.rounded_rectangle([pad, pad, size - pad - 1, size - pad - 1], radius=int(size * 0.18), fill=INK)
    f = MONO(int(size * (0.34 if maskable else 0.4)))
    d.text((size / 2, size / 2), "C//", font=f, fill=PAPER, anchor="mm")
    bar_w = int(size * 0.28)
    d.rectangle([size / 2 - bar_w / 2, size * 0.7, size / 2 + bar_w / 2, size * 0.7 + max(2, size * 0.03)], fill=MAROON)
    img.save(path, optimize=True)


def main():
    og_dir = os.path.join(ROOT, "public", "og")
    icon_dir = os.path.join(ROOT, "public", "icons")
    os.makedirs(og_dir, exist_ok=True)
    os.makedirs(icon_dir, exist_ok=True)

    tools = read_tools()
    og(os.path.join(og_dir, "home.png"), "// FULL STACK WEB DEVELOPER", "Engineering Systems & Web Architecture",
       "Portfolio Cakra: Laravel, React, Next.js, plus tools & games yang jalan di browser.", "cakraawala.github.io")
    og(os.path.join(og_dir, "tools.png"), "// TOOLS & GAMES", "Tools & Games",
       f"{len(tools)} alat kecil yang langsung jalan di browser. Tidak perlu daftar, tidak ada iklan.", "cakraawala.github.io/tools")
    for slug, label, desc in tools:
        og(os.path.join(og_dir, f"{slug}.png"), "// TOOLS", label, desc, f"cakraawala.github.io/tools/{slug}")

    icon(os.path.join(icon_dir, "icon-192.png"), 192)
    icon(os.path.join(icon_dir, "icon-512.png"), 512)
    icon(os.path.join(icon_dir, "icon-maskable-512.png"), 512, maskable=True)
    icon(os.path.join(icon_dir, "apple-touch-icon.png"), 180, maskable=True)
    print(f"generated {len(tools) + 2} OG images and 4 icons")


if __name__ == "__main__":
    main()
