<template>
  <div
    class="flex size-full flex-col items-center p-4 text-gray-900 dark:text-white"
  >
    <!-- Game Navigation -->
    <div class="flex flex-col gap-3">
      <!-- Navigation bar separate from game toolbar -->
      <GameNavBar />

      <!-- Regular game toolbar with all stats -->
      <Toolbar />
      <HealthBar />
    </div>

    <div class="mb-4 md:mb-6">
      <p class="mx-4 text-center">{{ $t("gameModes.recall.instructions") }}</p>
    </div>

    <!-- Color Display Area -->
    <div class="flex flex-col items-center">
      <!-- The target color with countdown timer -->
      <div
        v-if="state.colorVisible"
        class="relative mb-12 md:mb-8 size-32 rounded-lg border-4 border-gray-300 shadow-lg"
        :style="{ backgroundColor: colorHSVtoHex(state.randomColor) }"
      >
        <div
          class="absolute -bottom-10 left-1/2 -translate-x-1/2 text-xl md:text-2xl font-bold"
        >
          {{ state.timeRemaining }}s
        </div>
      </div>

      <!-- Placeholder when color is hidden -->
      <div
        v-else
        class="mb-8 size-32 rounded-lg border-4 border-gray-300 flex items-center justify-center bg-gray-100 dark:bg-gray-700"
      >
        <span class="text-lg font-bold text-gray-500 dark:text-gray-300"
          >?</span
        >
      </div>

      <!-- Only show color options after the countdown ends and color is hidden -->
      <div
        v-if="!state.colorVisible"
        class="w-full flex-col flex justify-center"
      >
        <!-- Color selection prompt -->
        <h3 class="mb-2 text-xl font-bold text-center">
          {{ $t("gameModes.recall.selectPrompt") }}
        </h3>

        <!-- Color options grid -->
        <div class="grid grid-cols-3 gap-3 mb-6">
          <div
            v-for="(color, index) in state.colorOptions"
            :key="index"
            class="size-16 cursor-pointer rounded-lg border-2 border-gray-400 transition-all hover:scale-110"
            :class="{
              'ring-2 ring-pink-500 dark:ring-orange-300':
                isSelectedColor(color),
            }"
            :style="{ backgroundColor: colorHSVtoHex(color) }"
            :aria-label="$t('colorOption', { n: index + 1 })"
            @click="selectColor(color)"
          ></div>
        </div>

        <!-- Submit Button -->
        <BaseButton
          variant="primary"
          :disabled="!userHasSelected"
          @click="submitGuess"
        >
          {{ $t("submit") }}
        </BaseButton>
      </div>

      <!-- Show instruction while countdown is active -->
      <div v-else class="mt-6 text-center">
        <p class="text-lg font-medium text-gray-700 dark:text-gray-300">
          {{ $t("gameModes.recall.memorizePrompt") }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useGameStore } from "../stores/game";
import { RecallMode } from "../stores/modes";
import type { AnyColor, ModeState } from "../types/game";
import { asHSV } from "../utils/colorTypes";
import { colorHSVtoHex } from "../utils/colorUtils";
import GameNavBar from "../components/GameNavBar.vue";
import HealthBar from "../components/HealthBar.vue";
import Toolbar from "../components/Toolbar.vue";
import BaseButton from "../components/base/BaseButton.vue";

const { t } = useI18n();
const store = useGameStore();
const state = computed((): ModeState => store.currentModeState || {});
const lastSelectedColor = ref<AnyColor | null>(null);
const userHasSelected = ref(false);
const timer = ref<ReturnType<typeof setInterval> | null>(null);

// Initialize the game
onMounted(() => {
  // Set the game type and start the game
  store.updateGameType("recall");
  store.startOver();

  // Register callbacks for the game mode
  registerCallbacks();
});

// Clean up when component is destroyed
onBeforeUnmount(() => {
  clearTimer();
});

// Watch for changes to the game mode and re-register callbacks
watch(
  () => store.currentGameMode,
  (newMode) => {
    if (newMode) {
      registerCallbacks();
    }
  },
  { immediate: true },
);

// Watch for new rounds to restart the timer
watch(
  () => store.currentRound,
  () => {
    startTimer();
  },
);

// Watch for changes in the timeRemaining value
watch(
  () => state.value.timeRemaining,
  (newTime) => {
    if (newTime !== undefined && newTime <= 0 && state.value.timerActive) {
      // This page always runs RecallMode (set in onMounted).
      const mode = store.currentGameMode;
      if (mode instanceof RecallMode) mode.hideColor();
    }
  },
);

function registerCallbacks() {
  if (store.currentGameMode) {
    store.currentGameMode.registerViewCallback("onNewRound", handleNewRound);

    // Ensure timer starts immediately if we're in a visible state
    if (state.value?.colorVisible && state.value.timerActive) {
      startTimer();
    }
  }
}

function handleNewRound() {
  // Reset state for a new round
  userHasSelected.value = false;
  lastSelectedColor.value = null;
  startTimer();
}

function startTimer() {
  // Clear existing timer
  clearTimer();

  // Only start if color should be visible
  if (state.value.colorVisible && state.value.timerActive) {
    timer.value = setInterval(() => {
      if (
        state.value.timeRemaining !== undefined &&
        state.value.timeRemaining > 0
      ) {
        state.value.timeRemaining -= 1;
      } else {
        clearTimer();
        const mode = store.currentGameMode;
        if (mode instanceof RecallMode) mode.hideColor();
      }
    }, 1000);
  }
}

function clearTimer() {
  if (timer.value) {
    clearInterval(timer.value);
    timer.value = null;
  }
}

function selectColor(color: AnyColor) {
  // Only allow selection when color is hidden
  if (!state.value.colorVisible) {
    const { h, s, v } = asHSV(color);
    store.updateUserColor(h, s, v);
    lastSelectedColor.value = { ...color };
    userHasSelected.value = true;
  }
}

function isSelectedColor(color: AnyColor) {
  if (!state.value.userColor) return false;
  return (
    state.value.userColor.h === color.h &&
    state.value.userColor.s === color.s &&
    state.value.userColor.v === color.v
  );
}

function submitGuess() {
  if (userHasSelected.value && !state.value.colorVisible) {
    store.checkGuess();
  }
}
</script>
