// Turns the store's `lastRoundEvent` into game feel: sound, Aya's reaction
// line + expression, the first-try gold stamp and paper flakes, the miss
// shake, and the streak-milestone highlight. Used once, by StudioWorkbench
// (every gameplay page renders exactly one), so each result plays once.
//
// Everything here is presentation; the store only publishes the event.
import { onBeforeUnmount, ref, watch, type Ref } from "vue";
import { useI18n } from "vue-i18n";
import type { AyaExpression } from "../components/AyaMascot.vue";
import { useGameStore } from "../stores/game";
import type { RoundEvent } from "../types/game";
import type { AchievementId, RankId } from "../utils/progression";
import type { SceneId } from "../utils/story";
import { useStudioAudio } from "./useStudioAudio";

/** How long Aya reacts before going back to the page's expression. */
export const REACTION_MS = 2200;
/** A story unlock line stays up longer, so it can actually be read. */
const STORY_REACTION_MS = 4800;
/** How long each Studio Stamp / Rank-Up toast stays visible. */
const TOAST_MS = 3800;
/** Lines per reaction kind in `studio.aya.reactions.*` (all locales). */
const LINE_VARIANTS = 3;

export type UnlockToastPayload =
  | { kind: "achievement"; achievementId: AchievementId }
  | { kind: "rank"; rankId: RankId };

export type UnlockToast = UnlockToastPayload & { id: number };

type ReactionKind = RoundEvent["kind"] | "milestone";

