<script setup lang="ts">
// Shared gameplay layout. Below lg it is a single column: nav, stats +
// tools, a compact Aya/hearts strip, then the page's mat and controls.
// From lg up it becomes the 3-column workbench (278px | 1fr | 252px):
// Aya + Session Palette Strip on the left, the page in the middle, mode
// card + tools + milestone note on the right.
//
// Hearts and the mascot always live here, outside the page's mat.
import {
  PhBookOpen,
  PhClockCounterClockwise,
  PhGearSix,
  PhMedal,
  PhQuestion,
  PhSparkle,
  PhSpeakerHigh,
  PhSpeakerSlash,
  PhSun,
} from "@phosphor-icons/vue";
import { computed, defineAsyncComponent, ref } from "vue";
import { useRoundFeedback } from "../composables/useRoundFeedback";
import { useStoryProgress } from "../composables/useStoryProgress";
import { useStudioProgression } from "../composables/useStudioProgression";
import { useGameStore } from "../stores/game";
import type { AnyColor, GameType } from "../types/game";
import { BOOK_SIZE, type SceneId } from "../utils/story";
import {
  computeRoundDelta,
  historyColorCss,
  isBasicGameType,
  MODE_I18N,
  nextStreakMilestone,
} from "../utils/studio";
import type { AyaExpression } from "./AyaMascot.vue";

const StoryScene = defineAsyncComponent(() => import("./StoryScene.vue"));

const props = withDefaults(
  defineProps<{
    ayaExpression?: AyaExpression;
  }>(),
  { ayaExpression: "neutral" },
);

const emit = defineEmits<{
  /** Forwarded from GameNavBar's "Start Over". */
  startOver: [];
}>();

const store = useGameStore();

const modeKey = computed(() => MODE_I18N[store.gameType]);
const isBasic = computed(() => isBasicGameType(store.gameType));

// Round feedback: after a result Aya reacts (happy / surprised plus a short
// line) for a moment, then goes back to what the page asked for.
const statusStrip = ref<HTMLElement | null>(null);
const ayaCard = ref<HTMLElement | null>(null);
const {
  reaction,
  stampVisible,
  flakeBurst,
  milestoneActive,
  unlockedScene,
  clearUnlockedScene,
  activeToast,
  dismissToast,
} = useRoundFeedback([statusStrip, ayaCard]);

const progression = useStudioProgression();

const activeScene = ref<SceneId | null>(null);
function openUnlockedScene() {
  if (!unlockedScene.value) return;
  activeScene.value = unlockedScene.value;
}
function onSceneDone(scene: SceneId) {
  store.markScenesSeen([scene]);
  clearUnlockedScene();
}
function onSceneClosed() {
  if (activeScene.value !== null) {
    store.markScenesSeen([activeScene.value]);
    clearUnlockedScene();
  }
  activeScene.value = null;
}

const expression = computed(
  () => reaction.value?.expression ?? props.ayaExpression,
);

const ayaLine = computed(() => {
  if (reaction.value) return reaction.value;
  return {
    line:
      props.ayaExpression === "thinking"
        ? "studio.aya.thinking"
        : `studio.aya.tips.${store.gameType}`,
    params: undefined,
  };
});

// This session's rounds, newest first (the getter already sorts the
// current session to the top, most recent first).
const sessionRounds = computed(() =>
  store.lastTriesOfEachRound
    .filter((r) => r.isCurrentSession)
    .slice(0, 30)
    .map((r) => ({
      id: r.id,
      round: r.round,
      wasSuccess: r.wasSuccess,
      gold: r.wasSuccess && r.attempt === 1,
      delta: computeRoundDelta({
        type: (r.type as "color" | "difference") ?? "color",
        gameType: (r.gameType as GameType) ?? "standard",
        actualColor: r.actualColor as AnyColor | undefined,
        guessedColor: r.guessedColor as AnyColor | undefined,
        colorSpace: r.colorSpace as string | undefined,
        actualDifference: r.actualDifference as number | undefined,
        guessedDifference: r.guessedDifference as number | undefined,
      }),
      swatches:
        r.type === "difference"
          ? null
          : {
              actual: historyColorCss(
                r.actualColor as AnyColor | undefined,
                r.gameType as GameType | undefined,
              ),
              guess: historyColorCss(
                r.guessedColor as AnyColor | undefined,
                r.gameType as GameType | undefined,
              ),
            },
      actualDifference: r.actualDifference as number | undefined,
      guessedDifference: r.guessedDifference as number | undefined,
    })),
);

