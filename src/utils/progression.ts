// Overall studio progression: Painter Ranks, Daily Studio Practice, per-mode
// mastery stats, and the 12 collectible Studio Stamps (achievements).
//
// Everything is derived purely from `store.history` (no extra localStorage
// schema to migrate, works retroactively for existing players, zero server
// dependency).
import type { ColorSpace, GameType, HistoryRecord } from "../types/game";
import { BOOK_SIZE, isGold, isSwatch } from "./story";
import { computeRoundDelta } from "./studio";

export type RankId =
  | "apprentice"
  | "mixer"
  | "observer"
  | "artisan"
  | "exhibitor"
  | "master";

export interface RankDef {
  id: RankId;
  minMatched: number;
  minGold: number;
  accent: string;
}

export const RANKS: readonly RankDef[] = [
  { id: "apprentice", minMatched: 0, minGold: 0, accent: "#8c7a6b" },
  { id: "mixer", minMatched: 10, minGold: 0, accent: "#4b7a57" },
  { id: "observer", minMatched: 30, minGold: 5, accent: "#44647a" },
  { id: "artisan", minMatched: 60, minGold: 15, accent: "#a64d2f" },
  { id: "exhibitor", minMatched: 100, minGold: 30, accent: "#9a6a2c" },
  { id: "master", minMatched: 200, minGold: 75, accent: "#c99438" },
];

export interface RankProgress {
  current: RankDef;
  next: RankDef | null;
  level: number;
  totalLevels: number;
  /** 0-100 progress toward the next rank (100 at max rank). */
  percent: number;
  remainingMatched: number;
  remainingGold: number;
}

export const DAILY_GOAL = 5;

export interface DailyPractice {
  todayMatched: number;
  goal: number;
  completed: boolean;
  /** Consecutive local calendar days with >= 1 matched swatch. */
  dayStreak: number;
}

export type AchievementId =
  | "firstSwatch"
  | "firstGold"
  | "bullseye"
  | "exactZero"
  | "streak5"
  | "streak10"
  | "fiveModes"
  | "triSpace"
  | "illusionBreaker"
  | "memoryKeeper"
  | "goldCollector"
  | "exhibitionist";

export type StampTier = "clay" | "sage" | "gold";

export interface AchievementStatus {
  id: AchievementId;
  tier: StampTier;
  unlocked: boolean;
  current: number;
  target: number;
}

export interface StudioStats {
  totalMatched: number;
  totalGold: number;
  bestStreak: number;
  bestDelta: number | null;
  byMode: Record<GameType, number>;
  spacesMatched: ColorSpace[];
  rank: RankProgress;
  daily: DailyPractice;
  achievements: AchievementStatus[];
  unlockedCount: number;
}

// The modes the "fiveModes" stamp asks for. Stamps are recomputed from
// history on every load, so later modes (Paint Mixing) stay out of this
// list: adding one would take the stamp away from players who earned it.
const ALL_MODES: readonly GameType[] = [
  "standard",
  "contextual",
  "relative",
  "image",
  "recall",
];

