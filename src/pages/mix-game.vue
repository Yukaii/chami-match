<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useGameStore } from "../stores/game";
import { PIGMENTS } from "../utils/paints";

const store = useGameStore();
const realtimePreview = computed(() => store.realtimePreview);

// Same cold-load guard as the Standard page (/game).
if (store.gameType !== "mixing" || !store.currentGameMode) {
  store.updateGameType("mixing");
  store.startOver();
}

onMounted(() => {
  if (store.currentRound === 0) {
    store.startNewRound();
  }
});

// The recipe appears once the first round has loaded the pigment mixer.
const recipe = computed(() => store.currentGameMode?.state?.mixRecipe ?? null);

const dragging = ref(false);

// As on /game: hide the guess chip in blind-mix mode until the first try.
const hasSubmittedThisRound = ref(false);
watch(
  () => store.currentRound,
  () => {
    hasSubmittedThisRound.value = false;
  },
);
const guessRevealed = computed(
  () => realtimePreview.value || hasSubmittedThisRound.value,
);
</script>

<template>
  <StudioWorkbench :aya-expression="dragging ? 'thinking' : 'neutral'">
    <NeutralViewingMat fill>
      <div class="swatch-pair">
        <!-- The recipe: two paints and their ratio. The mix is hidden. -->
        <figure class="swatch-fig">
          <div
            :key="store.currentRound"
            class="swatch swatch-enter recipe"
            :aria-busy="!recipe"
          >
            <template v-if="recipe">
              <template v-for="(part, i) in recipe" :key="part.pigment">
                <span v-if="i > 0" class="recipe-plus" aria-hidden="true"
                  >+</span
                >
                <div class="recipe-paint">
                  <span
                    class="paint-dab"
                    :style="{ background: PIGMENTS[part.pigment] }"
                    aria-hidden="true"
                  />
                  <span class="paint-name">{{
                    $t(`mixing.pigments.${part.pigment}`)
                  }}</span>
                  <span class="paint-parts">{{
                    $t("mixing.parts", { n: part.parts }, part.parts)
                  }}</span>
                </div>
              </template>
            </template>
            <span v-else class="text-sm text-mat-ink-muted">{{
              $t("mixing.loading")
            }}</span>
          </div>
          <figcaption class="mat-pill">{{ $t("mixing.recipe") }}</figcaption>
        </figure>

        <figure class="swatch-fig">
          <ColorBlock
            v-if="guessRevealed"
            class="swatch"
            :color="store.userColor!"
          />
          <div
            v-else
            class="swatch flex flex-col items-center justify-center gap-1 rounded-[10px] border border-dashed border-mat-ink/35 bg-mat-pill/65 px-2 text-center text-mat-ink-muted"
            aria-hidden="true"
          >
            <span class="font-mono text-2xl font-bold leading-none">?</span>
            <span class="text-[11px] font-semibold leading-tight">{{
              $t("studio.blindMixHint")
            }}</span>
          </div>
          <figcaption class="mat-pill">{{ $t("mixing.yourMix") }}</figcaption>
        </figure>
      </div>
    </NeutralViewingMat>

    <MixingTray
      :disabled="!recipe"
      @active="dragging = $event"
      @submitted="hasSubmittedThisRound = true"
    />
  </StudioWorkbench>
</template>

<style scoped>
/* Same swatch sizing as the Standard page (/game). */
.swatch-pair {
  --gap: 18px;
  --caption: 34px;
  display: flex;
  height: 100%;
  align-items: center;
  justify-content: center;
  gap: var(--gap);
}

.swatch-fig {
  --w: min((100cqw - var(--gap)) / 2, (100cqh - var(--caption)) * 1.4, 420px);
  display: flex;
  width: var(--w);
  flex-direction: column;
  gap: 8px;
}

.swatch-fig > .swatch {
  height: min(var(--w), 100cqh - var(--caption));
}

/* Recipe card: paper, with the paints side by side. */
.recipe {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(4px, 2cqw, 14px);
  border-radius: 10px;
  background: var(--color-paper);
  padding: 8px;
  box-shadow: 0 1px 2px rgb(44 38 35 / 0.12);
}

.recipe-paint {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  text-align: center;
}

/* Slightly irregular, like a dab of paint from the tube. */
.paint-dab {
  width: min(100%, 92px);
  aspect-ratio: 1;
  border-radius: 46% 54% 50% 50% / 52% 46% 54% 48%;
  box-shadow:
    inset 0 -6px 10px rgb(0 0 0 / 0.18),
    inset 0 4px 6px rgb(255 255 255 / 0.25);
}

.paint-name {
  font-size: 12px;
  font-weight: 600;
  line-height: 1.2;
  color: var(--color-ink);
}

.paint-parts {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--color-ink-muted);
}

.recipe-plus {
  font-family: var(--font-mono);
  font-size: 20px;
  font-weight: 700;
  color: var(--color-ink-muted);
}

@media (min-width: 64rem) {
  .swatch-pair {
    --gap: 28px;
  }

  .paint-name {
    font-size: 14px;
  }
}
</style>
