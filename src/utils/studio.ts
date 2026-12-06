// Presentation helpers for the Paint Studio UI. Display only: nothing here
// feeds back into game logic.
import type { AnyColor, GameType } from "../types/game";
import { hsvToRgb } from "./index";
import { oklabToRgb } from "./colorSpaceUtils";

/** Muted gouache pigment per mode, used for the mode swatch tabs. */
export const MODE_PIGMENT: Record<GameType, string> = {
  standard: "#4b7a57",
  contextual: "#6e5a82",
  relative: "#44647a",
  image: "#9a6a2c",
  recall: "#a65a64",
};

/** i18n namespace under `gameModes` for each mode (image uses "color"). */
export const MODE_I18N: Record<GameType, string> = {
  standard: "standard",
  contextual: "contextual",
  relative: "relative",
  image: "color",
  recall: "recall",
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
 * Standard mode paints through ColorBlock (true HSV via hsvToRgb, and the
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
  if (gameType === "standard") {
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
