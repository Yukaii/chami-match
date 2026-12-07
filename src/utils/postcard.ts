// The exhibition postcard: the swatch book's 100 squares on studio paper,
// rendered to a PNG on a canvas and shared (Web Share API) or downloaded.
// Loaded on demand (dynamic import) so it stays out of the startup bundle.
import type { BookSwatch } from "../composables/useStoryProgress";
import { portraitUrl } from "./storyArt";

export interface PostcardText {
  title: string;
  body: string;
  /** Already formatted, e.g. "42 gold stamps". */
  gold: string;
  /** Shown at the foot, e.g. "color.yukai.dev". */
  url: string;
}

const WIDTH = 1080;
const HEIGHT = 1350;
const PAPER = "#faf6ee";
const INK = "#2c2623";
const INK_SOFT = "#5c5149";
const EDGE = "#dfd4c3";
const TERRACOTTA = "#a64d2f";
const GOLD = "#c99438";
/** Relative-mode swatches have no color: an achromatic chip. */
const ACHROMATIC = "#9a9a9a";
const EMPTY = "#efe8dc";

const DISPLAY_FONT =
  '"Zen Maru Gothic", system-ui, -apple-system, "PingFang TC", "Hiragino Sans", "Microsoft JhengHei", "Noto Sans CJK TC", sans-serif';
const SANS_FONT =
  'system-ui, -apple-system, "PingFang TC", "Hiragino Sans", "Microsoft JhengHei", "Noto Sans CJK TC", sans-serif';

/** Canvas fill for a CSS color; falls back to grey if the canvas can't parse it. */
function canvasColor(ctx: CanvasRenderingContext2D, css: string): string {
  ctx.fillStyle = "#010203";
  ctx.fillStyle = css;
  return ctx.fillStyle === "#010203" ? ACHROMATIC : css;
}

