// Presentation helpers for the Paint Studio UI. Display only: nothing here
// feeds back into game logic.
import type {
  AnyColor,
  GameType,
  HistoryRecord,
  MissHint,
} from "../types/game";
import { hsvToRgb } from "./index";
import { oklabToRgb } from "./colorSpaceUtils";

/** Muted gouache pigment per mode, used for the mode swatch tabs. */
export const MODE_PIGMENT: Record<GameType, string> = {
  standard: "#4b7a57",
  contextual: "#6e5a82",
  relative: "#44647a",
  image: "#9a6a2c",
  recall: "#a65a64",
  mixing: "#b5713a",
};

/** i18n namespace under `gameModes` for each mode (image uses "color"). */
export const MODE_I18N: Record<GameType, string> = {
  standard: "standard",
  contextual: "contextual",
  relative: "relative",
  image: "color",
  recall: "recall",
  mixing: "mixing",
};

/** Modes whose lives are fixed at 2 (mirrors the store's maxLife getter). */
export const FIXED_LIFE_MODES: readonly GameType[] = [
  "contextual",
  "image",
  "recall",
];

/** Modes where precision / max tries / realtime preview apply. */
export function isBasicGameType(type: GameType): boolean {
  return !FIXED_LIFE_MODES.includes(type);
}

/**
 * CSS color for a history swatch, replayed exactly as its mode drew it.
 * Standard and Paint Mixing paint through ColorBlock (true HSV via hsvToRgb, and the
 * game's own oklabToRgb scale); the option-based modes (contextual, image,
 * recall) paint their `h,s,v` fields with CSS hsl(), so they replay as hsl.
 */
export function historyColorCss(
  color: AnyColor | undefined,
  gameType?: GameType,
): string {
  if (!color) return "gray";
  if ("L" in color && "a" in color && "b" in color) {
    const { r, g, b } = oklabToRgb(color.L ?? 0, color.a ?? 0, color.b ?? 0);
    return `rgb(${r}, ${g}, ${b})`;
  }
  if ("r" in color && "g" in color && "b" in color) {
    return `rgb(${color.r ?? 0}, ${color.g ?? 0}, ${color.b ?? 0})`;
  }
  if (gameType === "standard" || gameType === "mixing") {
    const { r, g, b } = hsvToRgb(color.h ?? 0, color.s ?? 0, color.v ?? 0);
    return `rgb(${r}, ${g}, ${b})`;
  }
  return `hsl(${color.h ?? 0}, ${color.s ?? 0}%, ${color.v ?? 0}%)`;
}

/** Whether a streak has just reached a milestone (see nextStreakMilestone). */
export function isStreakMilestone(streak: number): boolean {
  return streak === 5 || (streak >= 10 && streak % 10 === 0);
}

/** Next streak milestone (5 / 10 / 20, then every 10). */
export function nextStreakMilestone(streak: number): number {
  for (const m of [5, 10, 20]) if (streak < m) return m;
  return (Math.floor(streak / 10) + 1) * 10;
}

/**
 * Normalized max channel error (0 = exact) for slider-based rounds
 * (standard, relative), matching the scoring scale used by checkGuess().
 * Returns undefined for option-based modes.
 */
