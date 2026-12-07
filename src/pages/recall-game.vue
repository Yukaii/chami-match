<template>
  <StudioWorkbench
    :aya-expression="state.colorVisible ? 'thinking' : 'neutral'"
  >
    <p class="text-center text-sm text-ink-soft">
      {{ $t("gameModes.recall.instructions") }}
    </p>

    <NeutralViewingMat>
      <div class="flex flex-col items-center gap-3">
        <!-- Physical swatch card that flips face-down when the timer ends -->
        <div class="recall-card-scene size-32 lg:size-40">
          <div
            class="recall-card"
            :class="{ 'is-flipped': !state.colorVisible }"
          >
            <div
              class="recall-face recall-front rounded-[10px] border-4 border-mat-pill"
              :style="{
                backgroundColor: state.colorVisible
                  ? colorHSVtoHex(state.randomColor)
                  : undefined,
              }"
            />
            <div
              class="recall-face recall-back flex items-center justify-center rounded-[10px] border-4 border-mat-pill bg-mat-pill"
            >
              <span class="font-mono text-2xl font-bold text-mat-ink">?</span>
            </div>
          </div>
        </div>

        <!-- Countdown timer + shrinking achromatic bar while visible -->
        <template v-if="state.colorVisible">
          <div class="flex w-36 flex-col items-center gap-1.5 lg:w-44">
            <div
              class="h-1.5 w-full overflow-hidden rounded-full bg-mat-pill"
              aria-hidden="true"
            >
              <div
                class="recall-bar h-full rounded-full bg-mat-ink"
                :style="{ width: timerPercent }"
              />
            </div>
            <span class="mat-pill font-mono text-base tabular-nums">
              {{ state.timeRemaining }}s
            </span>
          </div>
          <p class="mat-pill">
            {{ $t("gameModes.recall.memorizePrompt") }}
          </p>
        </template>

        <!-- Color options appear once the countdown ends -->
        <div v-if="!state.colorVisible" class="swatch-enter mt-1 w-full">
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
              :class="{
                'is-selected': isSelectedColor(color),
                'is-wrong': wrongIndices.includes(index),
              }"
              :disabled="wrongIndices.includes(index)"
              :style="{ backgroundColor: colorHSVtoHex(color) }"
              :aria-label="$t('colorOption', { n: index + 1 })"
              :aria-pressed="isSelectedColor(color)"
              @click="selectColor(color, index)"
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
import { useStudioAudio } from "../composables/useStudioAudio";
import { useGameStore } from "../stores/game";
import { RecallMode } from "../stores/modes";
import type { AnyColor, ModeState } from "../types/game";
import { asHSV } from "../utils/colorTypes";
import { colorHSVtoHex } from "../utils/colorUtils";
import BaseButton from "../components/base/BaseButton.vue";

const store = useGameStore();
const { play } = useStudioAudio();
const state = computed((): ModeState => store.currentModeState || {});
const lastSelectedColor = ref<AnyColor | null>(null);
const selectedIndex = ref(-1);
const wrongIndices = ref<number[]>([]);
const userHasSelected = ref(false);
const timer = ref<ReturnType<typeof setInterval> | null>(null);

const timerPercent = computed(() => {
  const total = Math.max(1, store.recallTimeout);
  const rem = Math.max(0, state.value.timeRemaining ?? 0);
  return `${Math.min(100, Math.round((rem / total) * 100))}%`;
});

function onKeydown(event: KeyboardEvent) {
  if (
    event.repeat ||
    state.value.colorVisible ||
    document.querySelector('[role="dialog"]') ||
    (event.target instanceof HTMLElement &&
      event.target.closest("input, textarea, select"))
  ) {
    return;
  }
  if (event.key === "Enter" && userHasSelected.value) {
    if (
      event.target instanceof HTMLElement &&
      event.target.closest("button, a")
    ) {
      return;
    }
    event.preventDefault();
    submitGuess();
    return;
  }
  const idx = Number.parseInt(event.key, 10) - 1;
  const options = state.value.colorOptions || [];
  if (idx >= 0 && idx < options.length && !wrongIndices.value.includes(idx)) {
    const color = options[idx];
    if (color) selectColor(color, idx);
  }
}

// Initialize the game
onMounted(() => {
  // Set the game type and start the game
  store.updateGameType("recall");
  store.startOver();

  // Register callbacks for the game mode
  registerCallbacks();
  window.addEventListener("keydown", onKeydown);
});

// Clean up when component is destroyed
onBeforeUnmount(() => {
  clearTimer();
  window.removeEventListener("keydown", onKeydown);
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
    wrongIndices.value = [];
    selectedIndex.value = -1;
    userHasSelected.value = false;
    lastSelectedColor.value = null;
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
  selectedIndex.value = -1;
  wrongIndices.value = [];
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
        if (state.value.timeRemaining > 0 && state.value.timeRemaining <= 2) {
          play("tick");
        } else if (state.value.timeRemaining === 0) {
          play("cardFlip");
        }
      } else {
        clearTimer();
        play("cardFlip");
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

function selectColor(color: AnyColor, index: number) {
  // Only allow selection when color is hidden and option wasn't already ruled out
  if (!state.value.colorVisible && !wrongIndices.value.includes(index)) {
    const { h, s, v } = asHSV(color);
    store.updateUserColor(h, s, v);
    lastSelectedColor.value = { ...color };
    selectedIndex.value = index;
    userHasSelected.value = true;
    play("wood");
  }
}

function isSelectedColor(color: AnyColor) {
  if (!state.value.userColor || !userHasSelected.value) return false;
  return (
    state.value.userColor.h === color.h &&
    state.value.userColor.s === color.s &&
    state.value.userColor.v === color.v
  );
}

function submitGuess() {
  if (userHasSelected.value && !state.value.colorVisible) {
    const roundBefore = store.currentRound;
    const idx = selectedIndex.value;
    store.checkGuess();
    if (
      store.currentRound === roundBefore &&
      idx !== -1 &&
      !wrongIndices.value.includes(idx)
    ) {
      wrongIndices.value = [...wrongIndices.value, idx];
      userHasSelected.value = false;
      selectedIndex.value = -1;
    }
  }
}
</script>

<style scoped>
.recall-card-scene {
  perspective: 700px;
}

.recall-card {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 380ms var(--ease-studio);
}

.recall-card.is-flipped {
  transform: rotateY(180deg);
}

.recall-face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.recall-back {
  transform: rotateY(180deg);
  background-image: repeating-linear-gradient(
    -45deg,
    rgb(0 0 0 / 0.04) 0 4px,
    transparent 4px 10px
  );
}

.recall-bar {
  transition: width 920ms linear;
}

@media (prefers-reduced-motion: reduce) {
  .recall-card,
  .recall-bar {
    transition: none;
  }
}
</style>
