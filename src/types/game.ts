// Shared domain types for game state. Persisted shapes (Preferences, Session,
// HistoryRecord) mirror what older app versions wrote to localStorage, so keep
// fields optional/loose where old data may lack them.

export type ColorSpace = "hsv" | "rgb" | "oklab";
/**
 * "Protan" / "Deutan" are red–green-safe colour modes: targets stay inside
 * what a protan/deutan player can tell apart (see utils/colorVision.ts).
 */
export type ColorMode = "Color" | "B/W" | "Protan" | "Deutan";
export type GameType =
  | "standard"
  | "contextual"
  | "relative"
  | "image"
  | "recall"
  | "mixing";

export interface HSVColor {
  h: number;
  s: number;
  v: number;
}
export interface RGBColor {
  r: number;
  g: number;
  b: number;
}
export interface OklabColor {
  L: number;
  a: number;
  b: number;
}

/**
 * A color in whichever space the current game uses. Components read the
 * channels for the active `ColorSpace`, so all channels are optional here;
 * narrow with the helpers in `utils/colorTypes` when the space is known.
 */
export type AnyColor = Partial<HSVColor & RGBColor & OklabColor>;

export interface Preferences {
  maxLife: number;
  precision: number;
  mode: ColorMode;
  colorSpace: ColorSpace;
  realtimePreview: boolean;
  gameType: GameType;
  enableConfetti: boolean;
  lastPlayedGameType: GameType | null;
  recallTimeout: number;
  displayName: string;
  /**
   * Neutral Viewing Mat tone: "n8" light grey (default) or "n5" mid grey.
   * Added with the Paint Studio redesign, so preferences saved by older
   * versions don't have it; read it through the store's `matTone` getter,
   * which falls back to "n8".
   */
  matTone?: MatTone;
  /**
   * Mute the synthesized studio sounds. Optional for the same reason as
   * `matTone`; read it through the store's `soundMuted` getter (default
   * false).
   */
  soundMuted?: boolean;
  /**
   * Preview the whole app as a protan/deutan viewer sees it. Optional for
   * the same reason as `matTone`; read it through the store's `visionLens`
   * getter (default "none").
   */
  visionLens?: VisionLens;
}

export type VisionLens = "none" | Dichromacy;

import type { Dichromacy } from "../utils/colorVision";
import type { MixRecipe } from "../utils/paints";
import type { AchievementId, RankId } from "../utils/progression";

export type MatTone = "n8" | "n5";

/** Non-spoiler directional coaching nudge computed when a guess misses. */
export type MissHint =
  | "lighter"
  | "darker"
  | "moreVivid"
  | "lessVivid"
  | "hueShift"
  | "widerGap"
  | "narrowerGap";

/**
 * The latest round result, published by the store's `recordRound` for the
 * UI to react to (sound, Aya, celebration). Not persisted. `id` increases
 * with every result so two identical results in a row still trigger a
 * watcher.
 */
export interface RoundEvent {
  id: number;
  kind: "firstTry" | "match" | "miss";
  /** Current winning streak after this result (used for subtle chime lift). */
  streak?: number;
  /**
   * Normalized channel error (0 = exact) for slider-based modes (standard,
   * relative). Shown in an eye-safe achromatic pill on the viewing mat.
   */
  delta?: number;
  /** Directional painter's nudge when a slider guess misses. */
  hint?: MissHint;
  /** True when a miss spent the last heart and moved to the next round. */
  roundEnded?: boolean;
  /** True when the player won on their very last heart. */
  clutch?: boolean;
  /** True when a slider match landed within Δ ≤ 2. */
  bullseye?: boolean;
  /** Set when this match completed a streak milestone (5, 10, 20, 30...). */
  milestone?: number;
  /**
   * Set when this match opened a story chapter (2 to 5) or filled the
   * swatch book's last square ("finale"). The scene itself plays on the
   * next welcome-page visit, or immediately if the player clicks the
   * studio prompt between rounds.
   */
  storyUnlock?: 2 | 3 | 4 | 5 | "finale";
  /** Studio Stamps newly earned on this round. */
  unlockedAchievements?: AchievementId[];
  /** New Painter Rank reached on this round. */
  rankUp?: RankId;
}

export interface Session {
  id: string;
  startedAt: number;
  maxLife: number;
  precision: number;
  mode: ColorMode;
  gameType: GameType;
}

interface BaseHistoryRecord {
  id: string;
  timestamp: number;
  sessionId: string;
  round: number;
  gameType: GameType;
  wasSuccess: boolean;
  attempt?: number;
}

export interface ColorHistoryRecord extends BaseHistoryRecord {
  type: "color";
  guessedColor: AnyColor;
  actualColor: AnyColor;
  colorSpace?: ColorSpace;
}

export interface DifferenceHistoryRecord extends BaseHistoryRecord {
  type: "difference";
  guessedDifference: number;
  actualDifference: number;
}

export type HistoryRecord = ColorHistoryRecord | DifferenceHistoryRecord;

/**
 * Record shape written before game modes existed: no id, timestamp, gameType
 * or type. `migrateHistoryRecords` upgrades these to `ColorHistoryRecord`.
 */
export interface LegacyHistoryRecord {
  sessionId: string;
  round: number;
  wasSuccess: boolean;
  guessedColor: AnyColor;
  actualColor: AnyColor;
}

/** The mode-specific part of a record; the store adds the common fields. */
export type ModeHistoryRecord =
  | Omit<ColorHistoryRecord, keyof BaseHistoryRecord>
  | Omit<DifferenceHistoryRecord, keyof BaseHistoryRecord>;

export interface DisplayHistoryRecord extends Record<string, unknown> {
  id: string;
  timestamp: number;
  round: number;
  wasSuccess: boolean;
  session: Session;
  isCurrentSession: boolean;
}

export interface GameModeInfo {
  type: GameType;
  /** i18n key */
  name: string;
  /** Tailwind classes */
  color: string;
  /** Inline SVG markup */
  icon: string;
  route:
    | "/game"
    | "/context-game"
    | "/relative-game"
    | "/image-game"
    | "/recall-game"
    | "/mix-game";
}

export interface JoinedChallenge {
  id: string;
  name: string;
  accessCode: string;
  participantId?: string;
  /** Unix ms; absent for challenges that never expire or older entries. */
  expiresAt?: number;
  /** Game type the challenge was created with; absent on older entries. */
  gameMode?: string;
}

export interface GameModeOptions {
  colorMode?: ColorMode;
  colorSpace?: ColorSpace;
  precision?: number;
  realtimePreview?: boolean;
  recallTimeout?: number;
}

export type ViewCallback = () => void;

/** State shared by StandardMode and the modes that extend it. */
export interface ColorModeState {
  randomColor: AnyColor;
  userColor: AnyColor;
  colorSpace: ColorSpace;
  // Mode-specific extras (contextual, recall, image, mixing).
  /** Paint Mixing: the recipe shown to the player (null until loaded). */
  mixRecipe?: MixRecipe | null;
  surroundingColor?: AnyColor;
  colorOptions?: AnyColor[];
  colorVisible?: boolean;
  timerActive?: boolean;
  timeRemaining?: number;
  imageUrl?: string | null;
  imageLoading?: boolean;
  targetRegion?: {
    x: number;
    y: number;
    radius: number;
    targetRegionReady: boolean;
  };
  targetRegionReady?: boolean;
}

export interface RelativeModeState {
  relativeColors: {
    color1: HSVColor;
    color2: HSVColor;
    valueDifference: number;
  };
  userValueDifference: number;
}

export type ModeState = Partial<ColorModeState> & Partial<RelativeModeState>;
