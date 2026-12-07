// Illustrated story art: character portraits and chapter scene banners.
// The WebP files in src/assets/story/ are built from design/art/ by
// scripts/art/build-story-assets.sh. Globbing with `?url` only yields
// hashed URL strings, so nothing is downloaded until an <img> asks for it
// (and the PWA precache doesn't include .webp).
import type { AyaExpression } from "../components/AyaMascot.vue";
import type { SceneId } from "./story";

export type Speaker = "aya" | "yanagi";
export type YanagiExpression = "neutral" | "warm" | "wistful";
export type PortraitExpression = AyaExpression | YanagiExpression;
/** `bust` for cards (≥ 96 px), `face` for small avatars (40–56 px). */
export type PortraitCrop = "bust" | "face";

const portraitFiles = import.meta.glob<string>(
  "../assets/story/portraits/*.webp",
  { eager: true, query: "?url&no-inline", import: "default" },
);
const sceneFiles = import.meta.glob<string>("../assets/story/scenes/*.webp", {
  eager: true,
  query: "?url&no-inline",
  import: "default",
});

export const SPEAKER_EXPRESSIONS: Record<
  Speaker,
  readonly PortraitExpression[]
> = {
  aya: ["neutral", "happy", "thinking", "surprised"],
  yanagi: ["neutral", "warm", "wistful"],
};

export function portraitUrl(
  speaker: Speaker,
  expression: PortraitExpression,
  crop: PortraitCrop,
): string | undefined {
  const suffix = crop === "face" ? "-face" : "";
  return portraitFiles[
    `../assets/story/portraits/${speaker}-${expression}${suffix}.webp`
  ];
}

const SCENE_FILES: Record<SceneId, string> = {
  prologue: "prologue",
  1: "ch1-morning-sill",
  2: "ch2-botanical-glasshouse",
  3: "ch3-after-rain-alley",
  4: "ch4-twilight-gallery",
  5: "ch5-exhibition-opening",
  finale: "finale",
};

export interface SceneArt {
  src: string;
  srcset: string;
}

/** The scene's banner at 640 and 1280 px wide, for `srcset`. */
export function sceneArt(id: SceneId): SceneArt | undefined {
  const name = SCENE_FILES[id];
  const large = sceneFiles[`../assets/story/scenes/${name}.webp`];
  const small = sceneFiles[`../assets/story/scenes/${name}-640.webp`];
  if (!large || !small) return undefined;
  return { src: large, srcset: `${small} 640w, ${large} 1280w` };
}

/**
 * All 7 illustrated Hiyori Studio canvases (1280px WebP), used by Image
 * Color Mode's "Studio paintings" canvas option so players can sample
 * everyday light straight from Aya's campus scenes (instant & offline-safe).
 */
export function studioCanvasUrls(): string[] {
  return Object.values(SCENE_FILES)
    .map((name) => sceneFiles[`../assets/story/scenes/${name}.webp`])
    .filter((url): url is string => Boolean(url));
}

// Yanagi's lines carry little punctuation, so her face is chosen per line.
// Keys are `${scene}:${line index}`; the line arrays have the same shape
// in every locale. Lines not listed use "neutral" (her composed default).
const YANAGI_LINES: Partial<Record<string, YanagiExpression>> = {
  "2:4": "wistful", // recognizes her old linen book
  "4:2": "warm", // "Caught me." (flustered)
  "4:4": "wistful", // the burnout spring
  "4:5": "wistful", // couldn't finish it alone
  "5:2": "warm", // "Aya, your colors are lovely."
  "finale:6": "warm", // "next spring, start a new book with me?"
};

export function yanagiExpressionFor(
  scene: SceneId,
  lineIndex: number,
): YanagiExpression {
  return YANAGI_LINES[`${scene}:${lineIndex}`] ?? "neutral";
}
