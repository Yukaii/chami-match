<script setup lang="ts">
// The exhibition swatch book: 100 squares grouped by chapter, filled in
// the order the player matched them. Not a judging surface (no mat), so it
// may scroll. Scenes can be replayed from here; once the book is full the
// postcard can be made here too.
import { PhArrowLeft, PhBookOpen, PhLock, PhPlay } from "@phosphor-icons/vue";
import { computed, defineAsyncComponent, ref } from "vue";
import { useI18n } from "vue-i18n";
import BaseButton from "../components/base/BaseButton.vue";
import { usePostcard } from "../composables/usePostcard";
import {
  useStoryProgress,
  type BookSwatch,
} from "../composables/useStoryProgress";
import {
  BOOK_SIZE,
  CHAPTER_THRESHOLDS,
  CHAPTERS,
  chapterRange,
  type ChapterNumber,
  type SceneId,
} from "../utils/story";
import { sceneArt } from "../utils/storyArt";

const StoryScene = defineAsyncComponent(
  () => import("../components/StoryScene.vue"),
);

const { t } = useI18n();
const story = useStoryProgress();
const { status: postcardStatus, makePostcard } = usePostcard();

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
    return {
      chapter,
      unlocked,
      current: unlocked && story.chapter.value === chapter,
      art: sceneArt(chapter),
      filled: squares.filter((s) => s.swatch).length,
      squares,
    };
  }),
);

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
      <!-- Header -->
      <header class="flex flex-col gap-3">
        <div class="flex items-center justify-between gap-2">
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
        </div>
      </header>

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
          class="aspect-[4/1] w-full rounded-xl border border-paper-edge bg-paper-hi object-cover dark:brightness-90"
          data-testid="chapter-banner"
        />

        <ol class="book-grid grid grid-cols-10 gap-1.5 sm:gap-2">
          <li
            v-for="square in ch.squares"
            :key="square.number"
            class="book-square relative aspect-square rounded-md"
            :class="
              square.swatch
                ? square.swatch.color
                  ? 'is-filled'
                  : 'is-filled is-delta'
                : 'is-empty'
            "
            :style="
              square.swatch?.color ? { background: square.swatch.color } : {}
            "
            :aria-label="squareLabel(square)"
            :data-gold="square.swatch?.gold ? 'true' : undefined"
            data-testid="book-square"
          >
            <span
              v-if="square.swatch?.delta != null"
              class="absolute inset-0 flex items-center justify-center font-mono text-[9px] font-semibold text-white sm:text-[11px]"
              aria-hidden="true"
              >Δ{{ square.swatch.delta }}</span
            >
            <span
              v-else-if="!square.swatch"
              class="absolute inset-0 flex items-center justify-center font-mono text-[9px] text-ink-muted/60 sm:text-[10px]"
              aria-hidden="true"
              >{{ square.number }}</span
            >
            <span
              v-if="square.swatch?.gold"
              class="gold-badge absolute -top-1 -right-1 flex size-3.5 items-center justify-center rounded-full text-[9px] leading-none sm:size-4 sm:text-[10px]"
              aria-hidden="true"
              >★</span
            >
          </li>
        </ol>
      </section>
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
</style>