function localDayKey(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function computeDayStreak(days: Set<string>, nowMs = Date.now()): number {
  if (days.size === 0) return 0;
  const cursor = new Date(nowMs);
  cursor.setHours(12, 0, 0, 0);
  // If the player hasn't matched today yet, still count an unbroken streak
  // ending yesterday so the ritual feels encouraging, not punitive.
  if (!days.has(localDayKey(cursor.getTime()))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(localDayKey(cursor.getTime()))) return 0;
  }
  let streak = 0;
  while (days.has(localDayKey(cursor.getTime()))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/**
 * Computes the best single-session winning streak across history by keeping
 * the final attempt per (sessionId, round) in chronological order.
 */
function computeBestStreak(history: readonly HistoryRecord[]): number {
  const sessions = new Map<string, Map<number, boolean>>();
  for (const r of history) {
    if (!r?.sessionId || !r.round) continue;
    let map = sessions.get(r.sessionId);
    if (!map) {
      map = new Map();
      sessions.set(r.sessionId, map);
    }
    map.set(r.round, Boolean(r.wasSuccess));
  }

  let best = 0;
  for (const rounds of sessions.values()) {
    const ordered = [...rounds.entries()].sort((a, b) => a[0] - b[0]);
    let cur = 0;
    for (const [, ok] of ordered) {
      if (ok) {
        cur++;
        if (cur > best) best = cur;
      } else {
        cur = 0;
      }
    }
  }
  return best;
}

function computeRank(totalMatched: number, totalGold: number): RankProgress {
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    const r = RANKS[i];
    if (totalMatched >= r.minMatched && totalGold >= r.minGold) idx = i;
  }
  const current = RANKS[idx];
  const next = RANKS[idx + 1] ?? null;
  if (!next) {
    return {
      current,
      next: null,
      level: idx + 1,
      totalLevels: RANKS.length,
      percent: 100,
      remainingMatched: 0,
      remainingGold: 0,
    };
  }

  const mSpan = Math.max(1, next.minMatched - current.minMatched);
  const mRatio = Math.min(
    1,
    Math.max(0, (totalMatched - current.minMatched) / mSpan),
  );
  const gSpan = next.minGold - current.minGold;
  const gRatio =
    gSpan > 0
      ? Math.min(1, Math.max(0, (totalGold - current.minGold) / gSpan))
      : 1;
  // Both requirements matter when gold is required, weighted toward matches.
  const combined = gSpan > 0 ? mRatio * 0.65 + gRatio * 0.35 : mRatio;

  return {
    current,
    next,
    level: idx + 1,
    totalLevels: RANKS.length,
    percent: Math.round(combined * 100),
    remainingMatched: Math.max(0, next.minMatched - totalMatched),
    remainingGold: Math.max(0, next.minGold - totalGold),
  };
}

export function computeStudioStats(
  history: readonly HistoryRecord[],
  nowMs = Date.now(),
): StudioStats {
  let totalMatched = 0;
  let totalGold = 0;
  let bestDelta: number | null = null;
  let bullseyeCount = 0;
  let exactZeroCount = 0;
  const byMode: Record<GameType, number> = {
    standard: 0,
    contextual: 0,
    relative: 0,
    image: 0,
    recall: 0,
    mixing: 0,
  };
  const spaceSet = new Set<ColorSpace>();
  const activeDays = new Set<string>();
  const todayKey = localDayKey(nowMs);
  let todayMatched = 0;

  for (const r of history) {
    if (!isSwatch(r)) continue;
    totalMatched++;
    if (isGold(r)) totalGold++;

    const mode: GameType = r.gameType ?? "standard";
    if (mode in byMode) byMode[mode]++;

    if (r.type === "color" && mode === "standard") {
      const space: ColorSpace =
        r.colorSpace ??
        ("L" in r.actualColor ? "oklab" : "r" in r.actualColor ? "rgb" : "hsv");
      spaceSet.add(space);
    }

    const delta = computeRoundDelta(r);
    if (delta !== undefined) {
      if (bestDelta === null || delta < bestDelta) bestDelta = delta;
      if (delta <= 2) bullseyeCount++;
      if (delta === 0) exactZeroCount++;
    }

    if (typeof r.timestamp === "number" && r.timestamp > 0) {
      const key = localDayKey(r.timestamp);
      activeDays.add(key);
      if (key === todayKey) todayMatched++;
    }
  }

  const bestStreak = computeBestStreak(history);
  const modesPlayed = ALL_MODES.filter((m) => byMode[m] > 0).length;
  const spacesMatched = [...spaceSet];

  const achievements: AchievementStatus[] = [
    {
      id: "firstSwatch",
      tier: "clay",
      unlocked: totalMatched >= 1,
      current: Math.min(totalMatched, 1),
      target: 1,
    },
    {
      id: "firstGold",
      tier: "gold",
      unlocked: totalGold >= 1,
      current: Math.min(totalGold, 1),
      target: 1,
    },
    {
      id: "bullseye",
      tier: "sage",
      unlocked: bullseyeCount >= 1,
      current: Math.min(bullseyeCount, 1),
      target: 1,
    },
    {
      id: "exactZero",
      tier: "gold",
      unlocked: exactZeroCount >= 1,
      current: Math.min(exactZeroCount, 1),
      target: 1,
    },
    {
      id: "streak5",
      tier: "clay",
      unlocked: bestStreak >= 5,
      current: Math.min(bestStreak, 5),
      target: 5,
    },
    {
      id: "streak10",
      tier: "gold",
      unlocked: bestStreak >= 10,
      current: Math.min(bestStreak, 10),
      target: 10,
    },
    {
      id: "fiveModes",
      tier: "sage",
      unlocked: modesPlayed >= ALL_MODES.length,
      current: modesPlayed,
      target: ALL_MODES.length,
    },
    {
      id: "triSpace",
      tier: "sage",
      unlocked: spacesMatched.length >= 3,
      current: spacesMatched.length,
      target: 3,
    },
    {
      id: "illusionBreaker",
      tier: "clay",
      unlocked: byMode.contextual >= 5,
      current: Math.min(byMode.contextual, 5),
      target: 5,
    },
    {
      id: "memoryKeeper",
      tier: "clay",
      unlocked: byMode.recall >= 5,
      current: Math.min(byMode.recall, 5),
      target: 5,
    },
    {
      id: "goldCollector",
      tier: "gold",
      unlocked: totalGold >= 25,
      current: Math.min(totalGold, 25),
      target: 25,
    },
    {
      id: "exhibitionist",
      tier: "gold",
      unlocked: totalMatched >= BOOK_SIZE,
      current: Math.min(totalMatched, BOOK_SIZE),
      target: BOOK_SIZE,
    },
  ];

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return {
    totalMatched,
    totalGold,
    bestStreak,
    bestDelta,
    byMode,
    spacesMatched,
    rank: computeRank(totalMatched, totalGold),
    daily: {
      todayMatched,
      goal: DAILY_GOAL,
      completed: todayMatched >= DAILY_GOAL,
      dayStreak: computeDayStreak(activeDays, nowMs),
    },
    achievements,
    unlockedCount,
  };
}

/**
 * Compares progression before vs. after a successful round so the UI can
 * celebrate newly unlocked Studio Stamps and Painter Rank promotions.
 */
export function diffStudioProgression(
  before: StudioStats,
  after: StudioStats,
): { unlockedAchievements: AchievementId[]; rankUp: RankId | null } {
  const prevUnlocked = new Set(
    before.achievements.filter((a) => a.unlocked).map((a) => a.id),
  );
  const unlockedAchievements = after.achievements
    .filter((a) => a.unlocked && !prevUnlocked.has(a.id))
    .map((a) => a.id);

  const rankUp =
    after.rank.level > before.rank.level ? after.rank.current.id : null;

  return { unlockedAchievements, rankUp };
}
