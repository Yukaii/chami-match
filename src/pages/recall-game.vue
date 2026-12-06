<template>
  <StudioWorkbench>
    <p class="text-center text-sm text-ink-soft">
      {{ $t("gameModes.recall.instructions") }}
    </p>

    <NeutralViewingMat>
      <div class="flex flex-col items-center gap-3">
        <!-- The target color with countdown timer -->
        <template v-if="state.colorVisible">
          <div
            class="size-32 rounded-[10px] border-4 border-mat-pill lg:size-40"
            :style="{ backgroundColor: colorHSVtoHex(state.randomColor) }"
          />
          <span class="mat-pill font-mono text-lg tabular-nums">
            {{ state.timeRemaining }}s
          </span>
          <p class="mat-pill">
            {{ $t("gameModes.recall.memorizePrompt") }}
          </p>
        </template>

        <!-- Placeholder when color is hidden -->
        <div
          v-else
          class="flex size-32 items-center justify-center rounded-[10px] border-4 border-mat-pill bg-mat-pill lg:size-40"
        >
          <span class="text-lg font-bold text-mat-ink">?</span>
        </div>

        <!-- Color options appear once the countdown ends -->
        <div v-if="!state.colorVisible" class="mt-3 w-full">
          <h2 class="mb-3 flex justify-center">
            <span class="mat-pill">{{
              $t("gameModes.recall.selectPrompt")
            }}</span>
          </h2>
          <div
            class="mx-auto grid max-w-sm grid-cols-3 justify-items-center gap-3 lg:max-w-md lg:gap-4"
          >
            <button
              v-for="(color, index) in state.colorOptions"
              :key="index"
              type="button"
              class="mat-option size-16 rounded-[10px] border border-black/12 lg:size-20"
              :class="{ 'is-selected': isSelectedColor(color) }"
              :style="{ backgroundColor: colorHSVtoHex(color) }"
              :aria-label="$t('colorOption', { n: index + 1 })"
              :aria-pressed="isSelectedColor(color)"
              @click="selectColor(color)"
            ></button>
          </div>
        </div>
      </div>
    </NeutralViewingMat>

    <BaseButton
      v-if="!state.colorVisible"
      variant="primary"
      size="lg"
      full-width
      class-name="lg:mx-auto lg:w-auto lg:min-w-60"
      :disabled="!userHasSelected"
      @click="submitGuess"
    >
      {{ $t("submit") }}
    </BaseButton>
  </StudioWorkbench>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useGameStore } from "../stores/game";
import { RecallMode } from "../stores/modes";
import type { AnyColor, ModeState } from "../types/game";
import { asHSV } from "../utils/colorTypes";
import { colorHSVtoHex } from "../utils/colorUtils";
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
