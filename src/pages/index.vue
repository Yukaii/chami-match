<script setup lang="ts">
import {
  PhBookOpen,
  PhCaretLeft,
  PhCaretRight,
  PhClockCounterClockwise,
  PhGearSix,
  PhLightning,
  PhMedal,
  PhQuestion,
  PhSun,
  PhTrophy,
} from "@phosphor-icons/vue";
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import { useI18n } from "vue-i18n";
import ChallengePopup from "../components/ChallengePopup.vue";
import BaseButton from "../components/base/BaseButton.vue";
import { useStoryProgress } from "../composables/useStoryProgress";
import { useStudioAudio } from "../composables/useStudioAudio";
import { useStudioProgression } from "../composables/useStudioProgression";
import { useGameStore } from "../stores/game";
import type { AnyColor, GameModeInfo, GameType } from "../types/game";
import {
  BOOK_SIZE,
  CHAPTER_MODE,
  planScenes,
  type SceneId,
} from "../utils/story";
import { sceneArt } from "../utils/storyArt";
import {
  FIXED_LIFE_MODES,
  historyColorCss,
  MODE_I18N,
  MODE_PIGMENT,
} from "../utils/studio";

const store = useGameStore();
const { t, tm } = useI18n();

// Story scenes load on demand, so the welcome page's bundle stays small.
const StoryScene = defineAsyncComponent(
  () => import("../components/StoryScene.vue"),
);

// Selected mode index, shared by the mobile carousel and desktop tabs.
const currentSlide = ref(0);
const modeCount = computed(() => store.gameModes.length);

const currentGameMode = computed(
  (): GameModeInfo => store.gameModes[currentSlide.value] ?? store.gameModes[0],
);

function modeDescKey(type: GameType) {
  return `gameModes.${MODE_I18N[type]}.description`;
}

// Display only; mirrors the store's maxLife getter for an unselected mode.
function livesFor(type: GameType) {
  return FIXED_LIFE_MODES.includes(type) ? 2 : store.preferences.maxLife || 5;
}

const lastGameMode = computed((): GameModeInfo => {
  const lastGameType = store.lastPlayedGameType;
  return (
    store.gameModes.find((mode) => mode.type === lastGameType) ??
    store.gameModes[0]
  );
});

function prepareMode(mode: GameModeInfo, rememberLast = true) {
  store.updateGameType(mode.type);
  if (rememberLast) {
    store.updateLastPlayedGameType(mode.type);
  }
  store.startOver();
}

function startGame() {
  prepareMode(currentGameMode.value, true);
}

function quickStartLastGame() {
  prepareMode(lastGameMode.value, false);
}

function openSettings() {
  store.settingsMode = "global";
  store.toggleSettingsPopup();
}

function openChallengePopup() {
  store.toggleChallengePopup();
}

// ---- Story: progress, Aya's idle lines, pending scenes ----
const story = useStoryProgress();
const progression = useStudioProgression();
const chapterTitle = computed(() =>
  t(`story.chapters.${story.chapter.value}.title`),
);
const chapterArt = computed(() =>
  sceneArt(story.complete.value ? "finale" : story.chapter.value),
);
const featuredModeType = computed(() => CHAPTER_MODE[story.chapter.value]);
const bookPercent = computed(
  () => `${Math.round((story.matched.value / BOOK_SIZE) * 100)}%`,
);
const nextChapterText = computed(() =>
  story.complete.value
    ? t("story.recap.complete")
    : story.chapter.value === 5
      ? t("story.recap.progress", {
          n: story.matched.value,
          total: BOOK_SIZE,
        })
      : t("story.recap.nextChapter", { n: story.remaining.value }),
);

// Aya's welcome line rotates through the current chapter's idle lines.
const IDLE_ROTATE_MS = 9000;
const idleTick = ref(Math.floor(Math.random() * 3));
const welcomeLine = computed(() => {
  const key = `story.chapters.${story.chapter.value}.idle`;
  const lines: unknown = tm(key);
  const count = Array.isArray(lines) ? lines.length : 0;
  if (!count) return t("studio.aya.welcome");
  return t(`${key}.${idleTick.value % count}`);
});
let idleTimer: ReturnType<typeof setInterval> | undefined;

