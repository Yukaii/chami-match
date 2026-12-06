<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useGameStore } from "../stores/game";
import type { AnyColor, HSVColor } from "../types/game";
import { asHSV } from "../utils/colorTypes";

const store = useGameStore();
// Use computed for proper reactivity with the store
const currentRound = computed(() => store.currentRound);

// Track selected color index
const selectedColorIndex = ref(-1);

// Create a reactive local surroundingColor object
const surroundingColor = reactive<HSVColor>({
  h: 0,
  s: 0,
  v: 0,
});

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
  },
  { deep: true },
);

function selectColor(color: AnyColor, index: number) {
  selectedColorIndex.value = index;
  const { h, s, v } = asHSV(color);
  store.updateUserColor(h, s, v);
  store.checkGuess();
}

function resetSelection() {
  selectedColorIndex.value = -1; // Reset selected index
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
    <NeutralViewingMat :caption="$t('studio.mat.illusionZone')">
      <div class="flex justify-center">
        <div
          class="grid grid-cols-3 gap-1 overflow-hidden rounded-[10px]"
          role="img"
          :aria-label="$t('gameModes.contextual.instructions')"
        >
          <template v-for="(row, rowIndex) in gridStructure" :key="rowIndex">
            <template
              v-for="(cell, cellIndex) in row"
              :key="`${rowIndex}-${cellIndex}`"
            >
              <div
                class="size-16 lg:size-20"
                :class="{ 'border-2 border-white': cell === 'target' }"
                :style="`background-color: hsl(${cell === 'target' ? store.randomColor?.h || 0 : surroundingColor.h},
                  ${cell === 'target' ? store.randomColor?.s || 0 : surroundingColor.s}%,
                  ${cell === 'target' ? store.randomColor?.v || 0 : surroundingColor.v}%)`"
              ></div>
            </template>
          </template>
        </div>
      </div>

      <div class="mt-6">
        <h2 class="mb-3 flex justify-center">
          <span class="mat-pill">{{
            $t("gameModes.contextual.selectPrompt")
          }}</span>
        </h2>

        <p v-if="!hasColorOptions" class="flex justify-center">
          <span class="mat-pill">
            No color options available. Please try starting a new game.
          </span>
        </p>

        <div
          class="mx-auto grid max-w-md grid-cols-3 gap-3 lg:max-w-lg lg:gap-4"
        >
          <button
            v-for="(color, index) in store.colorOptions || []"
            :key="index"
            type="button"
            class="mat-option h-16 w-full rounded-[10px] border border-black/12 lg:h-20"
            :class="{ 'is-selected': selectedColorIndex === index }"
            :style="`background-color: hsl(${color?.h || 0}, ${color?.s || 0}%, ${color?.v || 0}%)`"
            :aria-label="$t('colorOption', { n: index + 1 })"
            :aria-pressed="selectedColorIndex === index"
            @click="color && selectColor(color, index)"
          />
        </div>
      </div>
    </NeutralViewingMat>
  </StudioWorkbench>
</template>
