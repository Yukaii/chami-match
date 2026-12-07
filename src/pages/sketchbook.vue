<script setup lang="ts">
// The exhibition swatch book: 100 squares grouped by chapter, filled in
// the order the player matched them. Not a judging surface (no mat), so it
// may scroll. Scenes can be replayed from here; once the book is full the
// postcard can be made here too.
import {
  PhArrowLeft,
  PhArrowRight,
  PhBookOpen,
  PhCheck,
  PhFire,
  PhLock,
  PhMedal,
  PhPlay,
  PhSun,
  PhX,
} from "@phosphor-icons/vue";
import { computed, defineAsyncComponent, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import BaseButton from "../components/base/BaseButton.vue";
import { usePostcard } from "../composables/usePostcard";
import {
  useStoryProgress,
  type BookSwatch,
} from "../composables/useStoryProgress";
import { useStudioAudio } from "../composables/useStudioAudio";
import { useStudioProgression } from "../composables/useStudioProgression";
import { useGameStore } from "../stores/game";
import {
  BOOK_SIZE,
  CHAPTER_MODE,
  CHAPTER_THRESHOLDS,
  CHAPTERS,
  chapterRange,
  type ChapterNumber,
  type SceneId,
} from "../utils/story";
import { sceneArt } from "../utils/storyArt";
import { MODE_I18N, MODE_PIGMENT } from "../utils/studio";

const StoryScene = defineAsyncComponent(
  () => import("../components/StoryScene.vue"),
);

const { t, locale } = useI18n();
const route = useRoute();
const router = useRouter();
const store = useGameStore();
const story = useStoryProgress();
const progression = useStudioProgression();
const { play } = useStudioAudio();
const { status: postcardStatus, makePostcard } = usePostcard();

type JournalTab = "book" | "stamps";
const activeTab = ref<JournalTab>(
  route.query.tab === "stamps" ? "stamps" : "book",
);
watch(
  () => route.query.tab,
  (tab) => {
    if (tab === "stamps") activeTab.value = "stamps";
    else if (tab === "book") activeTab.value = "book";
  },
);

function selectTab(tab: JournalTab) {
  if (activeTab.value === tab) return;
  play("pageTurn");
  activeTab.value = tab;
  void router.replace({ query: tab === "stamps" ? { tab: "stamps" } : {} });
}

const dailyPercent = computed(() => {
  const { todayMatched, goal } = progression.daily.value;
  return `${Math.min(100, Math.round((todayMatched / Math.max(1, goal)) * 100))}%`;
});

useHead({ title: () => `${t("sketchbook.title")} · ${t("mainTitle")}` });

interface Square {
  number: number;
  swatch: BookSwatch | null;
}

const chapters = computed(() =>
  CHAPTERS.map((chapter) => {
    const [start, end] = chapterRange(chapter);
    const squares: Square[] = [];
    for (let i = start; i < end; i++) {
      squares.push({ number: i + 1, swatch: story.swatches.value[i] ?? null });
    }
    const unlocked = story.isUnlocked(chapter);
    const modeType = CHAPTER_MODE[chapter];
    const modeInfo = store.gameModes.find((m) => m.type === modeType) ?? null;
    return {
      chapter,
      unlocked,
      current: unlocked && story.chapter.value === chapter,
      art: sceneArt(chapter),
      modeInfo,
      filled: squares.filter((s) => s.swatch).length,
      squares,
    };
  }),
);

// Interactive swatch inspector: clicking any filled square pins its detail
// card open inside that chapter.
const inspectedNumber = ref<number | null>(null);
const inspectedChapter = ref<ChapterNumber | null>(null);

const inspectedSwatch = computed<BookSwatch | null>(() => {
  if (inspectedNumber.value === null) return null;
  return story.swatches.value[inspectedNumber.value - 1] ?? null;
});

function inspectSquare(chapter: ChapterNumber, square: Square) {
  if (!square.swatch) return;
  if (inspectedNumber.value === square.number) {
    inspectedNumber.value = null;
    inspectedChapter.value = null;
    return;
  }
  play("swatchPin");
  inspectedNumber.value = square.number;
  inspectedChapter.value = chapter;
}

function closeInspector() {
  inspectedNumber.value = null;
  inspectedChapter.value = null;
}

function formatSwatchDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat(locale.value, {
      month: "short",
      day: "numeric",
    }).format(new Date(ts));
  } catch {
    return "";
  }
}