// Scenes waiting for this visit (see planScenes); played one after
// another in a dialog, never during a round.
const sceneQueue = ref<SceneId[]>([]);

function playScenes(scenes: SceneId[]) {
  sceneQueue.value = scenes;
}

function onSceneDone(scene: SceneId) {
  store.markScenesSeen([scene]);
}

function onScenesClosed() {
  // Dismissing the dialog counts the rest of the queue as seen too; every
  // scene stays replayable from the sketchbook.
  store.markScenesSeen(sceneQueue.value);
  sceneQueue.value = [];
}

// ---- Studio stats derived from existing history (display only) ----
const matchedCount = computed(() => story.totalMatched.value);
const recentSwatches = computed(() =>
  store.history
    .filter((r) => r?.wasSuccess && r.type !== "difference")
    .slice(-6)
    .reverse()
    .map((r) =>
      historyColorCss(
        (r as { actualColor?: AnyColor }).actualColor ?? undefined,
        r.gameType,
      ),
    ),
);

// ---- Mobile carousel (native CSS scroll-snap) ----
const track = ref<HTMLElement | null>(null);

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function scrollToSlide(index: number, smooth = true) {
  const el = track.value;
  if (!el || !el.clientWidth) return;
  el.scrollTo({
    left: index * el.clientWidth,
    behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto",
  });
}

function goTo(index: number) {
  const n = modeCount.value;
  currentSlide.value = ((index % n) + n) % n; // wrap around
}

// A brush swish when a finger swipes to another mode. Programmatic scrolls
// (the arrow buttons, which already tap) stay quiet.
// Snap momentum keeps scrolling briefly after the finger lifts, so the
// swipe counts until shortly after touchend.
const { playBrushThrottled } = useStudioAudio();
let swipeUntil = 0;
function onTrackTouch(active: boolean) {
  swipeUntil = active ? Number.POSITIVE_INFINITY : performance.now() + 700;
}

let scrollFrame = 0;
function onTrackScroll() {
  cancelAnimationFrame(scrollFrame);
  scrollFrame = requestAnimationFrame(() => {
    const el = track.value;
    if (!el || !el.clientWidth) return;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    if (index !== currentSlide.value) {
      if (performance.now() < swipeUntil) playBrushThrottled();
      currentSlide.value = index;
    }
  });
}

// Keep the carousel in step when the index changes elsewhere (buttons,
// desktop tabs, initial last-played mode).
watch(currentSlide, (index) => {
  const el = track.value;
  if (el && Math.round(el.scrollLeft / (el.clientWidth || 1)) !== index) {
    scrollToSlide(index);
  }
});

function onTrackKeydown(event: KeyboardEvent) {
  if (event.key === "ArrowRight") {
    event.preventDefault();
    goTo(currentSlide.value + 1);
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    goTo(currentSlide.value - 1);
  }
}

// ---- Desktop mode tabs (roving tabindex) ----
const tabRefs = ref<HTMLElement[]>([]);

function onTabKeydown(event: KeyboardEvent) {
  const n = modeCount.value;
  let next: number | null = null;
  if (event.key === "ArrowRight") next = (currentSlide.value + 1) % n;
  else if (event.key === "ArrowLeft") next = (currentSlide.value - 1 + n) % n;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = n - 1;
  if (next === null) return;
  event.preventDefault();
  currentSlide.value = next;
  void nextTick(() => tabRefs.value[next]?.focus());
}

// Initialize to the last played game (if available)
onMounted(() => {
  const lastType = store.lastPlayedGameType;
  if (lastType) {
    const lastIndex = store.gameModes.findIndex(
      (mode) => mode.type === lastType,
    );
    if (lastIndex !== -1) {
      currentSlide.value = lastIndex;
    }
  }
  void nextTick(() => scrollToSlide(currentSlide.value, false));

  idleTimer = setInterval(() => idleTick.value++, IDLE_ROTATE_MS);

  const plan = planScenes(story.matched.value, store.storySeen);
  if (plan.markSeen.length) store.markScenesSeen(plan.markSeen);
  if (plan.play.length) playScenes(plan.play);
  // Invite links (?challengeCode=) are handled by ChallengePopup.
});

