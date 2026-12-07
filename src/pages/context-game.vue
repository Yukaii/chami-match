<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
} from "vue";
import { useGameStore } from "../stores/game";
import type { AnyColor, HSVColor } from "../types/game";
import { asHSV } from "../utils/colorTypes";

const store = useGameStore();
// Use computed for proper reactivity with the store
const currentRound = computed(() => store.currentRound);

// Track selected color index and tried wrong options in the current round
const selectedColorIndex = ref(-1);
const wrongIndices = ref<number[]>([]);

// Create a reactive local surroundingColor object
const surroundingColor = reactive<HSVColor>({
  h: 0,
  s: 0,
  v: 0,
});

function onKeydown(event: KeyboardEvent) {
  if (
    event.repeat ||
    document.querySelector('[role="dialog"]') ||
    (event.target instanceof HTMLElement &&
      event.target.closest("input, textarea, select"))
  ) {
    return;
  }
  const idx = Number.parseInt(event.key, 10) - 1;
  const options = store.colorOptions || [];
  if (idx >= 0 && idx < options.length && !wrongIndices.value.includes(idx)) {
    const color = options[idx];
    if (color) selectColor(color, idx);
  }
}

// Add initialization logic when component mounts
onMounted(() => {
  if (store.gameType !== "contextual") {
    store.updateGameType("contextual");
    store.startOver(); // This will initialize the game mode and start a round
  }
  // If we're already in contextual mode but don't have options, just start a new round
  else if (!store.colorOptions || store.colorOptions.length === 0) {
    store.startNewRound();
  }
  window.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
});

// Generate surrounding color with controlled contrast
function generateSurroundingColor(
  targetColor: HSVColor,
  contrastLevel = 30,
): HSVColor {
  // Create a color that contrasts with the target by a specific amount
  const hVariation = Math.random() > 0.5 ? contrastLevel : -contrastLevel;
  const sVariation = Math.random() * 20 - 10;
  const vVariation = Math.random() * 20 - 10;

  const h = Math.round((targetColor.h + hVariation + 360) % 360);
  const s = Math.round(Math.max(0, Math.min(100, targetColor.s + sVariation)));
  const v = Math.round(Math.max(0, Math.min(100, targetColor.v + vVariation)));

  return { h, s, v };
}

// Update surrounding color when random color changes with proper Pinia reactivity
watch(
  () => store.randomColor,
  (newColor) => {
    if (newColor) {
      // This page only runs the contextual mode, whose colors are HSV.
      const newSurroundingColor = generateSurroundingColor(asHSV(newColor));
      surroundingColor.h = newSurroundingColor.h;
      surroundingColor.s = newSurroundingColor.s;
      surroundingColor.v = newSurroundingColor.v;
    }
  },
  { immediate: true, deep: true },
);

// Use a watcher to detect new rounds and reset the selected color index
watch(
  [() => store.randomColor, currentRound],
  () => {
    // Reset selection when random color changes (new round starts)
    selectedColorIndex.value = -1;
    wrongIndices.value = [];
  },
  { deep: true },
);

function selectColor(color: AnyColor, index: number) {
  if (wrongIndices.value.includes(index)) return;
  const roundBefore = store.currentRound;
  selectedColorIndex.value = index;
  const { h, s, v } = asHSV(color);
  store.updateUserColor(h, s, v);
  store.checkGuess();
  // Still on the same round means it was a miss with a life left: mark it tried.
  if (
    store.currentRound === roundBefore &&
    !wrongIndices.value.includes(index)
  ) {
    wrongIndices.value = [...wrongIndices.value, index];
  }
}

function resetSelection() {
  selectedColorIndex.value = -1; // Reset selected index
  wrongIndices.value = [];
}

// Define a layout for the grid - now just surrounding color with target in center
const gridStructure = [
  ["bg", "bg", "bg"],
  ["bg", "target", "bg"],
  ["bg", "bg", "bg"],
];

// Debug computed property to check if colorOptions is available
const hasColorOptions = computed(() => {
  return Array.isArray(store.colorOptions) && store.colorOptions.length > 0;
});
</script>

<template>
  <StudioWorkbench @start-over="resetSelection">
    <p class="text-center text-sm text-ink-soft">
      {{ $t("gameModes.contextual.instructions") }}
    </p>

    <!-- The distracting surround is part of the puzzle, so it lives inside
         the mat with an explicit caption. The options sit on plain mat. -->
    <NeutralViewingMat fill :caption="$t('studio.mat.illusionZone')">
      <div class="context-stage">
        <div class="flex justify-center">
          <div
            :key="currentRound"
            class="swatch-enter grid grid-cols-3 gap-1 overflow-hidden rounded-[10px]"
            role="img"
            :aria-label="$t('gameModes.contextual.instructions')"
          >
            <template v-for="(row, rowIndex) in gridStructure" :key="rowIndex">
              <template
                v-for="(cell, cellIndex) in row"
                :key="`${rowIndex}-${cellIndex}`"
              >
                <div
                  class="context-cell"
                  :class="{ 'border-2 border-white': cell === 'target' }"
                  :style="`background-color: hsl(${cell === 'target' ? store.randomColor?.h || 0 : surroundingColor.h},
                  ${cell === 'target' ? store.randomColor?.s || 0 : surroundingColor.s}%,
                  ${cell === 'target' ? store.randomColor?.v || 0 : surroundingColor.v}%)`"
                ></div>
              </template>
            </template>
          </div>
        </div>

        <div class="mt-4">
          <h2 class="mb-2.5 flex justify-center">
            <span class="mat-pill">{{
              $t("gameModes.contextual.selectPrompt")
            }}</span>
          </h2>

          <p v-if="!hasColorOptions" class="flex justify-center">
            <span class="mat-pill">
              {{ $t("gameModes.contextual.noOptions") }}
            </span>
          </p>

          <div
            class="mx-auto grid max-w-md grid-cols-3 gap-3 lg:max-w-lg lg:gap-4"
          >
            <button
              v-for="(color, index) in store.colorOptions || []"
              :key="index"
              type="button"
              class="mat-option context-option w-full rounded-[10px] border border-black/12"
              :class="{
                'is-selected': selectedColorIndex === index,
                'is-wrong': wrongIndices.includes(index),
              }"
              :disabled="wrongIndices.includes(index)"
              :style="`background-color: hsl(${color?.h || 0}, ${color?.s || 0}%, ${color?.v || 0}%)`"
              :aria-label="$t('colorOption', { n: index + 1 })"
              :aria-pressed="selectedColorIndex === index"
              @click="color && selectColor(color, index)"
            />
          </div>
        </div>
      </div>
    </NeutralViewingMat>
  </StudioWorkbench>
</template>

<style scoped>
/* One cell size `s` drives both the 3x3 illusion grid and the answer
   buttons (6 options = 2 rows of 3). Stage content is 5s + ~76px (grid
   and row gaps, spacing, the prompt pill), so s is the largest value that
   fits the stage height, capped at 80px. */
.context-stage {
  --s: clamp(30px, (100cqh - 78px) / 5, 80px);
  display: flex;
  height: 100%;
  flex-direction: column;
  justify-content: center;
}

.context-cell {
  width: var(--s);
  height: var(--s);
}

.context-option {
  height: max(40px, var(--s));
}
</style>