function practiceChapterMode(chapter: ChapterNumber) {
  const modeType = CHAPTER_MODE[chapter];
  const mode = store.gameModes.find((m) => m.type === modeType);
  if (!mode) return;
  store.updateGameType(mode.type);
  store.updateLastPlayedGameType(mode.type);
  store.startOver();
  void router.push(mode.route);
}

const progressPercent = computed(
  () => `${Math.round((story.matched.value / BOOK_SIZE) * 100)}%`,
);

function squareLabel(square: Square) {
  const s = square.swatch;
  if (!s) return t("sketchbook.squareEmpty", { n: square.number });
  if (s.delta !== null) {
    return t(s.gold ? "sketchbook.squareDeltaGold" : "sketchbook.squareDelta", {
      n: square.number,
      d: s.delta,
    });
  }
  return t(s.gold ? "sketchbook.squareGold" : "sketchbook.squareMatched", {
    n: square.number,
  });
}

// ---- Replaying scenes ----
const replaying = ref<SceneId | null>(null);

function replay(scene: SceneId) {
  replaying.value = scene;
}

function lockedText(chapter: ChapterNumber) {
  return t("sketchbook.locked", { n: CHAPTER_THRESHOLDS[chapter] });
}
</script>

<template>
  <div class="h-full overflow-y-auto">
    <div
      class="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 pt-3.5 pb-10 lg:px-6 lg:pt-6"
    >
      <!-- Top bar: a direct child of the page column, not the header, so
           it stays pinned for the whole page (a sticky element is released
           once its parent scrolls away). -mb-3 keeps the old 12px gap. -->
      <div
        class="sticky-bar -mx-4 -mt-2 -mb-3 flex items-center justify-between gap-2 px-4 py-2 lg:-mx-6 lg:px-6"
      >
        <RouterLink
          to="/"
          class="studio-link inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border border-paper-edge bg-paper px-3 text-sm font-bold"
          data-testid="sketchbook-back"
        >
          <PhArrowLeft :size="16" aria-hidden="true" />
          {{ $t("sketchbook.back") }}
        </RouterLink>
        <span class="washi-tape rotate-1">{{
          $t("story.postcard.title")
        }}</span>
      </div>

      <!-- Header -->
      <header class="flex flex-col gap-3">
        <div class="paper-card flex flex-col gap-3 p-4 lg:p-5">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h1
                class="flex items-center gap-2 font-display text-2xl font-bold lg:text-3xl"
              >
                <PhBookOpen
                  :size="26"
                  class="shrink-0 text-accent-ink"
                  aria-hidden="true"
                />
                {{ $t("sketchbook.title") }}
              </h1>
              <p
                class="mt-1 text-sm text-ink-soft"
                data-testid="sketchbook-progress"
              >
                {{
                  $t("story.recap.progress", {
                    n: story.matched.value,
                    total: BOOK_SIZE,
                  })
                }}
              </p>
            </div>
            <span
              class="stat-pill shrink-0"
              data-testid="sketchbook-gold"
              :data-gold="story.goldCount.value"
            >
              <span class="text-ochre-gold" aria-hidden="true">★</span>
              {{ $t("sketchbook.goldCount", { n: story.goldCount.value }) }}
            </span>
          </div>
          <div
            class="h-2 overflow-hidden rounded-full bg-paper-edge"
            role="progressbar"
            :aria-valuenow="story.matched.value"
            aria-valuemin="0"
            :aria-valuemax="BOOK_SIZE"
            :aria-label="$t('sketchbook.storyProgress')"
          >
            <div
              class="h-full rounded-full bg-ochre-gold"
              :style="{ width: progressPercent }"
            />
          </div>
          <p class="text-sm font-bold text-accent-ink">
            {{
              story.complete.value
                ? $t("story.recap.complete")
                : $t("story.recap.nextChapter", {
                    n: story.remaining.value,
                  })
            }}
          </p>
          <div class="flex flex-wrap gap-2">
            <BaseButton
              variant="paper"
              size="sm"
              data-testid="replay-prologue"
              @click="replay('prologue')"
            >
              <PhPlay :size="14" aria-hidden="true" />
              {{ $t("sketchbook.prologue") }}
            </BaseButton>
            <template v-if="story.complete.value">
              <BaseButton
                variant="paper"
                size="sm"
                data-testid="replay-finale"
                @click="replay('finale')"
              >
                <PhPlay :size="14" aria-hidden="true" />
                {{ $t("sketchbook.finale") }}
              </BaseButton>
              <BaseButton
                variant="secondary"
                size="sm"
                :disabled="postcardStatus === 'working'"
                data-testid="sketchbook-postcard"
                @click="makePostcard"
              >
                {{
                  postcardStatus === "working"
                    ? $t("sketchbook.postcardWorking")
                    : $t("sketchbook.postcard")
                }}
              </BaseButton>
            </template>
          </div>
          <p
            v-if="postcardStatus === 'saved' || postcardStatus === 'failed'"
            class="text-xs text-ink-muted"
            aria-live="polite"
          >
            {{
              postcardStatus === "saved"
                ? $t("sketchbook.postcardSaved")
                : $t("sketchbook.postcardFailed")
            }}
          </p>

          <!-- Compact Studio Rank + Daily Ritual + Stamps strip -->
          <div
            class="grid grid-cols-1 gap-2 border-t border-paper-edge pt-3 sm:grid-cols-3"
          >
            <div class="paper-well flex items-center gap-2.5 px-3 py-2">
              <span
                class="flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                :style="{ background: progression.rank.value.current.accent }"
                aria-hidden="true"
              >
                Lv.{{ progression.rank.value.level }}
              </span>
              <div class="min-w-0 flex-1">
                <div class="text-[11px] font-bold text-ink-muted">
                  {{ $t("progression.rankLabel") }}
                </div>
                <div class="truncate font-display text-sm font-bold">
                  {{
                    $t(
                      `progression.ranks.${progression.rank.value.current.id}.name`,
                    )
                  }}
                </div>
              </div>
            </div>

            <div class="paper-well flex items-center gap-2.5 px-3 py-2">
              <span
                class="flex size-8 shrink-0 items-center justify-center rounded-full bg-ochre-soft text-ochre"
                aria-hidden="true"
              >
                <PhSun :size="18" weight="fill" />
              </span>
              <div class="min-w-0 flex-1">
                <div
                  class="flex items-center justify-between gap-1 text-[11px] font-bold text-ink-muted"
                >
                  <span>{{ $t("progression.dailyShort") }}</span>
                  <span class="font-mono tabular-nums">
                    {{
                      Math.min(
                        progression.daily.value.todayMatched,
                        progression.daily.value.goal,
                      )
                    }}/{{ progression.daily.value.goal }}
                  </span>
                </div>
                <div
                  class="mt-1 h-1.5 overflow-hidden rounded-full bg-paper-edge"
                  aria-hidden="true"
                >
                  <div
                    class="h-full rounded-full bg-ochre-gold transition-all duration-300"
                    :style="{ width: dailyPercent }"
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              class="paper-well flex cursor-pointer items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-paper-hi"
              data-testid="open-stamps-summary"
              @click="selectTab('stamps')"
            >
              <span
                class="flex size-8 shrink-0 items-center justify-center rounded-full bg-sage-soft text-sage-ink"
                aria-hidden="true"
              >
                <PhMedal :size="18" weight="fill" />
              </span>
              <div class="min-w-0 flex-1">
                <div class="text-[11px] font-bold text-ink-muted">
                  {{ $t("progression.stampsTitle") }}
                </div>
                <div class="font-mono text-sm font-bold tabular-nums">
                  {{ progression.unlockedCount.value }} /
                  {{ progression.totalAchievements.value }}
                </div>
              </div>
            </button>
          </div>
        </div>

        <!-- Tab switcher: 100-Swatch Book vs. Studio Stamps & Mastery -->
        <div
          class="inline-flex self-start gap-1 rounded-xl border border-paper-edge bg-paper-warm p-1"
          role="tablist"
          :aria-label="$t('sketchbook.title')"
        >
          <button
            type="button"
            role="tab"
            class="min-h-10 cursor-pointer rounded-[9px] px-4 text-sm font-bold transition-colors"
            :class="
              activeTab === 'book'
                ? 'bg-paper text-ink shadow-xs'
                : 'text-ink-soft hover:text-ink'
            "
            :aria-selected="activeTab === 'book'"
            data-testid="tab-book"
            @click="selectTab('book')"
          >
            {{ $t("sketchbook.tabBook") }}
          </button>
          <button
            type="button"
            role="tab"
            class="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[9px] px-4 text-sm font-bold transition-colors"
            :class="
              activeTab === 'stamps'
                ? 'bg-paper text-ink shadow-xs'
                : 'text-ink-soft hover:text-ink'
            "
            :aria-selected="activeTab === 'stamps'"
            data-testid="tab-stamps"
            @click="selectTab('stamps')"
          >
            {{ $t("sketchbook.tabStamps") }}
            <span
              class="rounded-md bg-ochre-soft px-1.5 py-0.5 font-mono text-[11px] text-ochre tabular-nums"
              >{{ progression.unlockedCount.value }}/{{
                progression.totalAchievements.value
              }}</span
            >
          </button>
        </div>
      </header>

      <!-- ============ TAB 1: 100-SWATCH STORY BOOK ============ -->
      <template v-if="activeTab === 'book'">
        <!-- Chapters -->
        <section
          v-for="ch in chapters"
          :key="ch.chapter"
          class="paper-card flex flex-col gap-3 p-4 lg:p-5"
          :class="{ 'is-locked': !ch.unlocked, 'is-current': ch.current }"
          :aria-labelledby="`chapter-${ch.chapter}-title`"
          data-testid="sketchbook-chapter"
          :data-chapter="ch.chapter"
          :data-locked="!ch.unlocked"
        >
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="text-[11px] font-bold tracking-wide text-ink-muted">
                {{ $t(`story.chapters.${ch.chapter}.sketchbookHeader`) }}
              </div>
              <h2
                :id="`chapter-${ch.chapter}-title`"
                class="font-display text-lg font-bold"
              >
                {{ $t(`story.chapters.${ch.chapter}.title`) }}
              </h2>
              <p v-if="ch.unlocked" class="text-sm text-ink-soft">
                {{ $t(`story.chapters.${ch.chapter}.subtitle`) }}
              </p>
              <p
                v-else
                class="flex items-center gap-1.5 text-sm text-ink-muted"
                data-testid="locked-note"
              >
                <PhLock :size="14" aria-hidden="true" />
                {{ lockedText(ch.chapter) }}
              </p>
            </div>
            <div class="flex items-center gap-2">
              <span class="font-mono text-xs text-ink-muted tabular-nums"
                >{{ ch.filled }}/{{ ch.squares.length }}</span
              >
              <BaseButton
                v-if="ch.unlocked"
                variant="paper"
                size="sm"
                :data-testid="`replay-chapter-${ch.chapter}`"
                @click="replay(ch.chapter)"
              >
                <PhPlay :size="14" aria-hidden="true" />
                {{ $t("sketchbook.replay") }}
              </BaseButton>
            </div>
          </div>

          <img
            v-if="ch.unlocked && ch.art"
            :src="ch.art.src"
            :srcset="ch.art.srcset"
            sizes="(min-width: 768px) 720px, 100vw"
            alt=""
            width="1280"
            height="714"
            loading="lazy"
            decoding="async"
            class="aspect-[21/8] w-full rounded-xl border border-paper-edge bg-paper-hi object-cover dark:brightness-90"
            data-testid="chapter-banner"
          />

          <!-- Chapter studio note (color-perception lesson) & mode shortcut -->
          <details
            v-if="ch.unlocked"
            class="paper-well px-3.5 py-2.5 text-sm"
            data-testid="chapter-lesson"
          >
            <summary
              class="flex cursor-pointer list-none items-center justify-between gap-2 font-bold text-ochre"
            >
              <span>
                <span aria-hidden="true">✎</span>
                {{ $t("scene.lessonLabel") }} ·
                <span class="text-ink">{{
                  $t(`story.chapters.${ch.chapter}.lesson.title`)
                }}</span>
              </span>
              <span class="text-xs font-semibold text-ink-muted">{{
                $t("sketchbook.readNote")
              }}</span>
            </summary>
            <p class="mt-2 leading-relaxed text-ink-soft">
              {{ $t(`story.chapters.${ch.chapter}.lesson.body`) }}
            </p>
            <BaseButton
              v-if="ch.modeInfo"
              variant="paper"
              size="sm"
              class-name="mt-2.5"
              @click="practiceChapterMode(ch.chapter)"
            >
              {{ $t("scene.practiceMode", { mode: $t(ch.modeInfo.name) }) }}
              <PhArrowRight :size="14" aria-hidden="true" />
            </BaseButton>
          </details>

          <ol class="book-grid grid grid-cols-10 gap-1.5 sm:gap-2">
            <li
              v-for="square in ch.squares"
              :key="square.number"
              class="book-square relative aspect-square rounded-md"
              :class="[
                square.swatch
                  ? square.swatch.color
                    ? 'is-filled'
                    : 'is-filled is-delta'
                  : 'is-empty',
                inspectedNumber === square.number ? 'is-inspected' : '',
              ]"
              :style="
                square.swatch?.color ? { background: square.swatch.color } : {}
              "
              :aria-label="square.swatch ? undefined : squareLabel(square)"
              :data-gold="square.swatch?.gold ? 'true' : undefined"
              data-testid="book-square"
            >
              <button
                v-if="square.swatch"
                type="button"
                class="absolute inset-0 flex cursor-pointer items-center justify-center rounded-md"
                :aria-label="squareLabel(square)"
                :aria-pressed="inspectedNumber === square.number"
                @click="inspectSquare(ch.chapter, square)"
              >
                <span
                  v-if="square.swatch.delta != null"
                  class="font-mono text-[9px] font-semibold text-white sm:text-[11px]"
                  aria-hidden="true"
                  >Δ{{ square.swatch.delta }}</span
                >
              </button>
              <span
                v-else
                class="absolute inset-0 flex items-center justify-center font-mono text-[9px] text-ink-muted/60 sm:text-[10px]"
                aria-hidden="true"
                >{{ square.number }}</span
              >
              <span
                v-if="square.swatch?.gold"
                class="gold-badge pointer-events-none absolute -top-1 -right-1 flex size-3.5 items-center justify-center rounded-full text-[9px] leading-none sm:size-4 sm:text-[10px]"
                aria-hidden="true"
                >★</span
              >
            </li>
          </ol>

          <!-- Inline swatch inspector card for the tapped square -->
          <div
            v-if="inspectedChapter === ch.chapter && inspectedSwatch"
            class="inspector-card paper-well flex items-center gap-3 p-3"
            data-testid="swatch-inspector"
          >
            <div
              class="flex size-14 shrink-0 items-center justify-center rounded-xl border-2 border-white shadow-sm dark:border-[#3a332e]"
              :style="{
                background: inspectedSwatch.color ?? '#8f8f8f',
              }"
              aria-hidden="true"
            >
              <span
                v-if="inspectedSwatch.delta != null"
                class="font-mono text-xs font-bold text-white"
                >Δ{{ inspectedSwatch.delta }}</span
              >
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <strong class="font-mono text-sm"
                  >#{{ inspectedSwatch.number }}</strong
                >
                <span
                  v-if="inspectedSwatch.gold"
                  class="rounded-md bg-ochre-soft px-1.5 py-0.5 text-[11px] font-bold text-ochre"
                >
                  ★ {{ $t("studio.goldStamp") }}
                </span>
                <span class="text-xs text-ink-muted">
                  {{
                    $t(`gameModes.${MODE_I18N[inspectedSwatch.gameType]}.name`)
                  }}
                </span>
              </div>
              <p class="mt-0.5 font-mono text-xs text-ink-soft">
                <template v-if="inspectedSwatch.color">{{
                  inspectedSwatch.color
                }}</template>
                <template v-else>Δ {{ inspectedSwatch.delta }}</template>
                <template v-if="inspectedSwatch.timestamp">
                  · {{ formatSwatchDate(inspectedSwatch.timestamp) }}
                </template>
              </p>
            </div>
            <BaseButton
              variant="ghost"
              size="sm"
              class-name="w-9 px-0 shrink-0"
              :aria-label="$t('close')"
              @click="closeInspector"
            >
              <PhX :size="16" aria-hidden="true" />
            </BaseButton>
          </div>
        </section>
      </template>

      <!-- ============ TAB 2: PAINTER RANK, MASTERY & STUDIO STAMPS ============ -->
      <template v-else>
        <!-- Painter Rank & Practice Overview -->
        <section
          class="paper-card flex flex-col gap-3.5 p-4 lg:p-5"
          data-testid="rank-card"
        >
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <span
                class="flex size-12 shrink-0 items-center justify-center rounded-2xl border-2 border-white font-mono text-sm font-bold text-white shadow-sm dark:border-[#3a332e]"
                :style="{ background: progression.rank.value.current.accent }"
              >
                Lv.{{ progression.rank.value.level }}
              </span>
              <div>
                <div class="text-xs font-bold text-ink-muted">
                  {{ $t("progression.rankLabel") }}
                </div>
                <h2 class="font-display text-xl font-bold">
                  {{
                    $t(
                      `progression.ranks.${progression.rank.value.current.id}.name`,
                    )
                  }}
                </h2>
                <p class="text-xs text-ink-soft">
                  {{
                    $t(
                      `progression.ranks.${progression.rank.value.current.id}.desc`,
                    )
                  }}
                </p>
              </div>
            </div>
            <div class="flex flex-wrap gap-2">
              <span class="stat-pill">
                <PhFire :size="15" class="text-terracotta" aria-hidden="true" />
                {{
                  $t("progression.dayStreak", {
                    n: progression.daily.value.dayStreak,
                  })
                }}
              </span>
              <span class="stat-pill">
                {{
                  $t("progression.bestStreak", {
                    n: progression.stats.value.bestStreak,
                  })
                }}
              </span>
            </div>
          </div>

          <div class="flex flex-col gap-1.5">
            <div
              class="flex items-center justify-between text-xs text-ink-soft"
            >
              <span v-if="progression.rank.value.next">
                {{
                  $t("progression.nextRank", {
                    rank: $t(
                      `progression.ranks.${progression.rank.value.next.id}.name`,
                    ),
                  })
                }}
              </span>
              <span v-else class="font-bold text-ochre">{{
                $t("progression.maxRank")
              }}</span>
              <span class="font-mono font-semibold tabular-nums"
                >{{ progression.rank.value.percent }}%</span
              >
            </div>
            <div
              class="h-2 overflow-hidden rounded-full bg-paper-edge"
              aria-hidden="true"
            >
              <div
                class="h-full rounded-full transition-all duration-300"
                :style="{
                  width: `${progression.rank.value.percent}%`,
                  background: progression.rank.value.current.accent,
                }"
              />
            </div>
            <p
              v-if="progression.rank.value.next"
              class="text-xs text-ink-muted"
            >
              {{
                progression.rank.value.remainingGold > 0
                  ? $t("progression.rankNeedBoth", {
                      m: progression.rank.value.remainingMatched,
                      g: progression.rank.value.remainingGold,
                    })
                  : $t("progression.rankNeedMatches", {
                      m: progression.rank.value.remainingMatched,
                    })
              }}
            </p>
          </div>

          <!-- Per-mode mastery breakdown -->
          <div class="border-t border-paper-edge pt-3">
            <h3 class="mb-2 text-xs font-bold text-ink-muted">
              {{ $t("progression.modeMastery") }}
            </h3>
            <div class="grid grid-cols-2 gap-2 sm:grid-cols-5">
              <div
                v-for="mode in store.gameModes"
                :key="mode.type"
                class="paper-well flex items-center gap-2 px-2.5 py-2"
              >
                <span
                  class="size-3 shrink-0 rounded-[4px]"
                  :style="{ background: MODE_PIGMENT[mode.type] }"
                  aria-hidden="true"
                />
                <div class="min-w-0 flex-1">
                  <div class="truncate text-[11px] font-bold text-ink-soft">
                    {{ $t(`gameModes.${MODE_I18N[mode.type]}.name`) }}
                  </div>
                  <div class="font-mono text-sm font-bold tabular-nums">
                    {{ progression.stats.value.byMode[mode.type] }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- 12 Collectible Studio Stamps -->
        <section
          class="paper-card flex flex-col gap-3 p-4 lg:p-5"
          data-testid="stamps-grid"
        >
          <div class="flex items-center justify-between gap-2">
            <div>
              <h2 class="font-display text-lg font-bold">
                {{ $t("progression.stampsTitle") }}
              </h2>
              <p class="text-xs text-ink-soft">
                {{ $t("progression.stampsSubtitle") }}
              </p>
            </div>
            <span class="stat-pill font-mono tabular-nums">
              {{ progression.unlockedCount.value }} /
              {{ progression.totalAchievements.value }}
            </span>
          </div>

          <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <article
              v-for="stamp in progression.achievements.value"
              :key="stamp.id"
              class="stamp-card flex items-start gap-3 rounded-[14px] border p-3 transition-colors"
              :class="
                stamp.unlocked
                  ? `is-unlocked is-tier-${stamp.tier}`
                  : 'is-locked-stamp'
              "
              :data-stamp="stamp.id"
              :data-unlocked="stamp.unlocked"
            >
              <span
                class="stamp-seal flex size-10 shrink-0 items-center justify-center rounded-full"
                aria-hidden="true"
              >
                <PhCheck v-if="stamp.unlocked" :size="18" weight="bold" />
                <PhLock v-else :size="16" />
              </span>
              <div class="min-w-0 flex-1">
                <div class="flex items-baseline justify-between gap-2">
                  <h3 class="font-display text-sm font-bold">
                    {{ $t(`progression.stamps.${stamp.id}.name`) }}
                  </h3>
                  <span
                    class="shrink-0 font-mono text-[11px] text-ink-muted tabular-nums"
                  >
                    {{ stamp.current }}/{{ stamp.target }}
                  </span>
                </div>
                <p class="mt-0.5 text-xs leading-snug text-ink-soft">
                  {{ $t(`progression.stamps.${stamp.id}.desc`) }}
                </p>
                <div
                  v-if="stamp.target > 1"
                  class="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-edge"
                  aria-hidden="true"
                >
                  <div
                    class="h-full rounded-full transition-all duration-300"
                    :class="
                      stamp.unlocked ? 'bg-ochre-gold' : 'bg-ink-muted/45'
                    "
                    :style="{
                      width: `${Math.round((stamp.current / stamp.target) * 100)}%`,
                    }"
                  />
                </div>
              </div>
            </article>
          </div>
        </section>
      </template>
    </div>

    <StoryScene
      v-if="replaying !== null"
      :scenes="[replaying]"
      @close="replaying = null"
    />
  </div>
