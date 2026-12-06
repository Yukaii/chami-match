// Presentation helpers for the Paint Studio UI. Display only: nothing here
// feeds back into game logic.
import type { AnyColor, GameType } from "../types/game";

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
 * CSS color for a stored history color, matching how RecordPopup renders
 * records (OKLAB as css oklab(), RGB as rgb(), otherwise HSV via hsl()).
 */
export function historyColorCss(color: AnyColor | undefined): string {
  if (!color) return "gray";
  if ("L" in color && "a" in color && "b" in color) {
    const L = (color.L ?? 0) / 100;
    const a = (color.a ?? 0) / 250;
    const b = (color.b ?? 0) / 250;
    return `oklab(${L} ${a} ${b})`;
  }
  if ("r" in color && "g" in color && "b" in color) {
    return `rgb(${color.r ?? 0}, ${color.g ?? 0}, ${color.b ?? 0})`;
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
