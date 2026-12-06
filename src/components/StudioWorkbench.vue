<script setup lang="ts">
// Shared gameplay layout. Below lg it is a single column: nav, stats +
// tools, a compact Aya/hearts strip, then the page's mat and controls.
// From lg up it becomes the 3-column workbench (278px | 1fr | 252px):
// Aya + Session Palette Strip on the left, the page in the middle, mode
// card + tools + milestone note on the right.
//
// Hearts and the mascot always live here, outside the page's mat.
import {
  PhClockCounterClockwise,
  PhGearSix,
  PhQuestion,
} from "@phosphor-icons/vue";
import { computed } from "vue";
import { useGameStore } from "../stores/game";
import type { AnyColor } from "../types/game";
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

const ayaLine = computed(() =>
  props.ayaExpression === "thinking"
    ? "studio.aya.thinking"
    : `studio.aya.tips.${store.gameType}`,
);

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
              actual: historyColorCss(r.actualColor as AnyColor | undefined),
              guess: historyColorCss(r.guessedColor as AnyColor | undefined),
            },
      actualDifference: r.actualDifference as number | undefined,
      guessedDifference: r.guessedDifference as number | undefined,
    })),
);

const milestone = computed(() => nextStreakMilestone(store.winningStreak));
const milestoneProgress = computed(
  () => `${Math.round((store.winningStreak / milestone.value) * 100)}%`,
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
        <div class="paper-card flex flex-col gap-2.5 p-4">
          <span class="washi-tape self-start">{{ $t("studio.partner") }}</span>
          <div
            class="flex justify-center rounded-[14px] border border-paper-edge bg-[radial-gradient(circle_at_50%_35%,#fffef9,#f1e7d7)] p-2.5 dark:bg-[radial-gradient(circle_at_50%_35%,#3a332e,#2a2421)]"
          >
            <AyaMascot :expression="ayaExpression" :size="134" />
          </div>
          <p
            class="rounded-[14px] border border-paper-edge bg-paper-hi px-3.5 py-2.5 text-[13px] leading-relaxed"
          >
            <strong class="mb-0.5 block text-[11px] text-accent-ink">{{
              $t("studio.aya.name")
            }}</strong>
            {{ $t(ayaLine) }}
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
        <GameNavBar @start-over="emit('startOver')" />
        <Toolbar tools-class="lg:hidden" />

        <!-- Lives + compact Aya strip (outside the mat) -->
        <div
          class="paper-card flex items-center gap-2.5 px-2.5 py-2 max-lg:short:py-1.5 lg:border-0 lg:bg-transparent lg:px-1 lg:py-0 lg:shadow-none"
        >
          <AyaMascot
            class="shrink-0 lg:hidden"
            :expression="ayaExpression"
            :size="40"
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
            <p class="truncate text-xs text-ink lg:hidden">
              {{ $t(ayaLine) }}
            </p>
          </div>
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
            <div class="paper-well px-2.5 py-2">
              <div class="text-xs text-ink-muted">
                {{ $t("settings.colorSpace.label") }}
              </div>
              <div class="font-mono text-base font-semibold uppercase">
                {{ store.gameType === "standard" ? store.colorSpace : "HSV" }}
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
        </div>

        <div
          class="paper-card mt-auto border-[#e0cfa6] bg-[#fbf5e6] p-4 dark:border-[#5a4a30] dark:bg-[#332b20]"
        >
          <h2 class="mb-1 text-xs font-bold text-ochre">
            <span aria-hidden="true">★</span> {{ $t("studio.milestoneTitle") }}
          </h2>
          <p class="mb-2 text-xs leading-relaxed text-ink-soft">
            {{
              $t("studio.milestoneText", {
                n: milestone - store.winningStreak,
                m: milestone,
              })
            }}
          </p>
          <div
            class="h-2 overflow-hidden rounded-full bg-[#e4d9c8] dark:bg-[#4a423c]"
            aria-hidden="true"
          >
            <div
              class="h-full rounded-full bg-linear-to-r from-ochre-gold to-[#dfb459] transition-[width] duration-300"
              :style="{ width: milestoneProgress }"
            />
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>
