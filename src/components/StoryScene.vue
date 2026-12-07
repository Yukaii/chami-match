<script setup lang="ts">
// A story scene as a dialogue modal: speaker portrait, name plate, one line
// at a time, then the chapter's lesson card (or, after the finale, the
// postcard). Plays a queue of scenes back to back. Loaded on demand with
// defineAsyncComponent; never shown during a round.
//
// Keys: Enter / Space advance (unless a button has focus, which then acts
// on its own), Esc closes, Tab stays inside the dialog.
import { PhArrowRight, PhX } from "@phosphor-icons/vue";
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import { usePostcard } from "../composables/usePostcard";
import { useStudioAudio } from "../composables/useStudioAudio";
import { useGameStore } from "../stores/game";
import { CHAPTER_MODE, type ChapterNumber, type SceneId } from "../utils/story";
import {
  sceneArt,
  yanagiExpressionFor,
  type PortraitExpression,
} from "../utils/storyArt";
import type { AyaExpression } from "./AyaMascot.vue";
import CharacterPortrait from "./CharacterPortrait.vue";
import BaseButton from "./base/BaseButton.vue";

const props = defineProps<{
  scenes: readonly SceneId[];
}>();

const emit = defineEmits<{
  /** A scene was played to its end (or skipped through). */
  sceneDone: [scene: SceneId];
  /** The dialog closed: the queue finished, or the player dismissed it. */
  close: [];
}>();

const { t, tm, rt } = useI18n();
const router = useRouter();
const store = useGameStore();
const { play, playVoiceThrottled } = useStudioAudio();
const { status: postcardStatus, makePostcard } = usePostcard();

type Speaker = "aya" | "yanagi";
interface Line {
  speaker: Speaker;
  text: string;
}
type Step =
  | { kind: "line"; line: Line; index: number; total: number }
  | { kind: "lesson" }
  | { kind: "postcard" };

const sceneIndex = ref(0);
const stepIndex = ref(0);
const scene = computed<SceneId>(() => props.scenes[sceneIndex.value]);

function sceneKey(id: SceneId) {
  return typeof id === "number" ? `story.chapters.${id}.unlock` : `story.${id}`;
}

// Lines come from the locale as an array of { speaker, line } messages.
const lines = computed<Line[]>(() => {
  const raw: unknown = tm(sceneKey(scene.value));
  if (!Array.isArray(raw)) return [];
  return raw.map((item: { speaker: unknown; line: unknown }) => ({
    speaker: rt(item.speaker as string) === "yanagi" ? "yanagi" : "aya",
    text: rt(item.line as string),
  }));
});

const steps = computed<Step[]>(() => {
  const list: Step[] = lines.value.map((line, index) => ({
    kind: "line",
    line,
    index,
    total: lines.value.length,
  }));
  if (typeof scene.value === "number") list.push({ kind: "lesson" });
  if (scene.value === "finale") list.push({ kind: "postcard" });
  return list;
});
const step = computed<Step | undefined>(() => steps.value[stepIndex.value]);

const sceneTitle = computed(() => {
  const id = scene.value;
  if (id === "prologue") return t("sketchbook.prologue");
  if (id === "finale") return t("sketchbook.finale");
  return `${t("sketchbook.chapterLabel", { n: id })} · ${t(`story.chapters.${id}.title`)}`;
});

// Aya's face follows the line's punctuation; it reads right in all three
// locales (！ / ? / … are shared).
function ayaExpressionFor(text: string): AyaExpression {
  if (/[?？]/.test(text)) return "surprised";
  if (/[!！]/.test(text)) return "happy";
  if (/[…]/.test(text)) return "thinking";
  return "neutral";
}

function expressionFor(line: Line, index: number): PortraitExpression {
  return line.speaker === "yanagi"
    ? yanagiExpressionFor(scene.value, index)
    : ayaExpressionFor(line.text);
}

const banner = computed(() => sceneArt(scene.value));

// Chapter curriculum tie-in mode for the lesson card shortcut.
const lessonMode = computed(() => {
  if (typeof scene.value !== "number") return null;
  const type = CHAPTER_MODE[scene.value as ChapterNumber];
  return store.gameModes.find((m) => m.type === type) ?? null;
});