const story = useStoryProgress();

const milestone = computed(() => nextStreakMilestone(store.winningStreak));
// While a milestone is being celebrated the bar shows it full and the text
// names the streak just reached; then both move on to the next one.
const milestoneProgress = computed(() =>
  milestoneActive.value
    ? "100%"
    : `${Math.round((store.winningStreak / milestone.value) * 100)}%`,
);
const milestoneText = computed(() =>
  milestoneActive.value
    ? { key: "studio.milestoneReached", params: { m: store.winningStreak } }
    : {
        key: "studio.milestoneText",
        params: {
          n: milestone.value - store.winningStreak,
          m: milestone.value,
        },
      },
);

function openSettings() {
  store.settingsMode = "game";
  store.toggleSettingsPopup();
}
</script>

<template>
  <!-- The grid is exactly one viewport tall, so a page's `fill` mat can take
       the leftover height. If a screen is too short even for the mat's
       minimum, the content overflows and this wrapper scrolls. -->
  <div class="h-full overflow-y-auto">
    <h1 class="sr-only">
      {{ $t(`gameModes.${modeKey}.name`) }} · {{ $t("mainTitle") }}
    </h1>
    <div
      class="mx-auto grid h-full w-full max-w-xl grid-cols-1 gap-3 px-3 pt-3 pb-4 max-lg:short:gap-2 max-lg:short:pt-2 max-lg:short:pb-3 lg:max-w-[1400px] lg:grid-cols-[278px_minmax(0,1fr)_252px] lg:gap-[18px] lg:px-5 lg:py-4"
    >
      <!-- ============ LEFT RAIL (lg+) ============ -->
      <aside
        class="hidden min-h-0 flex-col gap-3 lg:flex"
        :aria-label="$t('studio.partnerRail')"
      >
        <div
          ref="ayaCard"
          class="paper-card relative flex flex-col gap-2.5 p-4"
          data-testid="aya-card"
        >
          <span class="washi-tape self-start">{{ $t("studio.partner") }}</span>
          <div
            class="relative overflow-hidden rounded-[14px] border border-paper-edge"
          >
            <CharacterPortrait
              :key="expression"
              speaker="aya"
              :expression="expression"
              class="aya-react aspect-[4/3] w-full"
              data-testid="aya-portrait"
            />
            <PaperFlakes :burst="flakeBurst" />
          </div>
          <div class="pointer-events-none absolute top-9 right-3 z-30">
            <GoldStamp :show="stampVisible" :size="64" />
          </div>
          <p
            class="rounded-[14px] border border-paper-edge bg-paper-hi px-3.5 py-2.5 text-[13px] leading-relaxed"
            aria-live="polite"
          >
            <strong class="mb-0.5 block text-[11px] text-accent-ink">{{
              $t("studio.aya.name")
            }}</strong>
            {{ $t(ayaLine.line, ayaLine.params ?? {}) }}
          </p>
          <BaseButton
            v-if="unlockedScene"
            variant="secondary"
            size="sm"
            full-width
            data-testid="workbench-read-scene"
            @click="openUnlockedScene"
          >
            <PhSparkle :size="15" aria-hidden="true" />
            {{
              unlockedScene === "finale"
                ? $t("studio.readFinale")
                : $t("studio.readChapter", { n: unlockedScene })
            }}
          </BaseButton>
        </div>

        <section
          class="paper-card flex min-h-0 flex-1 flex-col gap-2 px-4 py-3.5"
          :aria-labelledby="'session-palette-title'"
        >
          <div class="flex items-center justify-between gap-2">
            <h2
              id="session-palette-title"
              class="font-display text-sm font-bold"
            >
              {{ $t("studio.sessionPalette") }}
            </h2>
            <span class="text-xs text-ink-muted">{{
              $t("currentSession")
            }}</span>
          </div>
          <RouterLink
            to="/sketchbook"
            class="book-link flex items-center gap-2 rounded-[10px] border border-paper-edge bg-paper-warm px-2.5 py-1.5 text-xs font-bold"
            data-testid="workbench-sketchbook-link"
          >
            <PhBookOpen
              :size="16"
              class="shrink-0 text-accent-ink"
              aria-hidden="true"
            />
            <span class="truncate">{{ $t("sketchbook.open") }}</span>
            <span class="ml-auto font-mono font-semibold text-ink-muted"
              >{{ story.matched.value }}/{{ BOOK_SIZE }}</span
            >
          </RouterLink>
          <ol
            v-if="sessionRounds.length"
            class="-mr-1 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1"
          >
            <li
              v-for="record in sessionRounds"
              :key="record.id"
              class="flex items-center justify-between gap-2 rounded-[10px] border border-paper-edge bg-paper-hi px-2.5 py-1.5 text-xs"
            >
              <span class="flex items-center gap-2">
                <span
                  v-if="record.swatches"
                  class="inline-flex overflow-hidden rounded-md border border-black/15"
                  aria-hidden="true"
                >
                  <span
                    class="block size-5"
                    :style="{ background: record.swatches.actual }"
                  />
                  <span
                    class="block size-5"
                    :style="{ background: record.swatches.guess }"
                  />
                </span>
                <span
                  v-else
                  class="font-mono text-[11px] text-ink-soft tabular-nums"
                >
                  {{ record.actualDifference }} /
                  {{ record.guessedDifference }}
                </span>
                <span class="font-bold">#{{ record.round }}</span>
                <span
                  v-if="record.delta !== undefined"
                  class="font-mono text-[10px] text-ink-muted tabular-nums"
                  >Δ{{ record.delta }}</span
                >
              </span>
              <span
                class="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold"
                :class="
                  record.wasSuccess
                    ? 'bg-sage-soft text-sage-ink'
                    : 'bg-terracotta-soft text-accent-ink'
                "
              >
                <span
                  v-if="record.gold"
                  class="text-ochre-gold"
                  aria-hidden="true"
                  >★</span
                >
                {{
                  record.wasSuccess ? $t("studio.matched") : $t("studio.missed")
                }}
              </span>
            </li>
          </ol>
          <p v-else class="text-xs text-ink-muted">
            {{ $t("studio.sessionEmpty") }}
          </p>
        </section>
      </aside>

      <!-- ============ CENTER WORKBENCH ============ -->
      <div
        class="flex min-h-0 min-w-0 flex-col gap-3 max-lg:short:gap-2 lg:short:gap-2.5"
      >
        <!-- Nav: pinned on phones when a short screen makes the page
             scroll (the submit bar is pinned to the bottom the same way). -->
        <GameNavBar
          class="max-lg:sticky-bar max-lg:-mx-3 max-lg:-my-2 max-lg:px-3 max-lg:py-2"
          @start-over="emit('startOver')"
        />

        <!-- Header group (stats, Aya strip). Below lg the first-try paper
             flakes fall inside it, so they stop above the mat. -->
        <div
          class="relative flex flex-col gap-3 max-lg:short:gap-2 lg:short:gap-2.5"
        >
          <Toolbar
            tools-class="lg:hidden"
            :streak-highlight="milestoneActive"
          />

          <!-- Lives + compact Aya strip (outside the mat). Shakes on a miss;
             the mat below never moves. -->
          <div
            ref="statusStrip"
            class="paper-card relative flex items-center gap-2.5 px-2.5 py-2 max-lg:short:py-1.5 lg:border-0 lg:bg-transparent lg:px-1 lg:py-0 lg:shadow-none"
            data-testid="status-strip"
          >
            <CharacterPortrait
              speaker="aya"
              crop="face"
              :expression="expression"
              class="size-10 shrink-0 rounded-full border border-paper-edge lg:hidden"
            />
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2.5">
                  <span
                    class="hidden text-xs font-bold text-ink-soft lg:inline"
                    aria-hidden="true"
                    >{{ $t("studio.lives") }}</span
                  >
                  <HealthBar />
                </div>
                <span
                  v-if="isBasic"
                  class="font-mono text-[11px] text-ink-soft tabular-nums"
                  >{{ $t("precisionTarget") }} Δ ≤ {{ store.precision }}</span
                >
              </div>
              <p class="truncate text-xs text-ink lg:hidden" aria-live="polite">
                {{ $t(ayaLine.line, ayaLine.params ?? {}) }}
              </p>
            </div>
            <button
              v-if="unlockedScene"
              type="button"
              class="inline-flex shrink-0 items-center gap-1 rounded-lg bg-sage px-2 py-1 text-[11px] font-bold text-white lg:hidden"
              data-testid="mobile-read-scene"
              @click="openUnlockedScene"
            >
              <PhSparkle :size="12" aria-hidden="true" />
              {{
                unlockedScene === "finale"
                  ? $t("sketchbook.finale")
                  : $t("sketchbook.chapterLabel", { n: unlockedScene })
              }}
            </button>
            <!-- Wrapped: GoldStamp's own (unlayered) display would beat
                 the layered lg:hidden utility. -->
            <div
              class="pointer-events-none absolute -top-3 right-2 z-30 lg:hidden"
            >
              <GoldStamp :show="stampVisible" :size="44" />
            </div>
          </div>
          <PaperFlakes :burst="flakeBurst" class="lg:hidden" />
        </div>

        <slot />
      </div>

      <!-- ============ RIGHT RAIL (lg+) ============ -->
      <aside
        class="hidden min-h-0 flex-col gap-3 lg:flex"
        :aria-label="$t('studio.toolsRail')"
      >
        <div class="paper-card flex flex-col gap-2.5 p-4">
          <span class="washi-tape self-start">{{
            $t(`gameModes.${modeKey}.name`)
          }}</span>
          <p class="text-[13px] text-ink-soft">
            {{ $t(`gameModes.${modeKey}.description`) }}
          </p>
          <div class="mt-0.5 grid grid-cols-2 gap-2">
            <div v-if="isBasic" class="paper-well px-2.5 py-2">
              <div class="text-xs text-ink-muted">
                {{ $t("precisionTarget") }}
              </div>
              <div class="font-mono text-base font-semibold">
                ≤ {{ store.precision }}
              </div>
            </div>
            <div v-else class="paper-well px-2.5 py-2">
              <div class="text-xs text-ink-muted">{{ $t("studio.lives") }}</div>
              <div class="font-mono text-base font-semibold">
                {{ store.maxLife }}
              </div>
            </div>
            <!-- Only the slider modes have a color space to pick; the
                 other modes show the swatch book's progress instead. -->
            <div
              v-if="
                store.gameType === 'standard' || store.gameType === 'mixing'
              "
              class="paper-well px-2.5 py-2"
            >
              <div class="text-xs text-ink-muted">
                {{ $t("settings.colorSpace.label") }}
              </div>
              <div class="font-mono text-base font-semibold uppercase">
                {{ store.colorSpace }}
              </div>
            </div>
            <div
              v-else
              class="paper-well px-2.5 py-2"
              data-testid="mode-card-book"
            >
              <div class="text-xs text-ink-muted">
                {{ $t("studio.swatchBook") }}
              </div>
              <div class="font-mono text-base font-semibold">
                {{ story.matched.value }}/{{ BOOK_SIZE }}
              </div>
            </div>
          </div>
        </div>

        <div class="paper-card flex flex-col gap-2 p-4">
          <h2 class="font-display text-sm font-bold">
            {{ $t("studio.tools") }}
          </h2>
          <BaseButton
            variant="paper"
            size="sm"
            full-width
            class-name="justify-start"
            @click="store.toggleRecordPopup()"
          >
            <ph-clock-counter-clockwise :size="18" aria-hidden="true" />
            {{ $t("gameRecord.title") }}
          </BaseButton>
          <BaseButton
            variant="paper"
            size="sm"
            full-width
            class-name="justify-start"
            @click="openSettings"
          >
            <ph-gear-six :size="18" aria-hidden="true" />
            {{ $t("settings.title") }}
          </BaseButton>
          <BaseButton
            variant="paper"
            size="sm"
            full-width
            class-name="justify-start"
            @click="store.toggleAboutPopup()"
          >
            <ph-question :size="18" aria-hidden="true" />
            {{ $t("about.title") }}
          </BaseButton>
          <BaseButton
            variant="paper"
            size="sm"
            full-width
            class-name="justify-start"
            :aria-pressed="!store.soundMuted"
            @click="store.updateSoundMuted(!store.soundMuted)"
          >
            <ph-speaker-slash
              v-if="store.soundMuted"
              :size="18"
              aria-hidden="true"
            />
            <ph-speaker-high v-else :size="18" aria-hidden="true" />
            {{ $t("studio.sound") }}
            <span class="ml-auto text-xs font-medium text-ink-muted">{{
              store.soundMuted
                ? $t("settings.sound.off")
                : $t("settings.sound.on")
            }}</span>
          </BaseButton>
        </div>

        <div
          class="milestone-card paper-card mt-auto border-[#e0cfa6] bg-[#fbf5e6] p-4 dark:border-[#5a4a30] dark:bg-[#332b20]"
          :class="{ 'is-celebrating': milestoneActive }"
          data-testid="milestone-card"
        >
          <h2 class="mb-1 text-xs font-bold text-ochre">
            <span aria-hidden="true">★</span> {{ $t("studio.milestoneTitle") }}
          </h2>
          <p
            class="mb-2 text-xs leading-relaxed text-ink-soft"
            data-testid="milestone-text"
          >
            {{ $t(milestoneText.key, milestoneText.params) }}
          </p>
          <div
            class="h-2 overflow-hidden rounded-full bg-[#e4d9c8] dark:bg-[#4a423c]"
            aria-hidden="true"
          >
            <div
              class="milestone-fill h-full rounded-full bg-linear-to-r from-ochre-gold to-[#dfb459]"
              :style="{ width: milestoneProgress }"
            />
          </div>
          <RouterLink
            to="/sketchbook?tab=stamps"
            class="mt-2.5 flex items-center justify-between gap-2 border-t border-paper-edge/80 pt-2 text-[11px] font-bold text-ink-soft hover:text-ink"
            data-testid="workbench-daily-link"
          >
            <span class="inline-flex items-center gap-1">
              <PhSun :size="13" class="text-ochre-gold" aria-hidden="true" />
              {{ $t("progression.dailyShort") }}
            </span>
            <span class="font-mono tabular-nums">
              {{
                Math.min(
                  progression.daily.value.todayMatched,
                  progression.daily.value.goal,
                )
              }}/{{ progression.daily.value.goal }}
              <template v-if="progression.daily.value.completed"> ✓</template>
            </span>
          </RouterLink>
        </div>
      </aside>
    </div>

    <!-- Studio Stamp / Painter Rank toast: strictly outside the mat -->
    <Teleport to="body">
      <Transition name="stamp-toast">
        <div
          v-if="activeToast"
          :key="activeToast.id"
          role="status"
          aria-live="polite"
          class="studio-toast paper-card fixed right-4 bottom-4 z-50 flex max-w-xs cursor-pointer items-center gap-3 border-ochre-gold/80 bg-[#fbf5e6] px-3.5 py-2.5 shadow-[var(--shadow-card)] dark:border-[#6e5a36] dark:bg-[#332b20]"
          data-testid="studio-toast"
          @click="dismissToast"
        >
          <span
            class="flex size-9 shrink-0 items-center justify-center rounded-full bg-ochre-soft text-ochre"
            aria-hidden="true"
          >
            <PhMedal :size="20" weight="fill" />
          </span>
          <div class="min-w-0 flex-1">
            <div class="text-[11px] font-bold text-ochre">
              {{
                activeToast.kind === "rank"
                  ? $t("progression.rankUpLabel")
                  : $t("progression.stampUnlockedLabel")
              }}
            </div>
            <div class="truncate font-display text-sm font-bold text-ink">
              {{
                activeToast.kind === "rank"
                  ? $t(`progression.ranks.${activeToast.rankId}.name`)
                  : $t(`progression.stamps.${activeToast.achievementId}.name`)
              }}
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <StoryScene
      v-if="activeScene !== null"
      :scenes="[activeScene]"
      @scene-done="onSceneDone"
      @close="onSceneClosed"
    />
  </div>
</template>

<style scoped>
.aya-react {
  animation: aya-pop 200ms var(--ease-spring);
}

@keyframes aya-pop {
  from {
    transform: scale(0.985);
  }
  to {
    transform: none;
  }
}

.book-link:hover {
  background: var(--color-paper-hi);
}

/* Milestone: the bar fills over 360ms and the card warms to ochre-gold. */
.milestone-fill {
  transition: width 360ms var(--ease-studio);
}

.milestone-card {
  transition:
    box-shadow 360ms var(--ease-studio),
    border-color 360ms var(--ease-studio);
}

.milestone-card.is-celebrating {
  border-color: var(--color-ochre-gold);
  box-shadow:
    0 0 0 3px rgb(201 148 56 / 0.35),
    var(--shadow-paper);
}

.stamp-toast-enter-active,
.stamp-toast-leave-active {
  transition:
    opacity 220ms var(--ease-studio),
    transform 260ms var(--ease-spring);
}

.stamp-toast-enter-from,
.stamp-toast-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.96);
}
</style>
