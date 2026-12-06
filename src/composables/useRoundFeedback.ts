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
import { useStudioAudio } from "./useStudioAudio";

/** How long Aya reacts before going back to the page's expression. */
export const REACTION_MS = 1600;
/** A story unlock line stays up longer, so it can actually be read. */
const STORY_REACTION_MS = 4000;
/** Lines per reaction kind in `studio.aya.reactions.*` (all locales). */
const LINE_VARIANTS = 3;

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
  const { play } = useStudioAudio();
  const { t: translate } = useI18n();

  const reaction = ref<AyaReaction | null>(null);
  const stampVisible = ref(false);
  const flakeBurst = ref(0);
  const milestoneActive = ref(false);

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

  function react(event: RoundEvent) {
    const kind: ReactionKind = event.milestone ? "milestone" : event.kind;
    const unlock = event.storyUnlock;
    // A story unlock outranks the usual line: it announces the chapter
    // (or the full book); the scene itself waits for the welcome page.
    reaction.value = unlock
      ? unlock === "finale"
        ? { expression: "happy", line: "studio.aya.reactions.bookComplete" }
        : {
            expression: "happy",
            line: "studio.aya.reactions.chapterUnlocked",
            params: { title: translate(`story.chapters.${unlock}.title`) },
          }
      : {
          expression: event.kind === "miss" ? "surprised" : "happy",
          line: pickLine(kind),
          params: event.milestone ? { n: event.milestone } : undefined,
        };
    if (reactionTimer) clearTimeout(reactionTimer);
    reactionTimer = later(
      () => {
        reaction.value = null;
      },
      unlock ? STORY_REACTION_MS : REACTION_MS,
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
        play("firstTry");
        stampVisible.value = true;
        if (stampTimer) clearTimeout(stampTimer);
        stampTimer = later(() => {
          stampVisible.value = false;
        }, REACTION_MS);
        if (store.preferences.enableConfetti !== false) flakeBurst.value++;
      } else if (event.kind === "match") {
        play("chime");
      } else {
        play("miss");
        shake();
      }

      if (event.storyUnlock && !event.milestone) play("combo", 380);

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

  onBeforeUnmount(() => {
    for (const t of timers) clearTimeout(t);
    timers.clear();
  });

  return { reaction, stampVisible, flakeBurst, milestoneActive };
}
