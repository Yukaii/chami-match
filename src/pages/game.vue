<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useGameStore } from "../stores/game";

const store = useGameStore();
const mode = computed(() => store.mode);
const realtimePreview = computed(() => store.realtimePreview);

// Make sure a standard round exists before the first render. On a cold load
// (refresh or a direct link to /game) initStore() is still awaiting the
// server health check and hasn't created a game mode yet, so ColorBlock would
// get an undefined color. Entering from the welcome screen or a challenge
// already did this, and is left untouched.
if (store.gameType !== "standard" || !store.currentGameMode) {
  store.updateGameType("standard");
  store.startOver();
}

onMounted(() => {
  // start a new round if current round is zero
  if (store.currentRound === 0) {
    store.startNewRound();
  }
});

// Aya squints ("thinking") while a slider is being dragged.
const dragging = ref(false);

// Track whether the player has submitted at least once this round, so in
// non-realtime ("blind mix") mode the guess chip doesn't look like a stuck
// black box before the first try.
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
    <!-- Swatches on the 0%-chroma mat -->
    <NeutralViewingMat fill>
      <div class="swatch-pair">
        <figure class="swatch-fig">
          <ColorBlock
            :key="store.currentRound"
            class="swatch swatch-enter"
            :color="store.randomColor!"
          />
          <figcaption class="mat-pill">{{ $t("actualColor") }}</figcaption>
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
          <figcaption class="mat-pill">{{ $t("guessedColor") }}</figcaption>
        </figure>
      </div>
    </NeutralViewingMat>

    <!-- Mixing tray: sliders, then color space + submit on one row -->
    <MixingTray
      :monochrome="mode === 'B/W'"
      @active="dragging = $event"
      @submitted="hasSubmittedThisRound = true"
    />
  </StudioWorkbench>
</template>

<style scoped>
/* Two swatches, as large as the mat stage allows in both directions. The
   width is at most half the stage (minus the gap); the height is at most
   the stage minus the caption. Tall stages get squares; short ones go
   wider, up to 1.4:1, before the width shrinks too. */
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

@media (min-width: 64rem) {
  .swatch-pair {
    --gap: 28px;
  }
}
</style>
