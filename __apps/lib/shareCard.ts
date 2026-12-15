/**
 * Draw a result card (1080x1350, fits WhatsApp/Instagram feed and story) on a canvas,
 * then share it through the native share sheet, or download it when sharing files isn't supported.
 */

export interface ShareCard {
  /** small line on top, e.g. "Typing Speed Test" */
  kicker: string;
  /** big headline, e.g. "87 WPM" */
  headline: string;
  /** line under the headline */
  sub?: string;
  /** label/value rows */
  rows?: [string, string][];
  /** tool path for the footer, e.g. "/tools/typing-speed" */
  path: string;
  /** accent for the headline */
  tone?: "ink" | "maroon" | "term";
}

const W = 1080;
const H = 1350;
const C = { paper: "#F6F5F0", grid: "#E5E4DE", ink: "#111111", muted: "#555555", maroon: "#8B1E1E", term: "#1E5631", line: "#D6D5CE" };

function family(varName: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return v ? `${v}, ${fallback}` : fallback;
}

/** Shrink the font until `text` fits in `max` px. */
function fit(ctx: CanvasRenderingContext2D, text: string, weight: string, start: number, max: number, fam: string) {
  let size = start;
  do {
    ctx.font = `${weight} ${size}px ${fam}`;
    size -= 4;
  } while (ctx.measureText(text).width > max && size > 24);
  return size + 4;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > max && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

export async function renderShareCard(card: ShareCard): Promise<Blob> {
  if (document.fonts?.ready) await document.fonts.ready;
  const sans = family("--font-sans", "system-ui, sans-serif");
  const mono = family("--font-mono", "ui-monospace, monospace");
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // paper + grid
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = C.grid;
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(W, y + 0.5);
    ctx.stroke();
  }
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 4;
  ctx.strokeRect(60, 60, W - 120, H - 120);

  const left = 120;
  const max = W - 240;
  let y = 190;

  ctx.fillStyle = C.ink;
  ctx.font = `700 28px ${mono}`;
  ctx.textAlign = "right";
  ctx.fillText("CAKRA // DEV", W - 120, y);
  ctx.textAlign = "left";
  ctx.fillStyle = C.maroon;
  ctx.font = `700 ${fit(ctx, card.kicker.toUpperCase(), "700", 34, max - 300, mono)}px ${mono}`;
  ctx.fillText(card.kicker.toUpperCase(), left, y);
  y += 60;

  const tone = card.tone === "maroon" ? C.maroon : card.tone === "term" ? C.term : C.ink;
  const size = fit(ctx, card.headline, "700", 170, max, sans);
  ctx.fillStyle = tone;
  ctx.font = `700 ${size}px ${sans}`;
  y += size;
  ctx.fillText(card.headline, left, y);
  y += 40;

  if (card.sub) {
    ctx.fillStyle = C.muted;
    ctx.font = `400 44px ${sans}`;
    for (const l of wrap(ctx, card.sub, max).slice(0, 3)) {
      y += 58;
      ctx.fillText(l, left, y);
    }
  }

  if (card.rows?.length) {
    y += 70;
    ctx.fillStyle = C.ink;
    ctx.fillRect(left, y, max, 3);
    for (const [k, v] of card.rows.slice(0, 6)) {
      y += 82;
      ctx.fillStyle = C.muted;
      ctx.font = `400 38px ${sans}`;
      ctx.fillText(k, left, y);
      ctx.fillStyle = C.ink;
      ctx.font = `700 ${fit(ctx, v, "700", 44, max / 2, sans)}px ${sans}`;
      ctx.textAlign = "right";
      ctx.fillText(v, left + max, y);
      ctx.textAlign = "left";
      ctx.fillStyle = C.line;
      ctx.fillRect(left, y + 28, max, 2);
    }
  }

  // footer
  ctx.fillStyle = C.maroon;
  ctx.fillRect(left, H - 200, 110, 8);
  ctx.fillStyle = C.ink;
  const footer = `cakraawala.github.io${card.path}`;
  ctx.font = `700 ${fit(ctx, footer, "700", 32, max, mono)}px ${mono}`;
  ctx.fillText(footer, left, H - 140);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("canvas"))), "image/png"));
}

/** Returns "shared" | "downloaded" | "cancelled". */
export async function shareCard(card: ShareCard, filename: string, text?: string) {
  const blob = await renderShareCard(card);
  const file = new File([blob], `${filename}.png`, { type: "image/png" });
  const url = `https://cakraawala.github.io${card.path}/`;
  if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: text ? `${text}\n${url}` : url });
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "cancelled";
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return "downloaded";
}
