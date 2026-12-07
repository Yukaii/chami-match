// The exhibition story (design/story/README.md). Progress is derived only
// from history: every successful record is one matched swatch, and the
// first 100 fill the swatch book.
import type { GameType, HistoryRecord } from "../types/game";

/** Squares in the swatch book. */
export const BOOK_SIZE = 100;

export type ChapterNumber = 1 | 2 | 3 | 4 | 5;
export const CHAPTERS: readonly ChapterNumber[] = [1, 2, 3, 4, 5];

/** Matched swatches needed to open each chapter. */
export const CHAPTER_THRESHOLDS: Record<ChapterNumber, number> = {
  1: 0,
  2: 10,
  3: 25,
  4: 50,
  5: 80,
};

/**
 * Curriculum tie-in from the story bible (design/story/README.md §3):
 * each chapter pairs its color-perception lesson with one practice mode.
 */
export const CHAPTER_MODE: Record<ChapterNumber, GameType> = {
  1: "relative", // Value Before Hue
  2: "contextual", // Simultaneous Contrast
  3: "image", // Color Constancy
  4: "standard", // Chromatic Adaptation / Visual White Balance
  5: "recall", // Memory Color Drift
};

/** A story scene: the prologue, a chapter's unlock scene, or the finale. */
export type SceneId = "prologue" | ChapterNumber | "finale";

/** Which scenes this device has seen (persisted as `storySeen`). */
export interface StorySeen {
  prologue: boolean;
  chapters: number[];
  finale: boolean;
}

export function defaultStorySeen(): StorySeen {
  return { prologue: false, chapters: [], finale: false };
}

/** The chapter a given number of matched swatches belongs to. */
export function chapterFor(matched: number): ChapterNumber {
  let chapter: ChapterNumber = 1;
  for (const c of CHAPTERS) if (matched >= CHAPTER_THRESHOLDS[c]) chapter = c;
  return chapter;
}

/** First square (0-based) and the square after the last for a chapter. */
export function chapterRange(chapter: ChapterNumber): [number, number] {
  const start = CHAPTER_THRESHOLDS[chapter];
  const end =
    chapter === 5 ? BOOK_SIZE : CHAPTER_THRESHOLDS[nextChapter(chapter)];
  return [start, end];
}

function nextChapter(chapter: Exclude<ChapterNumber, 5>): ChapterNumber {
  return (chapter + 1) as ChapterNumber;
}

export function isSwatch(record: HistoryRecord | null | undefined): boolean {
  return Boolean(record?.wasSuccess);
}

/** A first-try match earns a gold stamp (records without `attempt` don't). */
export function isGold(record: HistoryRecord): boolean {
  return record.wasSuccess && record.attempt === 1;
}

/** Total matched swatches (uncapped). */
export function countSwatches(history: readonly HistoryRecord[]): number {
  let n = 0;
  for (const r of history) if (isSwatch(r)) n++;
  return n;
}

/**
 * What a match that moved the count from `before` to `before + 1` unlocked:
 * a chapter number, "finale" when it was square 100, or null.
 */
export function storyUnlockFor(
  before: number,
): Exclude<ChapterNumber, 1> | "finale" | null {
  const after = before + 1;
  if (before < BOOK_SIZE && after >= BOOK_SIZE) return "finale";
  const from = chapterFor(before);
  const to = chapterFor(after);
  return to > from ? (to as Exclude<ChapterNumber, 1>) : null;
}

/**
 * The scenes to play when the welcome page shows, and the chapters to
 * mark as seen without playing. Rules (see the Phase 3 brief):
 * - the prologue plays once, for everyone, existing players included;
 * - only the current chapter's scene plays, lower chapters count as seen,
 *   so nobody sits through several scenes in a row;
 * - the finale plays once the book is full; a player who arrives with a
 *   full book on their first visit gets the prologue and the finale.
 */
export function planScenes(
  matched: number,
  seen: StorySeen,
): { play: SceneId[]; markSeen: ChapterNumber[] } {
  const current = chapterFor(matched);
  const complete = matched >= BOOK_SIZE;
  const play: SceneId[] = [];
  const markSeen: ChapterNumber[] = CHAPTERS.filter(
    (c) => c < current && !seen.chapters.includes(c),
  );

  if (!seen.prologue) play.push("prologue");
  if (!seen.chapters.includes(current)) {
    if (complete && !seen.prologue) markSeen.push(current);
    else play.push(current);
  }
  if (complete && !seen.finale) play.push("finale");
  return { play, markSeen };
}