</template>

<style scoped>
.studio-link:hover {
  background: var(--color-paper-hi);
}

.book-square.is-filled {
  border: 2px solid #fffdf8;
  box-shadow: 0 1px 3px rgb(44 38 35 / 0.18);
  transition: transform 140ms var(--ease-studio);
}

.book-square.is-filled:hover {
  transform: scale(1.08);
  z-index: 5;
}

.book-square.is-inspected {
  box-shadow:
    0 0 0 2px var(--color-paper),
    0 0 0 4px var(--color-terracotta);
  transform: scale(1.08);
  z-index: 6;
}

.inspector-card {
  animation: inspect-in 180ms var(--ease-studio);
}

@keyframes inspect-in {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

:global(.dark) .book-square.is-filled {
  border-color: #3a332e;
}

/* Relative-mode swatches have no color: an achromatic chip. */
.book-square.is-delta {
  background: #8f8f8f;
}

/* Unfilled: faded paper. */
.book-square.is-empty {
  background: var(--color-paper-warm);
  border: 1px dashed var(--color-paper-edge);
}

.gold-badge {
  background: #fffdf8;
  color: var(--color-ochre-gold);
  box-shadow: 0 1px 2px rgb(44 38 35 / 0.25);
}

.is-current {
  border-color: var(--color-terracotta);
}

/* Locked chapters: title stays readable, the page is pale and quiet. */
.is-locked .book-grid {
  opacity: 0.45;
}

.is-locked {
  background: var(--color-paper-warm);
  box-shadow: none;
}

.stamp-card.is-locked-stamp {
  background: var(--color-paper-warm);
  border-color: var(--color-paper-edge);
  opacity: 0.72;
}

.stamp-card.is-locked-stamp .stamp-seal {
  background: var(--color-paper);
  border: 1px dashed var(--color-paper-edge);
  color: var(--color-ink-muted);
}

.stamp-card.is-unlocked {
  background: var(--color-paper-hi);
  border-color: var(--color-paper-edge);
  box-shadow: var(--shadow-paper);
}

.stamp-card.is-tier-clay .stamp-seal {
  background: var(--color-terracotta-soft);
  color: var(--color-accent-ink);
  border: 1.5px dashed rgb(166 77 47 / 0.45);
}

.stamp-card.is-tier-sage .stamp-seal {
  background: var(--color-sage-soft);
  color: var(--color-sage-ink);
  border: 1.5px dashed rgb(67 97 75 / 0.45);
}

.stamp-card.is-tier-gold {
  border-color: rgb(201 148 56 / 0.55);
  background: #fbf5e6;
}

:global(.dark) .stamp-card.is-tier-gold {
  background: #332b20;
  border-color: #5a4a30;
}

.stamp-card.is-tier-gold .stamp-seal {
  background: linear-gradient(135deg, #f0cf7c, #c99438);
  color: #5e3b0c;
  border: 1.5px dashed rgb(110 70 16 / 0.5);
}
</style>