function practiceLessonMode() {
  const mode = lessonMode.value;
  if (!mode) return;
  emit("sceneDone", scene.value);
  emit("close");
  store.updateGameType(mode.type);
  store.updateLastPlayedGameType(mode.type);
  store.startOver();
  void router.push(mode.route);
}

// ---- Cozy typewriter reveal (instant under prefers-reduced-motion) ----
const CHAR_MS = 24;
const revealedChars = ref(0);
let typeTimer: ReturnType<typeof setInterval> | undefined;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const activeLine = computed(() =>
  step.value?.kind === "line" ? step.value.line : null,
);
const lineGlyphs = computed(() =>
  activeLine.value ? Array.from(activeLine.value.text) : [],
);
const isTyping = computed(
  () =>
    step.value?.kind === "line" &&
    revealedChars.value < lineGlyphs.value.length,
);
const visibleLineText = computed(() => {
  if (!activeLine.value) return "";
  if (revealedChars.value >= lineGlyphs.value.length)
    return activeLine.value.text;
  return lineGlyphs.value.slice(0, revealedChars.value).join("");
});

function stopTyping() {
  if (typeTimer !== undefined) {
    clearInterval(typeTimer);
    typeTimer = undefined;
  }
}

function finishTyping() {
  stopTyping();
  revealedChars.value = lineGlyphs.value.length;
}

function startTyping() {
  stopTyping();
  const line = activeLine.value;
  if (!line) {
    revealedChars.value = 0;
    return;
  }
  const glyphs = lineGlyphs.value;
  if (prefersReducedMotion()) {
    revealedChars.value = glyphs.length;
    return;
  }
  revealedChars.value = 0;
  typeTimer = setInterval(() => {
    revealedChars.value++;
    const ch = glyphs[revealedChars.value - 1];
    if (ch && !/[\s.,!?…、。！？「」—·]/.test(ch)) {
      playVoiceThrottled(line.speaker);
    }
    if (revealedChars.value >= glyphs.length) stopTyping();
  }, CHAR_MS);
}

watch([sceneIndex, stepIndex], () => startTyping(), { immediate: true });

// ---- Advancing ----
function finishScene() {
  stopTyping();
  play("pageTurn");
  emit("sceneDone", scene.value);
  if (sceneIndex.value + 1 < props.scenes.length) {
    sceneIndex.value++;
    stepIndex.value = 0;
  } else {
    emit("close");
  }
}

function advance() {
  // First click/key while typing completes the line immediately; next advances.
  if (isTyping.value) {
    finishTyping();
    return;
  }
  if (stepIndex.value + 1 < steps.value.length) {
    play("pageTurn");
    stepIndex.value++;
  } else {
    finishScene();
  }
}

/** Skip the dialogue: go to the lesson / postcard card, or end the scene. */
function skip() {
  stopTyping();
  const tail = steps.value.findIndex((s) => s.kind !== "line");
  if (tail !== -1 && stepIndex.value < tail) {
    play("pageTurn");
    stepIndex.value = tail;
  } else {
    finishScene();
  }
}

// ---- Focus management ----
const dialog = ref<HTMLElement | null>(null);
const primaryButton = ref<{ $el: HTMLElement } | null>(null);
let returnFocusTo: HTMLElement | null = null;

function focusPrimary() {
  void nextTick(() => {
    const el = primaryButton.value?.$el ?? dialog.value;
    el?.focus({ preventScroll: true });
  });
}

watch([sceneIndex, stepIndex], focusPrimary);

onMounted(() => {
  returnFocusTo =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  play("pageTurn");
  focusPrimary();
});

onBeforeUnmount(() => {
  stopTyping();
  returnFocusTo?.focus({ preventScroll: true });
});

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    event.preventDefault();
    emit("close");
    return;
  }
  if (event.key === "Tab" && dialog.value) {
    const items = [
      ...dialog.value.querySelectorAll<HTMLElement>(FOCUSABLE),
    ].filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === dialog.value)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
    return;
  }
  // Enter / Space advance dialogue lines; on a focused button they keep
  // their usual meaning (the primary button advances anyway).
  if (
    (event.key === "Enter" || event.key === " ") &&
    step.value?.kind === "line" &&
    !(event.target instanceof HTMLElement && event.target.closest("button, a"))
  ) {
    event.preventDefault();
    advance();
  }
}

