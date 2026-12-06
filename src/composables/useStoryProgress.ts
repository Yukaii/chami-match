// Story progress for the exhibition sketchbook, derived from the store's
// history (no schema of its own; see utils/story.ts for the rules).
import { computed } from "vue";
import { useGameStore } from "../stores/game";
import type { AnyColor, GameType } from "../types/game";
import { historyColorCss } from "../utils/studio";
import {
  BOOK_SIZE,
  CHAPTER_THRESHOLDS,
  chapterFor,
  countSwatches,
  isGold,
  isSwatch,
  type ChapterNumber,
} from "../utils/story";

/** One filled square of the swatch book. */
export interface BookSwatch {
  /** 1-based square number. */
  number: number;
  /** CSS color, or null for a relative-mode (value difference) swatch. */
  color: string | null;
  /** The value difference, for relative-mode swatches. */
  delta: number | null;
  gold: boolean;
  gameType: GameType;
  timestamp: number;
}

export function useStoryProgress() {
  const store = useGameStore();

  /** All matched swatches, uncapped. */
  const totalMatched = computed(() => countSwatches(store.history));
  /** Matched swatches that count toward the book (at most 100). */
  const matched = computed(() => Math.min(totalMatched.value, BOOK_SIZE));
  const complete = computed(() => totalMatched.value >= BOOK_SIZE);
  const chapter = computed<ChapterNumber>(() => chapterFor(matched.value));
  /** The next chapter's threshold, or 100 in the last chapter. */
  const nextThreshold = computed(() =>
    chapter.value === 5
      ? BOOK_SIZE
      : CHAPTER_THRESHOLDS[(chapter.value + 1) as ChapterNumber],
  );
  const remaining = computed(() =>
    Math.max(0, nextThreshold.value - matched.value),
  );

  /** The book's squares in the order they were matched (first 100 only). */
  const swatches = computed<BookSwatch[]>(() => {
    const out: BookSwatch[] = [];
    for (const r of store.history) {
      if (!isSwatch(r)) continue;
      const difference = r.type === "difference";
      out.push({
        number: out.length + 1,
        color: difference
          ? null
          : historyColorCss(
              (r as { actualColor?: AnyColor }).actualColor ?? undefined,
              r.gameType,
            ),
        delta: difference ? r.actualDifference : null,
        gold: isGold(r),
        gameType: r.gameType,
        timestamp: r.timestamp,
      });
      if (out.length >= BOOK_SIZE) break;
    }
    return out;
  });

  /** Gold stamps among the book's swatches. */
  const goldCount = computed(() => swatches.value.filter((s) => s.gold).length);

  function isUnlocked(c: ChapterNumber) {
    return matched.value >= CHAPTER_THRESHOLDS[c];
  }

  return {
    totalMatched,
    matched,
    complete,
    chapter,
    nextThreshold,
    remaining,
    swatches,
    goldCount,
    isUnlocked,
  };
}
