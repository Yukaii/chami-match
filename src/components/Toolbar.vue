<template>
  <div class="flex w-full items-center justify-between gap-2">
    <div class="flex flex-wrap items-center gap-1.5">
      <slot name="left">
        <!-- Paper/graphite stat pills (status, not buttons) -->
        <span class="stat-pill">
          <ph-arrows-clockwise :size="16" aria-hidden="true" />
          <span
            class="sr-only lg:not-sr-only lg:text-xs lg:font-medium lg:text-ink-soft"
            >{{ $t("roundCount") }}</span
          >
          <span>{{ store.currentRound }}</span>
        </span>
        <span
          class="stat-pill streak-pill"
          :class="{ 'is-milestone': streakHighlight }"
          data-testid="streak-pill"
        >
          <ph-hand-fist :size="16" aria-hidden="true" />
          <span
            class="sr-only lg:not-sr-only lg:text-xs lg:font-medium lg:text-ink-soft"
            >{{ $t("comboCount") }}</span
          >
          <span>{{ store.winningStreak }}</span>
        </span>
        <span class="stat-pill">
          <ph-chart-line :size="16" aria-hidden="true" />
          <span
            class="sr-only lg:not-sr-only lg:text-xs lg:font-medium lg:text-ink-soft"
            >{{ $t("winningRate") }}</span
          >
          <span>{{ store.winRate }}</span>
        </span>
      </slot>
    </div>

    <div v-if="showTools" class="flex gap-1.5" :class="toolsClass">
      <slot name="right">
        <BaseButton
          variant="paper"
          size="sm"
          class-name="w-11 px-0"
          :aria-label="$t('gameRecord.title')"
          :title="$t('gameRecord.title')"
          @click="store.toggleRecordPopup()"
        >
          <ph-clock-counter-clockwise :size="20" aria-hidden="true" />
        </BaseButton>
        <BaseButton
          variant="paper"
          size="sm"
          class-name="w-11 px-0"
          :aria-label="$t('settings.title')"
          :title="$t('settings.title')"
          @click="openSettings"
        >
          <ph-gear-six :size="20" aria-hidden="true" />
        </BaseButton>
        <BaseButton
          variant="paper"
          size="sm"
          class-name="w-11 px-0"
          :aria-label="$t('about.title')"
          :title="$t('about.title')"
          @click="store.toggleAboutPopup()"
        >
          <ph-question :size="20" aria-hidden="true" />
        </BaseButton>
      </slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  PhArrowsClockwise,
  PhChartLine,
  PhClockCounterClockwise,
  PhGearSix,
  PhHandFist,
  PhQuestion,
} from "@phosphor-icons/vue";
import { useGameStore } from "../stores/game";

import BaseButton from "./base/BaseButton.vue";

withDefaults(
  defineProps<{
    /** Show the record/settings/about buttons. */
    showTools?: boolean;
    /** Extra classes for the tools group (e.g. hide on desktop). */
    toolsClass?: string;
    /** Light the streak pill in ochre-gold (a streak milestone was hit). */
    streakHighlight?: boolean;
  }>(),
  { showTools: true, toolsClass: "", streakHighlight: false },
);

const store = useGameStore();

function openSettings() {
  store.settingsMode = "game";
  store.toggleSettingsPopup();
}
</script>

<style scoped>
/* Streak milestone (5 / 10 / 20...): warm ochre-gold, 360ms. */
.streak-pill {
  transition:
    background-color 360ms var(--ease-studio),
    border-color 360ms var(--ease-studio),
    color 360ms var(--ease-studio),
    box-shadow 360ms var(--ease-studio);
}

.streak-pill.is-milestone {
  background: var(--color-ochre-soft);
  border-color: var(--color-ochre-gold);
  color: var(--color-ochre);
  box-shadow: 0 0 0 2px rgb(201 148 56 / 0.3);
  animation: pill-pop 360ms var(--ease-spring);
}

@keyframes pill-pop {
  0% {
    transform: scale(1);
  }
  45% {
    transform: scale(1.1);
  }
  100% {
    transform: scale(1);
  }
}
</style>
