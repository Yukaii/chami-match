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
  PhQuestion,
  PhSpeakerHigh,
  PhSpeakerSlash,
} from "@phosphor-icons/vue";
import { computed, ref } from "vue";
import { useRoundFeedback } from "../composables/useRoundFeedback";
import { useStoryProgress } from "../composables/useStoryProgress";
import { useGameStore } from "../stores/game";
import type { AnyColor, GameType } from "../types/game";
import { BOOK_SIZE } from "../utils/story";
import {
  historyColorCss,
  isBasicGameType,
  MODE_I18N,
  nextStreakMilestone,
} from "../utils/studio";
import type { AyaExpression } from "./AyaMascot.vue";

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
const { reaction, stampVisible, flakeBurst, milestoneActive } =
  useRoundFeedback([statusStrip, ayaCard]);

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
              speaker="aya"
              :expression="expression"
              class="aspect-[4/3] w-full"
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
              </span>
              <span
                class="rounded-md px-1.5 py-0.5 text-[11px] font-bold"
                :class="
                  record.wasSuccess
                    ? 'bg-sage-soft text-sage-ink'
                    : 'bg-terracotta-soft text-accent-ink'
                "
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
        <!-- Header group (nav, stats, Aya strip). Below lg the first-try
             paper flakes fall inside it, so they stop above the mat. -->
        <div
          class="relative flex flex-col gap-3 max-lg:short:gap-2 lg:short:gap-2.5"
        >
          <GameNavBar @start-over="emit('startOver')" />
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
            <!-- Only Standard mode has a color space to pick; the other
                 modes show the swatch book's progress instead. -->
            <div
              v-if="store.gameType === 'standard'"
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
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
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
</style>