function onLineClick(event: MouseEvent) {
  // Clicks on the dialogue area advance; buttons handle themselves.
  if (event.target instanceof HTMLElement && event.target.closest("button, a"))
    return;
  if (step.value?.kind === "line") advance();
}
</script>

<template>
  <Teleport to="body">
    <div
      class="scene-backdrop fixed inset-0 z-[60] flex items-end justify-center bg-[rgb(44_38_35/0.5)] p-3 sm:items-center sm:p-6"
      data-testid="story-scene"
    >
      <div
        ref="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="story-scene-title"
        tabindex="-1"
        class="scene-card paper-card flex max-h-full w-full max-w-lg flex-col gap-3 overflow-y-auto p-4 shadow-[var(--shadow-card)] outline-none sm:p-5"
        @keydown="onKeydown"
      >
        <!-- Header: scene title, Skip, Close -->
        <div class="flex items-center justify-between gap-2">
          <h2
            id="story-scene-title"
            class="washi-tape min-w-0 -rotate-1 truncate"
            data-testid="scene-title"
          >
            {{ sceneTitle }}
          </h2>
          <div class="flex shrink-0 items-center gap-1.5">
            <BaseButton
              v-if="step?.kind === 'line'"
              variant="ghost"
              size="sm"
              data-testid="scene-skip"
              @click="skip"
            >
              {{ $t("scene.skip") }}
            </BaseButton>
            <BaseButton
              variant="ghost"
              size="sm"
              class-name="w-11 px-0"
              :aria-label="$t('close')"
              data-testid="scene-close"
              @click="emit('close')"
            >
              <PhX :size="18" aria-hidden="true" />
            </BaseButton>
          </div>
        </div>

        <!-- Scene banner: full 16:9 painting so foreground details (puddle,
             postcard, swatch book) stay uncropped. Keyed by scene for fade. -->
        <div
          class="relative overflow-hidden rounded-xl border border-paper-edge bg-paper-hi shadow-[inset_0_0_0_2px_rgb(255_253_248/0.5)]"
        >
          <img
            v-if="banner"
            :key="String(scene)"
            :src="banner.src"
            :srcset="banner.srcset"
            sizes="(min-width: 640px) 512px, 100vw"
            alt=""
            width="1280"
            height="714"
            decoding="async"
            class="scene-banner block aspect-[16/9] w-full object-cover short:aspect-[21/9] dark:brightness-90"
            data-testid="scene-banner"
            :data-scene="scene"
          />
        </div>

        <!-- Dialogue line -->
        <div
          v-if="step?.kind === 'line'"
          class="flex cursor-pointer items-end gap-3"
          data-testid="scene-line"
          :data-speaker="step.line.speaker"
          @click="onLineClick"
        >
          <CharacterPortrait
            :key="`${step.line.speaker}-${expressionFor(step.line, step.index)}`"
            class="portrait portrait-pop size-24 shrink-0 rounded-2xl border border-paper-edge sm:size-28"
            :speaker="step.line.speaker"
            :expression="expressionFor(step.line, step.index)"
            :zoom="1.26"
            :data-testid="`portrait-${step.line.speaker}`"
          />
          <div class="min-w-0 flex-1">
            <span
              class="name-plate mb-1.5 inline-block rounded-md px-2.5 py-0.5 text-xs font-bold"
              :class="
                step.line.speaker === 'yanagi'
                  ? 'bg-sage-soft text-sage-ink'
                  : 'bg-terracotta-soft text-accent-ink'
              "
              data-testid="scene-speaker"
              >{{ $t(`story.characters.${step.line.speaker}`) }}</span
            >
            <p
              :key="`${sceneIndex}-${stepIndex}`"
              class="scene-line min-h-[3.4em] rounded-[14px] border border-paper-edge bg-paper-hi px-3.5 py-2.5 text-[15px] leading-relaxed"
              aria-live="polite"
              data-testid="scene-text"
            >
              <span>{{ visibleLineText }}</span>
              <span
                v-if="isTyping"
                class="typing-caret ml-0.5 inline-block h-[0.9em] w-0.5 translate-y-0.5 bg-terracotta/70"
                aria-hidden="true"
              />
            </p>
          </div>
        </div>

        <!-- Lesson card (chapters) -->
        <section
          v-else-if="step?.kind === 'lesson' && typeof scene === 'number'"
          class="scene-line paper-well flex flex-col gap-2 px-4 py-3.5"
          data-testid="scene-lesson"
        >
          <span class="text-xs font-bold text-ochre">
            <span aria-hidden="true">✎</span> {{ $t("scene.lessonLabel") }}
          </span>
          <h3 class="font-display text-lg font-bold">
            {{ $t(`story.chapters.${scene}.lesson.title`) }}
          </h3>
          <p class="text-sm leading-relaxed text-ink-soft">
            {{ $t(`story.chapters.${scene}.lesson.body`) }}
          </p>
          <BaseButton
            v-if="lessonMode"
            variant="paper"
            size="sm"
            class-name="mt-1 self-start"
            data-testid="lesson-practice-mode"
            @click="practiceLessonMode"
          >
            {{ $t("scene.practiceMode", { mode: $t(lessonMode.name) }) }}
            <PhArrowRight :size="15" aria-hidden="true" />
          </BaseButton>
        </section>

        <!-- Postcard offer (finale) -->
        <section
          v-else-if="step?.kind === 'postcard'"
          class="scene-line flex items-center gap-3"
          data-testid="scene-postcard"
        >
          <CharacterPortrait
            speaker="aya"
            expression="happy"
            class="size-22 shrink-0 rounded-2xl border border-paper-edge"
          />
          <div class="flex min-w-0 flex-1 flex-col gap-2">
            <p class="font-display text-base font-bold">
              {{ $t("scene.postcardPrompt") }}
            </p>
            <BaseButton
              variant="secondary"
              size="sm"
              :disabled="postcardStatus === 'working'"
              data-testid="make-postcard"
              @click="makePostcard"
            >
              {{
                postcardStatus === "working"
                  ? $t("sketchbook.postcardWorking")
                  : $t("sketchbook.postcard")
              }}
            </BaseButton>
            <p
              class="min-h-4 text-xs text-ink-muted"
              aria-live="polite"
              data-testid="postcard-status"
            >
              <template v-if="postcardStatus === 'saved'">{{
                $t("sketchbook.postcardSaved")
              }}</template>
              <template v-else-if="postcardStatus === 'failed'">{{
                $t("sketchbook.postcardFailed")
              }}</template>
            </p>
          </div>
        </section>

        <!-- Footer: progress dots, hint, primary action -->
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div
              v-if="step?.kind === 'line'"
              class="flex gap-1"
              aria-hidden="true"
            >
              <span
                v-for="i in step.total"
                :key="i"
                class="h-1.5 rounded-full"
                :class="
                  i - 1 === step.index
                    ? 'w-4 bg-terracotta'
                    : 'w-1.5 bg-paper-edge'
                "
              />
            </div>
            <p class="mt-1 hidden text-[11px] text-ink-muted sm:block">
              {{ step?.kind === "line" ? $t("scene.hint") : "" }}
            </p>
          </div>
          <BaseButton
            ref="primaryButton"
            variant="primary"
            size="sm"
            class-name="min-w-28"
            silent
            data-testid="scene-next"
            @click="advance"
          >
            {{
              step?.kind === "line" ? $t("scene.next") : $t("scene.continue")
            }}
          </BaseButton>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
@keyframes scene-in {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes line-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.scene-card {
  animation: scene-in 260ms var(--ease-studio);
}

.scene-line {
  animation: line-in 200ms var(--ease-studio);
}

.scene-banner {
  animation: banner-in 380ms var(--ease-studio);
}

.portrait-pop {
  animation: portrait-pop 220ms var(--ease-spring);
}

.typing-caret {
  animation: caret-blink 720ms steps(2, start) infinite;
}

@keyframes banner-in {
  from {
    opacity: 0;
    transform: scale(1.03);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes portrait-pop {
  from {
    transform: translateY(4px) scale(0.97);
  }
  to {
    transform: none;
  }
}

@keyframes caret-blink {
  to {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .scene-card,
  .scene-line,
  .scene-banner,
  .portrait-pop,
  .typing-caret {
    animation: none;
  }
}
</style>
