<script setup lang="ts">
// The Neutral Viewing Mat: a 0%-chroma matboard that every swatch sits on.
// Everything rendered by this component is achromatic (R = G = B) in both
// themes: the board, its border, the label pills and the tone toggle. Keep
// studio colors (terracotta, sage, paper) and the mascot outside it.
//
// The padding is the "isolation buffer" between swatches and the warm
// frame: >= 20px on mobile, 24-28px on desktop.
import { useGameStore } from "../stores/game";
import type { MatTone } from "../types/game";

withDefaults(
  defineProps<{
    /** Badge text; defaults to the generic mat label. */
    label?: string;
    /** Optional caption pill under the header (e.g. the illusion zone). */
    caption?: string;
    /** Hide the header (badge + tone toggle). */
    bare?: boolean;
  }>(),
  { label: undefined, caption: undefined, bare: false },
);

const store = useGameStore();

const tones: MatTone[] = ["n8", "n5"];

function setTone(tone: MatTone) {
  store.updateMatTone(tone);
}
</script>

<template>
  <section
    class="neutral-mat relative rounded-[18px] border-2 px-5 pt-4 pb-5 lg:px-7 lg:pt-5 lg:pb-6"
    :data-mat-tone="store.matTone"
    :aria-label="label ?? $t('studio.mat.label')"
  >
    <div
      v-if="!bare"
      class="mb-3.5 flex flex-wrap items-center justify-between gap-2"
    >
      <span class="mat-pill" aria-hidden="true">
        <span class="mat-dot" />
        {{ label ?? $t("studio.mat.label") }}
      </span>
      <div
        class="mat-toggle inline-flex gap-0.5 rounded-[9px] p-0.5"
        role="group"
        :aria-label="$t('studio.mat.toneGroup')"
      >
        <button
          v-for="tone in tones"
          :key="tone"
          type="button"
          class="mat-chip min-h-11 min-w-11 rounded-[7px] px-2.5 font-mono text-[11px] font-semibold lg:min-h-8"
          :class="{ 'is-active': store.matTone === tone }"
          :aria-pressed="store.matTone === tone"
          @click="setTone(tone)"
        >
          <template v-if="tone === 'n8'">
            <span class="dark:hidden">{{ $t("studio.mat.n8") }}</span>
            <span class="hidden dark:inline">{{ $t("studio.mat.n3") }}</span>
          </template>
          <template v-else>{{ $t("studio.mat.n5") }}</template>
        </button>
      </div>
    </div>

    <p v-if="caption" class="mb-3.5 flex justify-center">
      <span class="mat-pill text-center">{{ caption }}</span>
    </p>

    <slot />
  </section>
</template>

<style scoped>
.neutral-mat {
  --mat-bg: var(--color-mat);
  --mat-edge: var(--color-mat-border);
  background-color: var(--mat-bg);
  border-color: var(--mat-edge);
  box-shadow: inset 0 2px 6px rgb(0 0 0 / 0.06);
  color: var(--color-mat-ink);
  transition:
    background-color 220ms var(--ease-studio),
    border-color 220ms var(--ease-studio);
}

.neutral-mat[data-mat-tone="n5"] {
  --mat-bg: var(--color-mat-n5);
  --mat-edge: var(--color-mat-n5-border);
}

/* Focus rings inside the mat stay achromatic too. */
.neutral-mat :deep(:focus-visible) {
  outline-color: var(--color-mat-ink);
}

.mat-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-mat-ink);
}

.mat-toggle {
  background: var(--color-mat-pill);
  border: 1px solid var(--color-mat-pill-border);
}

.mat-chip {
  color: var(--color-mat-ink-muted);
  cursor: pointer;
}

.mat-chip.is-active {
  background: var(--color-mat-active);
  color: var(--color-mat-active-ink);
}
</style>