onBeforeUnmount(() => clearInterval(idleTimer));
</script>

<template>
  <div class="h-full overflow-y-auto">
    <div
      class="mx-auto grid min-h-full w-full max-w-xl grid-cols-1 content-start gap-3.5 px-4 pt-3.5 pb-6 max-lg:short:gap-2.5 max-lg:short:pt-2.5 max-lg:short:pb-4 lg:max-w-[1400px] lg:grid-cols-[330px_minmax(0,1fr)_280px] lg:grid-rows-[auto_1fr] lg:content-stretch lg:gap-5 lg:px-6 lg:py-6"
    >
      <!-- Mobile top bar (pinned while the page scrolls) -->
      <div
        class="sticky-bar -mx-4 -my-2 flex items-center justify-between px-4 py-2 lg:hidden"
      >
        <div class="flex items-center gap-2" aria-hidden="true">
          <span class="size-2.5 rounded-[3px] bg-terracotta" />
          <span class="size-2.5 rounded-[3px] bg-ochre-gold" />
          <span class="size-2.5 rounded-[3px] bg-sage" />
          <span class="font-display text-[15px] font-bold">{{
            $t("mainTitle")
          }}</span>
        </div>
        <div class="flex gap-1.5">
          <BaseButton
            variant="paper"
            size="sm"
            class-name="w-11 px-0"
            :aria-label="$t('settings.title')"
            @click="openSettings"
          >
            <PhGearSix :size="20" aria-hidden="true" />
          </BaseButton>
          <BaseButton
            variant="paper"
            size="sm"
            class-name="w-11 px-0"
            :aria-label="$t('about.title')"
            @click="store.toggleAboutPopup()"
          >
            <PhQuestion :size="20" aria-hidden="true" />
          </BaseButton>
        </div>
      </div>

      <!-- Title block (center column on desktop) -->
      <header
        class="text-center lg:col-start-2 lg:row-start-1 lg:flex lg:items-end lg:justify-between lg:px-1 lg:pt-1 lg:text-left"
      >
        <div>
          <div
            class="mb-1.5 flex items-center justify-center gap-2 lg:justify-start"
          >
            <span class="washi-tape -rotate-1">{{ $t("subtitle") }}</span>
          </div>
          <h1
            class="font-display text-[26px] leading-tight font-bold max-lg:short:text-[22px] lg:text-[38px] lg:leading-[1.1] lg:tracking-[-0.01em]"
          >
            {{ $t("mainTitle") }}
          </h1>
          <p class="mt-1 text-[13px] text-ink-soft lg:mt-1.5 lg:text-[15px]">
            {{ $t("description") }}
          </p>
        </div>
        <BaseButton
          variant="paper"
          size="sm"
          class-name="hidden lg:inline-flex"
          :to="lastGameMode.route"
          @click="quickStartLastGame"
        >
          <PhLightning :size="16" aria-hidden="true" />
          {{ $t("quickStart") }}
        </BaseButton>
      </header>

      <!-- Aya: compact banner on mobile, portrait card on desktop -->
      <aside
        class="paper-card flex items-center gap-2.5 px-3 py-2.5 max-lg:short:py-2 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:flex-col lg:items-stretch lg:gap-3.5 lg:p-5"
        :aria-label="$t('studio.partner')"
      >
        <div class="hidden text-center lg:-mt-2 lg:block">
          <span class="washi-tape -rotate-[1.5deg]">{{
            $t("studio.partner")
          }}</span>
        </div>
        <div
          class="size-14 shrink-0 lg:size-auto lg:overflow-hidden lg:rounded-2xl lg:border lg:border-paper-edge"
        >
          <CharacterPortrait
            speaker="aya"
            crop="face"
            lg-crop="bust"
            class="size-14 rounded-full border border-paper-edge lg:aspect-[3/2] lg:size-auto lg:w-full lg:rounded-none lg:border-0"
            data-testid="aya-portrait"
          />
        </div>
        <div
          class="min-w-0 flex-1 lg:flex-none lg:rounded-[14px] lg:border lg:border-paper-edge lg:bg-paper-hi lg:px-3.5 lg:py-2.5"
        >
          <!-- Mobile: Aya's short name shares its row with the story strip
               (chapter, progress, link to the book), so the banner keeps
               its height and the page still fits one screen. -->
          <div class="mb-0.5 flex items-center gap-2.5 lg:hidden">
            <strong class="shrink-0 text-xs text-accent-ink">{{
              $t("story.characters.aya")
            }}</strong>
            <RouterLink
              to="/sketchbook"
              class="story-strip -my-1 flex min-w-0 flex-1 items-center gap-1.5 rounded-lg py-1 text-[11px] font-bold text-ink-soft"
              :aria-label="`${$t('sketchbook.open')}: ${chapterTitle}, ${story.matched.value} / ${BOOK_SIZE}`"
              data-testid="story-strip"
            >
              <PhBookOpen
                :size="14"
                class="shrink-0 text-accent-ink"
                aria-hidden="true"
              />
              <span class="truncate">{{ chapterTitle }}</span>
              <span
                class="h-1.5 min-w-6 flex-1 overflow-hidden rounded-full bg-paper-edge"
                aria-hidden="true"
              >
                <span
                  class="block h-full rounded-full bg-ochre-gold"
                  :style="{ width: bookPercent }"
                />
              </span>
              <span class="shrink-0 font-mono tabular-nums"
                >{{ story.matched.value }}/{{ BOOK_SIZE }}</span
              >
            </RouterLink>
          </div>
          <strong class="mb-0.5 hidden text-xs text-accent-ink lg:block">{{
            $t("studio.aya.name")
          }}</strong>
          <p
            class="text-xs leading-snug text-ink-soft lg:text-[13px]"
            data-testid="welcome-line"
          >
            {{ welcomeLine }}
          </p>
        </div>

        <div
          class="hidden rounded-[14px] border border-paper-edge bg-paper-warm px-3.5 py-3 lg:mt-auto lg:block"
        >
          <RouterLink
            v-if="chapterArt"
            to="/sketchbook"
            class="mb-2.5 hidden overflow-hidden rounded-[10px] border border-paper-edge bg-paper-hi lg:block short:hidden"
            tabindex="-1"
            aria-hidden="true"
          >
            <img
              :src="chapterArt.src"
              :srcset="chapterArt.srcset"
              sizes="280px"
              alt=""
              width="640"
              height="357"
              decoding="async"
              class="aspect-[16/7] w-full object-cover transition-transform duration-300 hover:scale-[1.03] dark:brightness-90"
            />
          </RouterLink>
          <div class="mb-2.5 flex flex-col gap-1.5" data-testid="story-card">
            <div class="flex items-baseline justify-between gap-2">
              <span class="text-[11px] font-bold text-ink-muted">{{
                $t("sketchbook.chapterLabel", { n: story.chapter.value })
              }}</span>
              <span class="font-mono text-xs font-semibold text-sage-ink"
                >{{ story.matched.value }}/{{ BOOK_SIZE }}</span
              >
            </div>
            <strong class="font-display text-sm leading-tight">{{
              chapterTitle
            }}</strong>
            <div
              class="h-1.5 overflow-hidden rounded-full bg-paper-edge"
              aria-hidden="true"
            >
              <div
                class="h-full rounded-full bg-ochre-gold"
                :style="{ width: bookPercent }"
              />
            </div>
            <p class="text-[11px] leading-snug text-ink-muted">
              {{ nextChapterText }}
            </p>
            <RouterLink
              to="/sketchbook"
              class="story-link inline-flex items-center gap-1.5 self-start text-xs font-bold text-accent-ink"
              data-testid="sketchbook-link"
            >
              <PhBookOpen :size="15" aria-hidden="true" />
              {{ $t("sketchbook.open") }}
              <span aria-hidden="true">→</span>
            </RouterLink>
          </div>
          <div class="mb-2 flex items-center justify-between">
            <span class="text-xs font-bold">{{
              $t("studio.matchedCount")
            }}</span>
            <span class="font-mono text-xs font-semibold text-sage-ink">{{
              matchedCount
            }}</span>
          </div>
          <template v-if="recentSwatches.length">
            <div class="mb-1.5 text-xs text-ink-muted">
              {{ $t("studio.recentSwatches") }}
            </div>
            <div class="grid grid-cols-6 gap-1.5" aria-hidden="true">
              <span
                v-for="(swatch, i) in recentSwatches"
                :key="i"
                class="h-9 rounded-[7px] border-2 border-white shadow-[0_1px_4px_rgb(44_38_35/0.14)] dark:border-[#3a332e]"
                :style="{ background: swatch }"
              />
            </div>
          </template>
          <p v-else class="text-xs text-ink-muted">
            {{ $t("studio.welcomeHint") }}
          </p>
        </div>
      </aside>

      <!-- ===== Mobile: mode carousel (scroll-snap) ===== -->
      <section
        class="paper-card relative p-4 short:p-3 lg:hidden"
        aria-roledescription="carousel"
        :aria-label="$t('studio.modes')"
      >
        <div class="mb-3 flex items-center justify-between short:mb-1.5">
          <BaseButton
            variant="paper"
            size="sm"
            class-name="w-11 px-0"
            :aria-label="$t('studio.prevMode')"
            @click="goTo(currentSlide - 1)"
          >
            <PhCaretLeft :size="18" aria-hidden="true" />
          </BaseButton>
          <span class="washi-tape" aria-live="polite">{{
            $t("studio.modeCounter", {
              n: currentSlide + 1,
              total: modeCount,
            })
          }}</span>
          <BaseButton
            variant="paper"
            size="sm"
            class-name="w-11 px-0"
            :aria-label="$t('studio.nextMode')"
            @click="goTo(currentSlide + 1)"
          >
            <PhCaretRight :size="18" aria-hidden="true" />
          </BaseButton>
        </div>

        <div
          ref="track"
          class="mode-track flex snap-x snap-mandatory overflow-x-auto"
          tabindex="0"
          :aria-label="$t('studio.modes')"
          @scroll.passive="onTrackScroll"
          @touchstart.passive="onTrackTouch(true)"
          @touchend.passive="onTrackTouch(false)"
          @touchcancel.passive="onTrackTouch(false)"
          @keydown="onTrackKeydown"
        >
          <div
            v-for="(mode, index) in store.gameModes"
            :key="mode.type"
            class="w-full shrink-0 snap-center px-1.5 py-1 text-center"
            role="group"
            aria-roledescription="slide"
            :aria-label="`${index + 1} / ${modeCount}`"
            :aria-hidden="index !== currentSlide"
          >
            <div
              class="mx-auto mb-3 flex size-[86px] items-center short:mb-2 short:size-16 justify-center rounded-2xl border-[3px] border-white text-white shadow-[0_6px_14px_rgb(44_38_35/0.16)] dark:border-[#3a332e]"
              :style="{ background: MODE_PIGMENT[mode.type] }"
              aria-hidden="true"
              v-html="mode.icon"
            />
            <h2 class="mb-1.5 font-display text-[21px] font-bold">
              {{ $t(mode.name) }}
            </h2>
            <p class="min-h-10 text-[13px] text-ink-soft">
              {{ $t(modeDescKey(mode.type)) }}
            </p>
            <div class="mt-2 flex justify-center gap-2">
              <span class="stat-pill">
                <span aria-hidden="true">♥</span>
                {{ $t("studio.livesCount", { n: livesFor(mode.type) }) }}
              </span>
            </div>
          </div>
        </div>

        <div
          class="mt-3.5 flex justify-center gap-[7px] short:mt-2"
          aria-hidden="true"
        >
          <span
            v-for="(mode, index) in store.gameModes"
            :key="mode.type"
            class="h-2 rounded-full transition-all duration-200"
            :class="
              index === currentSlide
                ? 'w-[22px] bg-terracotta'
                : 'w-2 bg-[#d4c8b6] dark:bg-[#5a514a]'
            "
          />
        </div>
      </section>

      <!-- Mobile: Start + secondary actions -->
      <div class="flex flex-col gap-2.5 lg:hidden">
        <BaseButton
          variant="primary"
          size="lg"
          full-width
          :to="currentGameMode.route"
          @click="startGame"
        >
          {{ $t("start") }}
        </BaseButton>
        <div class="grid grid-cols-2 gap-2.5">
          <BaseButton
            v-if="store.isServerAvailable"
            variant="secondary"
            @click="openChallengePopup"
          >
            <PhTrophy :size="18" aria-hidden="true" />
            {{ $t("challenge.title") }}
          </BaseButton>
          <p
            v-else
            class="flex items-center justify-center rounded-xl border border-dashed border-paper-edge px-2 text-center text-xs text-ink-muted"
          >
            {{ $t("serverUnavailableShort") }}
          </p>
          <BaseButton
            variant="paper"
            :to="lastGameMode.route"
            @click="quickStartLastGame"
          >
            <PhLightning :size="18" aria-hidden="true" />
            {{ $t("studio.quickStartShort") }}
          </BaseButton>
          <!-- Settings and About live in the top bar's icon buttons. -->
        </div>
      </div>

      <!-- ===== Desktop: all modes as swatch tabs + detail card ===== -->
      <section
        class="hidden min-h-0 flex-col gap-4 lg:col-start-2 lg:row-start-2 lg:flex"
        :aria-label="$t('studio.modes')"
      >
        <div
          class="grid gap-2.5"
          :style="{
            gridTemplateColumns: `repeat(${modeCount}, minmax(0, 1fr))`,
          }"
          role="tablist"
          :aria-label="$t('studio.modes')"
        >
          <button
            v-for="(mode, index) in store.gameModes"
            :id="`mode-tab-${mode.type}`"
            :key="mode.type"
            ref="tabRefs"
            type="button"
            role="tab"
            class="mode-tab flex flex-col items-center gap-2 rounded-[14px] border-[1.5px] px-2 pt-2.5 pb-3 text-center"
            :class="index === currentSlide ? 'is-active' : ''"
            :aria-selected="index === currentSlide"
            aria-controls="mode-panel"
            :tabindex="index === currentSlide ? 0 : -1"
            @click="currentSlide = index"
            @keydown="onTabKeydown"
          >
            <span
              class="mode-chip flex h-[46px] w-full items-center justify-center rounded-[9px] text-white"
              :style="{ background: MODE_PIGMENT[mode.type] }"
              aria-hidden="true"
              v-html="mode.icon"
            />
            <span class="text-xs leading-tight font-bold">{{
              $t(mode.name)
            }}</span>
          </button>
        </div>

        <div
          id="mode-panel"
          class="paper-card flex flex-1 flex-col gap-3.5 px-[22px] py-5"
          role="tabpanel"
          :aria-labelledby="`mode-tab-${currentGameMode.type}`"
        >
          <div class="flex items-start justify-between gap-4">
            <div class="flex items-center gap-3.5">
              <div
                class="mode-chip flex size-[68px] shrink-0 items-center justify-center rounded-[14px] border-[3px] border-white text-white shadow-[0_4px_12px_rgb(44_38_35/0.16)] dark:border-[#3a332e]"
                :style="{ background: MODE_PIGMENT[currentGameMode.type] }"
                aria-hidden="true"
                v-html="currentGameMode.icon"
              />
              <div>
                <h2
                  class="flex flex-wrap items-center gap-2 font-display text-[26px] font-bold"
                >
                  {{ $t(currentGameMode.name) }}
                  <span
                    v-if="currentGameMode.type === featuredModeType"
                    class="washi-tape -rotate-1 font-sans"
                  >
                    {{ $t("studio.chapterPick", { n: story.chapter.value }) }}
                  </span>
                </h2>
                <p class="text-sm text-ink-soft">
                  {{ $t(modeDescKey(currentGameMode.type)) }}
                </p>
              </div>
            </div>
            <span class="stat-pill shrink-0">
              <span aria-hidden="true">♥</span>
              {{
                $t("studio.livesCount", { n: livesFor(currentGameMode.type) })
              }}
            </span>
          </div>

          <!-- Mat preview (achromatic board, decorative chips) -->
          <div
            class="flex items-center justify-between gap-4 rounded-[14px] border-[1.5px] border-mat-border bg-mat px-5 py-4"
          >
            <div class="flex items-center gap-3">
              <span
                class="block size-[52px] rounded-[9px] border border-black/12"
                :style="{ background: MODE_PIGMENT[currentGameMode.type] }"
                aria-hidden="true"
              />
              <span class="text-lg text-mat-ink-muted" aria-hidden="true"
                >→</span
              >
              <span
                class="block size-[52px] rounded-[9px] border border-black/12 opacity-85"
                :style="{ background: MODE_PIGMENT[currentGameMode.type] }"
                aria-hidden="true"
              />
              <div class="ml-1.5">
                <div class="mat-pill mb-1">{{ $t("studio.matPreview") }}</div>
                <div class="mat-pill font-normal">
                  {{ $t("studio.matPreviewSub") }}
                </div>
              </div>
            </div>
          </div>

          <div class="mt-auto flex items-center justify-between gap-4 pt-1.5">
            <p class="text-xs text-ink-soft">{{ $t("studio.welcomeHint") }}</p>
            <BaseButton
              variant="primary"
              size="lg"
              class-name="min-w-[210px]"
              :to="currentGameMode.route"
              @click="startGame"
            >
              {{ $t("startGame") }}
            </BaseButton>
          </div>
        </div>
      </section>

      <!-- ===== Desktop right column: challenges + studio shelf ===== -->
      <aside
        class="hidden min-h-0 flex-col gap-3.5 lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:flex"
        :aria-label="$t('studio.shelf')"
      >
        <div class="paper-card flex flex-col gap-3 p-[18px]">
          <h2
            class="flex items-center gap-1.5 font-display text-base font-bold"
          >
            <PhTrophy :size="18" aria-hidden="true" />
            {{ $t("challengeFriends") }}
          </h2>
          <p class="text-xs text-ink-soft">{{ $t("studio.challengePitch") }}</p>
          <ul
            v-if="store.joinedChallenges.length"
            class="paper-well flex flex-col gap-1.5 px-3 py-2.5 text-xs"
          >
            <li
              v-for="challenge in store.joinedChallenges.slice(0, 3)"
              :key="challenge.id"
              class="flex items-center justify-between gap-2"
            >
              <strong class="truncate">{{ challenge.name }}</strong>
              <span class="font-mono text-ink-muted">{{
                challenge.accessCode
              }}</span>
            </li>
          </ul>
          <BaseButton
            v-if="store.isServerAvailable"
            variant="secondary"
            full-width
            @click="openChallengePopup"
          >
            {{ $t("challenge.title") }}
          </BaseButton>
          <p v-else class="text-xs text-ink-muted">
            {{ $t("serverUnavailableShort") }}
          </p>
        </div>

        <div class="paper-card flex flex-1 flex-col gap-2.5 p-[18px]">
          <h2 class="font-display text-[15px] font-bold">
            {{ $t("studio.shelf") }}
          </h2>
          <!-- Painter rank, daily practice & studio stamps summary -->
          <RouterLink
            to="/sketchbook?tab=stamps"
            class="paper-well flex flex-col gap-1.5 px-3 py-2.5 text-xs transition-colors hover:bg-paper-hi"
            data-testid="home-progression-card"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="inline-flex items-center gap-1.5 font-bold text-ink">
                <span
                  class="inline-block size-2.5 rounded-full"
                  :style="{ background: progression.rank.value.current.accent }"
                  aria-hidden="true"
                />
                {{
                  $t(
                    `progression.ranks.${progression.rank.value.current.id}.name`,
                  )
                }}
              </span>
              <span class="font-mono text-[11px] font-semibold text-ink-muted"
                >Lv.{{ progression.rank.value.level }}</span
              >
            </div>
            <div
              class="flex items-center justify-between gap-2 text-[11px] text-ink-soft"
            >
              <span class="inline-flex items-center gap-1">
                <PhSun :size="13" class="text-ochre-gold" aria-hidden="true" />
                {{ $t("progression.dailyShort") }}
                <strong class="font-mono tabular-nums"
                  >{{
                    Math.min(
                      progression.daily.value.todayMatched,
                      progression.daily.value.goal,
                    )
                  }}/{{ progression.daily.value.goal }}</strong
                >
              </span>
              <span class="inline-flex items-center gap-1">
                <PhMedal :size="13" class="text-sage-ink" aria-hidden="true" />
                <strong class="font-mono tabular-nums"
                  >{{ progression.unlockedCount.value }}/{{
                    progression.totalAchievements.value
                  }}</strong
                >
              </span>
            </div>
          </RouterLink>
          <BaseButton
            variant="paper"
            full-width
            class-name="justify-start"
            @click="openSettings"
          >
            <PhGearSix :size="18" aria-hidden="true" />
            {{ $t("settings.title") }}
            <span class="ml-auto font-sans text-xs font-normal text-ink-muted">
              {{ store.colorSpace.toUpperCase() }} · Δ{{ store.precision }}
            </span>
          </BaseButton>
          <BaseButton
            variant="paper"
            full-width
            class-name="justify-start"
            @click="store.toggleRecordPopup()"
          >
            <PhClockCounterClockwise :size="18" aria-hidden="true" />
            {{ $t("gameRecord.title") }}
          </BaseButton>
          <BaseButton
            variant="paper"
            full-width
            class-name="justify-start"
            @click="store.toggleAboutPopup()"
          >
            <PhQuestion :size="18" aria-hidden="true" />
            {{ $t("about.title") }}
          </BaseButton>
        </div>
      </aside>
    </div>

    <!-- Direct mode links so crawlers and screen readers can reach every mode -->
    <nav class="sr-only" :aria-label="$t('studio.modes')">
      <ul>
        <li v-for="mode in store.gameModes" :key="mode.type">
          <RouterLink :to="mode.route" @click="prepareMode(mode)">
            {{ $t(mode.name) }}
          </RouterLink>
        </li>
      </ul>
    </nav>

    <ChallengePopup />
    <StoryScene
      v-if="sceneQueue.length"
      :scenes="sceneQueue"
      @scene-done="onSceneDone"
      @close="onScenesClosed"
    />
  </div>
</template>

<style scoped>
.mode-track {
  scrollbar-width: none;
  overscroll-behavior-x: contain;
}

.mode-track::-webkit-scrollbar {
  display: none;
}

/* Store icons ship as 32px; the desktop tab chips use 26px. */
.mode-chip :deep(svg) {
  width: 26px;
  height: 26px;
}

.story-link:hover,
.story-strip:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.mode-tab {
  background: var(--color-paper);
  border-color: var(--color-paper-edge);
  box-shadow: 0 2px 5px rgb(44 38 35 / 0.06);
  cursor: pointer;
  transition:
    transform 180ms var(--ease-spring),
    border-color 140ms ease,
    box-shadow 180ms ease;
}

.mode-tab:hover {
  transform: translateY(-3px);
}

.mode-tab.is-active {
  border-color: var(--color-terracotta);
  background: var(--color-paper-hi);
  box-shadow: 0 6px 16px rgb(166 77 47 / 0.16);
  transform: translateY(-4px);
}

@media (prefers-reduced-motion: reduce) {
  .mode-tab:hover,
  .mode-tab.is-active {
    transform: none;
  }
}
</style>
