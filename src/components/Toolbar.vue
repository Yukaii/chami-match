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
        <span class="stat-pill" :class="className">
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
import { computed, ref, watch } from "vue";
import { useGameStore } from "../stores/game";
import { cn } from "../utils/index";

import BaseButton from "./base/BaseButton.vue";

withDefaults(
  defineProps<{
    /** Show the record/settings/about buttons. */
    showTools?: boolean;
    /** Extra classes for the tools group (e.g. hide on desktop). */
    toolsClass?: string;
  }>(),
  { showTools: true, toolsClass: "" },
);

const store = useGameStore();

function openSettings() {
  store.settingsMode = "game";
  store.toggleSettingsPopup();
}

const isShaking = ref(false);
const isFlipping = ref(false);

// Fix: Watch the store getters directly with proper function
watch(
  () => [store.winningStreak, store.currentRound] as const,
  ([count, round], [prevCount, prevRound]) => {
    if (round === 1) {
      // round reset
      return;
    }

    if (count === prevCount + 1) {
      // win!
      isFlipping.value = true;
      setTimeout(() => {
        isFlipping.value = false;
      }, 600);
    } else {
      isShaking.value = true;
      setTimeout(() => {
        isShaking.value = false;
      }, 300);
    }
  },
);

const className = computed(() => {
  return cn(
    isFlipping.value && "animate-flip",
    isShaking.value && "animate-shake",
  );
});
</script>