/** Wrap text to at most `maxLines` lines; handles CJK (no spaces). */
function wrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const tokens = /\s/.test(text) ? text.split(/(\s+)/) : Array.from(text); // CJK: break anywhere
  const lines: string[] = [];
  let line = "";
  for (const token of tokens) {
    const next = line + token;
    if (ctx.measureText(next).width > maxWidth && line.trim()) {
      lines.push(line.trim());
      line = token.trimStart();
    } else {
      line = next;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines.slice(0, maxLines);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function star(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(cx + radius * Math.cos(angle), cy + radius * Math.sin(angle));
  }
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function renderPostcard(
  swatches: readonly BookSwatch[],
  text: PostcardText,
): Promise<Blob> {
  // The display face is self-hosted; make sure it's ready before drawing.
  const ayaUrl = portraitUrl("aya", "happy", "bust");
  const [, ayaImg] = await Promise.all([
    document.fonts.load(`700 64px ${DISPLAY_FONT}`).catch(() => {}),
    ayaUrl ? loadImage(ayaUrl) : Promise.resolve(null),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available");

  // Studio paper with a faint linen weave.
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = "rgb(92 81 73 / 0.035)";
  for (let i = 0; i < WIDTH; i += 6) ctx.fillRect(i, 0, 1, HEIGHT);
  for (let i = 0; i < HEIGHT; i += 6) ctx.fillRect(0, i, WIDTH, 1);
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 4;
  roundRect(ctx, 28, 28, WIDTH - 56, HEIGHT - 56, 36);
  ctx.stroke();

  // Three studio chips, then the title.
  const chips = [TERRACOTTA, GOLD, "#43614b"];
  chips.forEach((c, i) => {
    ctx.fillStyle = c;
    roundRect(ctx, 90 + i * 34, 78, 22, 22, 6);
    ctx.fill();
  });
  ctx.fillStyle = INK;
  ctx.textBaseline = "alphabetic";
  // One line: shrink the title until it fits cleanly beside Aya's seal.
  const titleMaxWidth = ayaImg ? WIDTH - 350 : WIDTH - 180;
  let titleSize = 60;
  do {
    ctx.font = `700 ${titleSize}px ${DISPLAY_FONT}`;
    titleSize -= 2;
  } while (ctx.measureText(text.title).width > titleMaxWidth && titleSize > 36);
  ctx.fillText(text.title, 90, 172);

  // Aya's illustrated happy portrait medallion in the top-right corner
  // (like a studio postage stamp / exhibition seal).
  if (ayaImg) {
    const cx = WIDTH - 156;
    const cy = 142;
    const r = 68;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
    ctx.fillStyle = "#fffdf8";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = GOLD;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    // Focus gently on Aya's smiling face + beret
    ctx.drawImage(ayaImg, cx - r * 1.15, cy - r * 1.02, r * 2.3, r * 2.3);
    ctx.restore();
  }

  // The 10x10 swatch grid on a white board.
  const gridTop = 262;
  const gap = 12;
  const cell = Math.floor((WIDTH - 260 - gap * 9) / 10);
  const gridSize = cell * 10 + gap * 9;
  const gridLeft = (WIDTH - gridSize) / 2;
  ctx.fillStyle = "#fffdf8";
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 2;
  roundRect(ctx, gridLeft - 22, gridTop - 22, gridSize + 44, gridSize + 44, 24);
  ctx.fill();
  ctx.stroke();

  for (let i = 0; i < 100; i++) {
    const x = gridLeft + (i % 10) * (cell + gap);
    const top = gridTop + Math.floor(i / 10) * (cell + gap);
    const swatch = swatches[i];
    roundRect(ctx, x, top, cell, cell, 10);
    if (!swatch) {
      ctx.fillStyle = EMPTY;
      ctx.fill();
      continue;
    }
    ctx.fillStyle = swatch.color ? canvasColor(ctx, swatch.color) : ACHROMATIC;
    ctx.fill();
    ctx.strokeStyle = "rgb(0 0 0 / 0.12)";
    ctx.lineWidth = 2;
    ctx.stroke();
    if (swatch.delta !== null) {
      ctx.fillStyle = "#ffffff";
      ctx.font = `600 22px ${SANS_FONT}`;
      ctx.textAlign = "center";
      ctx.fillText(`Δ${swatch.delta}`, x + cell / 2, top + cell / 2 + 8);
      ctx.textAlign = "left";
    }
    if (swatch.gold) {
      const cx = x + cell - 14;
      const cy = top + 14;
      ctx.fillStyle = "#fffdf8";
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = GOLD;
      star(ctx, cx, cy, 10);
      ctx.fill();
    }
  }

  // Body text, gold count, site URL.
  let y = gridTop + gridSize + 86;
  ctx.fillStyle = INK_SOFT;
  ctx.font = `500 30px ${SANS_FONT}`;
  for (const line of wrap(ctx, text.body, WIDTH - 180, 2)) {
    ctx.fillText(line, 90, y);
    y += 44;
  }

  const footY = HEIGHT - 76;
  ctx.fillStyle = GOLD;
  star(ctx, 106, footY - 11, 16);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = `700 32px ${DISPLAY_FONT}`;
  ctx.fillText(text.gold, 134, footY);
  ctx.fillStyle = TERRACOTTA;
  ctx.font = `600 30px ${SANS_FONT}`;
  ctx.textAlign = "right";
  ctx.fillText(text.url, WIDTH - 90, footY);
  ctx.textAlign = "left";

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("toBlob failed"))),
      "image/png",
    );
  });
}

export const POSTCARD_FILENAME = "chami-match-postcard.png";

/**
 * Share the postcard with the Web Share API when the browser can share
 * files; otherwise download it. Resolves to what happened.
 */
export async function sharePostcard(
  blob: Blob,
  title: string,
): Promise<"shared" | "downloaded" | "cancelled"> {
  const file = new File([blob], POSTCARD_FILENAME, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "cancelled";
      }
      // Share failed for another reason (e.g. no user activation left
      // after rendering); fall through to a download.
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = POSTCARD_FILENAME;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "downloaded";
}

/** The site's host for the postcard foot, e.g. "color.yukai.dev". */
export function siteHost(): string {
  const base = import.meta.env.VITE_BASE_URL as string | undefined;
  try {
    return new URL(base || window.location.origin).host;
  } catch {
    return window.location.host;
  }
}