export function computeRoundDelta(
  record: Pick<HistoryRecord, "type" | "gameType"> & {
    actualColor?: AnyColor;
    guessedColor?: AnyColor;
    colorSpace?: string;
    actualDifference?: number;
    guessedDifference?: number;
  },
): number | undefined {
  if (
    record.type === "difference" &&
    typeof record.actualDifference === "number" &&
    typeof record.guessedDifference === "number"
  ) {
    return Math.round(
      Math.abs(record.actualDifference - record.guessedDifference),
    );
  }
  if (record.gameType !== "standard") return undefined;
  const actual = record.actualColor;
  const guess = record.guessedColor;
  if (!actual || !guess) return undefined;

  if (
    record.colorSpace === "rgb" ||
    ("r" in actual && "g" in actual && "b" in actual)
  ) {
    const dr = Math.abs((actual.r ?? 0) - (guess.r ?? 0)) / 2.55;
    const dg = Math.abs((actual.g ?? 0) - (guess.g ?? 0)) / 2.55;
    const db = Math.abs((actual.b ?? 0) - (guess.b ?? 0)) / 2.55;
    return Math.round(Math.max(dr, dg, db));
  }
  if (
    record.colorSpace === "oklab" ||
    ("L" in actual && "a" in actual && "b" in actual)
  ) {
    const dL = Math.abs((actual.L ?? 0) - (guess.L ?? 0));
    const da = Math.abs((actual.a ?? 0) - (guess.a ?? 0)) / 2;
    const db = Math.abs((actual.b ?? 0) - (guess.b ?? 0)) / 2;
    return Math.round(Math.max(dL, da, db));
  }
  const dh = Math.abs((actual.h ?? 0) - (guess.h ?? 0));
  const ds = Math.abs((actual.s ?? 0) - (guess.s ?? 0));
  const dv = Math.abs((actual.v ?? 0) - (guess.v ?? 0));
  return Math.round(Math.max(dh, ds, dv));
}

/**
 * Computes a gentle, non-spoiler directional hint for Aya when a slider
 * guess misses, focusing on whichever perceptual axis is furthest off.
 */
export function computeMissHint(
  record: HistoryRecord,
  precision: number,
): MissHint | undefined {
  if (record.type === "difference") {
    if (record.guessedDifference < record.actualDifference) return "widerGap";
    if (record.guessedDifference > record.actualDifference)
      return "narrowerGap";
    return undefined;
  }
  if (record.gameType !== "standard") return undefined;
  const actual = record.actualColor;
  const guess = record.guessedColor;
  if (!actual || !guess) return undefined;

  if (
    record.colorSpace === "rgb" ||
    ("r" in actual && "g" in actual && "b" in actual)
  ) {
    const lumActual =
      0.299 * (actual.r ?? 0) +
      0.587 * (actual.g ?? 0) +
      0.114 * (actual.b ?? 0);
    const lumGuess =
      0.299 * (guess.r ?? 0) + 0.587 * (guess.g ?? 0) + 0.114 * (guess.b ?? 0);
    const lumDiffPct = (lumActual - lumGuess) / 2.55;
    if (Math.abs(lumDiffPct) > precision * 0.75) {
      return lumDiffPct > 0 ? "lighter" : "darker";
    }
    return "hueShift";
  }

  if (
    record.colorSpace === "oklab" ||
    ("L" in actual && "a" in actual && "b" in actual)
  ) {
    const dL = (actual.L ?? 0) - (guess.L ?? 0);
    const da = Math.abs((actual.a ?? 0) - (guess.a ?? 0)) / 2;
    const db = Math.abs((actual.b ?? 0) - (guess.b ?? 0)) / 2;
    if (Math.abs(dL) >= Math.max(da, db)) {
      return dL > 0 ? "lighter" : "darker";
    }
    return "hueShift";
  }

  // HSV: normalize hue to shortest-arc 0..100 scale so "value before hue"
  // isn't drowned out by raw 0..360 degree numbers when lightness is far off.
  const dv = (actual.v ?? 0) - (guess.v ?? 0);
  const ds = (actual.s ?? 0) - (guess.s ?? 0);
  const rawDh = Math.abs((actual.h ?? 0) - (guess.h ?? 0));
  const hueScore = Math.min(rawDh, 360 - rawDh) / 1.8; // 0..100
  const absV = Math.abs(dv);
  const absS = Math.abs(ds);

  if (absV > precision && absV >= absS && absV >= hueScore * 0.85) {
    return dv > 0 ? "lighter" : "darker";
  }
  if (absS > precision && absS >= hueScore) {
    return ds > 0 ? "moreVivid" : "lessVivid";
  }
  if (rawDh > precision) return "hueShift";
  return undefined;
}