export interface AyaReaction {
  expression: AyaExpression;
  /** i18n key */
  line: string;
  params?: Record<string, number | string>;
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Miss: ±6px → ±3px → 0 over 320ms (README §5). Uses WAAPI so a second
// miss restarts it cleanly; skipped entirely under reduced motion.
const SHAKE: Keyframe[] = [
  { transform: "translateX(0)" },
  { transform: "translateX(-6px)", offset: 0.15 },
  { transform: "translateX(6px)", offset: 0.35 },
  { transform: "translateX(-3px)", offset: 0.55 },
  { transform: "translateX(3px)", offset: 0.75 },
  { transform: "translateX(0)" },
];

export function useRoundFeedback(shakeTargets: Ref<HTMLElement | null>[]) {
  const store = useGameStore();
  const { play, playMatch } = useStudioAudio();
  const { t: translate } = useI18n();

  const reaction = ref<AyaReaction | null>(null);
  const stampVisible = ref(false);
  const flakeBurst = ref(0);
  const milestoneActive = ref(false);
  /** Newly unlocked story scene ready to read right from the workbench. */
  const unlockedScene = ref<SceneId | null>(null);
  /** Active Studio Stamp or Painter Rank promotion toast (outside the mat). */
  const activeToast = ref<UnlockToast | null>(null);
  const toastQueue: UnlockToast[] = [];
  let toastSeq = 0;
  let toastTimer: ReturnType<typeof setTimeout> | undefined;

  function showNextToast() {
    clearTimeout(toastTimer);
    const next = toastQueue.shift() ?? null;
    activeToast.value = next;
    if (next) {
      toastTimer = later(() => {
        showNextToast();
      }, TOAST_MS);
    }
  }

  function enqueueToast(item: UnlockToastPayload) {
    toastQueue.push({ ...item, id: ++toastSeq });
    if (!activeToast.value) showNextToast();
  }

  function dismissToast() {
    showNextToast();
  }

  const timers = new Set<ReturnType<typeof setTimeout>>();
  function later(fn: () => void, ms: number) {
    const t = setTimeout(() => {
      timers.delete(t);
      fn();
    }, ms);
    timers.add(t);
    return t;
  }

  let reactionTimer: ReturnType<typeof setTimeout> | undefined;
  let stampTimer: ReturnType<typeof setTimeout> | undefined;
  let milestoneTimer: ReturnType<typeof setTimeout> | undefined;
  const lastVariant: Partial<Record<ReactionKind, number>> = {};

  function pickLine(kind: ReactionKind): string {
    let i = Math.floor(Math.random() * LINE_VARIANTS);
    if (i === lastVariant[kind]) i = (i + 1) % LINE_VARIANTS;
    lastVariant[kind] = i;
    return `studio.aya.reactions.${kind}.${i}`;
  }

  function buildReaction(event: RoundEvent): AyaReaction {
    const unlock = event.storyUnlock;
    if (unlock) {
      return unlock === "finale"
        ? { expression: "happy", line: "studio.aya.reactions.bookComplete" }
        : {
            expression: "happy",
            line: "studio.aya.reactions.chapterUnlocked",
            params: { title: translate(`story.chapters.${unlock}.title`) },
          };
    }

    if (event.milestone) {
      return {
        expression: "happy",
        line: pickLine("milestone"),
        params: { n: event.milestone },
      };
    }

    if (event.kind === "miss") {
      if (event.roundEnded) {
        return {
          expression: "surprised",
          line: "studio.aya.reactions.roundEnded",
        };
      }
      if (event.hint) {
        return {
          expression: "thinking",
          line: `studio.aya.hints.${event.hint}`,
          params: event.delta !== undefined ? { d: event.delta } : undefined,
        };
      }
      return { expression: "surprised", line: pickLine("miss") };
    }

    if (event.bullseye && event.delta !== undefined) {
      return {
        expression: "happy",
        line: "studio.aya.reactions.bullseye",
        params: { d: event.delta },
      };
    }

    if (event.clutch) {
      return { expression: "happy", line: "studio.aya.reactions.clutch" };
    }

    return { expression: "happy", line: pickLine(event.kind) };
  }

  function react(event: RoundEvent) {
    reaction.value = buildReaction(event);
    if (reactionTimer) clearTimeout(reactionTimer);
    reactionTimer = later(
      () => {
        reaction.value = null;
      },
      event.storyUnlock ? STORY_REACTION_MS : REACTION_MS,
    );
  }

  function shake() {
    if (prefersReducedMotion()) return;
    for (const target of shakeTargets) {
      target.value?.animate(SHAKE, { duration: 320, easing: "ease-out" });
    }
  }

  watch(
    () => store.lastRoundEvent,
    (event) => {
      if (!event) return;
      react(event);

      if (event.kind === "firstTry") {
        playMatch("firstTry", event.streak ?? 1);
        stampVisible.value = true;
        if (stampTimer) clearTimeout(stampTimer);
        stampTimer = later(() => {
          stampVisible.value = false;
        }, REACTION_MS);
        if (store.preferences.enableConfetti !== false) flakeBurst.value++;
      } else if (event.kind === "match") {
        playMatch("chime", event.streak ?? 1);
      } else {
        play("miss");
        shake();
      }

      const hasProgressionUnlock = Boolean(
        event.rankUp || event.unlockedAchievements?.length,
      );
      if (event.rankUp) {
        enqueueToast({ kind: "rank", rankId: event.rankUp });
      }
      if (event.unlockedAchievements?.length) {
        for (const achievementId of event.unlockedAchievements) {
          enqueueToast({ kind: "achievement", achievementId });
        }
      }

      if (event.storyUnlock) {
        unlockedScene.value = event.storyUnlock;
        if (!event.milestone) play("combo", 380);
      } else if (hasProgressionUnlock && !event.milestone) {
        play("combo", 320);
      }

      if (event.milestone) {
        // Windchime after the match sound has had its moment.
        play("combo", 380);
        milestoneActive.value = true;
        if (milestoneTimer) clearTimeout(milestoneTimer);
        milestoneTimer = later(() => {
          milestoneActive.value = false;
        }, REACTION_MS);
      }
    },
  );

  function clearUnlockedScene() {
    unlockedScene.value = null;
  }

  onBeforeUnmount(() => {
    for (const t of timers) clearTimeout(t);
    timers.clear();
  });

  return {
    reaction,
    stampVisible,
    flakeBurst,
    milestoneActive,
    unlockedScene,
    clearUnlockedScene,
    activeToast,
    dismissToast,
  };
}
