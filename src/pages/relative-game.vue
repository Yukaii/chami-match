<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useGameStore } from "../stores/game";
import BaseButton from "../components/base/BaseButton.vue";
import BaseSlider from "../components/base/BaseSlider.vue";

const store = useGameStore();
const dragging = ref(false);

function onKeydown(event: KeyboardEvent) {
  if (
    event.key !== "Enter" ||
    event.repeat ||
    document.querySelector('[role="dialog"]')
  ) {
    return;
  }
  const target = event.target;
  if (
    target instanceof HTMLElement &&
    target.closest("button, a, select, textarea, input:not([type='range'])")
  ) {
    return;
  }
  if (store.relativeColors?.color1) {
    event.preventDefault();
    submit();
  }
}

// Ensure the relative mode is initialized when component loads
onMounted(() => {
  if (store.gameType !== "relative") {
    store.updateGameType("relative");
    store.startOver(); // This will initialize the game mode and start a round
  }
  // If we're already in relative mode but don't have colors, just start a new round
  else if (!store.relativeColors || !store.relativeColors.color1) {
    store.startNewRound();
  }
  window.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
});

// Create a computed property for the slider - using proper Pinia reactivity
const valueDifference = computed({
  // The slider only renders once relativeColors exists, by which point the
  // mode state (and userValueDifference) has been initialized.
  get: () => store.userValueDifference as number,
  // BaseSlider emits the input's string value; parseInt coerces to string.
  set: (value: number | string) =>
    store.updateUserValueDifference(Number.parseInt(String(value), 10)),
});

function submit() {
  store.checkGuess(); // Using the Pinia store method
}
</script>

<template>
  <StudioWorkbench :aya-expression="dragging ? 'thinking' : 'neutral'">
    <template v-if="store.relativeColors?.color1">
      <p class="text-center text-sm text-ink-soft">
        {{ $t("gameModes.relative.instructions") }}
      </p>

      <!-- Two chips on the neutral mat -->
      <NeutralViewingMat fill>
        <div :key="store.currentRound" class="relative-pair swatch-enter">
          <div
            class="relative-chip rounded-[10px] border-2 border-white shadow-lg"
            :style="`background-color: hsl(${store.relativeColors.color1.h}, ${store.relativeColors.color1.s}%, ${store.relativeColors.color1.v}%)`"
          ></div>
          <div
            class="relative-chip rounded-[10px] border-2 border-white shadow-lg"
            :style="`background-color: hsl(${store.relativeColors.color2.h}, ${store.relativeColors.color2.s}%, ${store.relativeColors.color2.v}%)`"
          ></div>
        </div>
      </NeutralViewingMat>
    </template>

    <!-- Value difference control + submit -->
    <div class="paper-card flex flex-col gap-3 px-3 pt-3 pb-3 lg:px-5 lg:py-4">
      <template v-if="store.relativeColors?.color1">
        <p
          class="text-center font-display font-bold lg:text-left"
          aria-hidden="true"
        >
          {{ $t("gameModes.relative.valueDifference") }}
        </p>
        <BaseSlider
          v-model="valueDifference"
          :aria-label="$t('gameModes.relative.valueDifference')"
          :min="1"
          :max="100"
          variant="default"
          @active="(v) => (dragging = v)"
        />
      </template>

      <BaseButton
        variant="primary"
        size="lg"
        full-width
        class-name="lg:ml-auto lg:w-auto lg:min-w-60"
        :disabled="!store.relativeColors?.color1"
        @click="submit"
      >
        {{ $t("submit") }}
      </BaseButton>
    </div>
  </StudioWorkbench>
</template>

<style scoped>
/* Two chips as large as the mat stage allows (128px phone / 176px desktop
   at most), shrinking with the stage height on short screens. */
.relative-pair {
  --gap: 2rem;
  --max: 128px;
  display: flex;
  height: 100%;
  align-items: center;
  justify-content: center;
  gap: var(--gap);
}

.relative-chip {
  --size: min(100cqh - 8px, (100cqw - var(--gap)) / 2, var(--max));
  width: var(--size);
  height: var(--size);
}

@media (min-width: 64rem) {
  .relative-pair {
    --gap: 3rem;
    --max: 176px;
  }
}
</style>
