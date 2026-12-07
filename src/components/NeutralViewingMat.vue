<script setup lang="ts">
// The Neutral Viewing Mat: a 0%-chroma matboard that every swatch sits on.
// Everything rendered by this component is achromatic (R = G = B) in both
// themes: the board, its border, the label pills and the tone toggle. Keep
// studio colors (terracotta, sage, paper) and the mascot outside it.
//
// The padding is the "isolation buffer" between swatches and the warm
// frame: >= 20px on mobile, 24-28px on desktop.
import { onBeforeUnmount, ref, watch } from "vue";
import { useStudioAudio } from "../composables/useStudioAudio";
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
    /**
     * Grow to fill the workbench's leftover height. The slot is then
     * rendered in a `.mat-stage` size container, so the page can size its
     * swatches with `cqw`/`cqh` and the round fits the viewport.
     */
    fill?: boolean;
  }>(),
  { label: undefined, caption: undefined, bare: false, fill: false },
);

const store = useGameStore();

const tones: MatTone[] = ["n8", "n5"];
const { play } = useStudioAudio();

function setTone(tone: MatTone) {
  if (store.matTone === tone) return;
  play("ceramic");
  store.updateMatTone(tone);
}

// Eye-safe achromatic Δ badge: briefly displays the last slider round's
// channel error inside the mat header (strictly 0% chroma, zero red/green).
interface DeltaBadge {
  id: number;
  delta: number;
  matched: boolean;
  firstTry: boolean;
}
const deltaBadge = ref<DeltaBadge | null>(null);
let badgeTimer: ReturnType<typeof setTimeout> | undefined;

watch(
  () => store.lastRoundEvent,
  (event) => {
    clearTimeout(badgeTimer);
    if (!event || event.delta === undefined) {
      deltaBadge.value = null;
      return;
    }
    deltaBadge.value = {
      id: event.id,
      delta: event.delta,
      matched: event.kind !== "miss",
      firstTry: event.kind === "firstTry",
    };
    badgeTimer = setTimeout(() => {
      deltaBadge.value = null;
    }, 2600);
  },
);

onBeforeUnmount(() => clearTimeout(badgeTimer));
</script>

<template>
  <section
    class="neutral-mat relative rounded-[18px] border-2 px-5 pt-4 pb-5 max-lg:short:pt-3 max-lg:short:pb-4 lg:px-7 lg:pt-4 lg:pb-5"
    :class="{ 'flex flex-1 flex-col': fill }"
    :data-mat-tone="store.matTone"
    :aria-label="label ?? $t('studio.mat.label')"
  >
    <div
      v-if="!bare"
      class="mb-3.5 flex flex-wrap items-center justify-between gap-2 short:mb-2.5"
    >
      <div class="flex min-w-0 items-center gap-1.5">
        <span
          class="mat-pill"
          :class="{ 'hidden sm:inline-flex': deltaBadge }"
          aria-hidden="true"
        >
          <span class="mat-dot" />
          {{ label ?? $t("studio.mat.label") }}
        </span>
        <span
          v-if="deltaBadge"
          :key="deltaBadge.id"
          class="mat-pill mat-delta font-mono tabular-nums"
          role="status"
          aria-live="polite"
          data-testid="mat-delta"
        >
          Δ {{ deltaBadge.delta }}
          <template v-if="deltaBadge.firstTry"> · ★</template>
          <template v-else-if="deltaBadge.matched"> · ✓</template>
        </span>
      </div>
      <div class="flex items-center gap-1.5">
        <slot name="header-extra" />
        <div
          class="mat-toggle inline-flex gap-0.5 rounded-[9px] p-0.5"
          role="group"
          :aria-label="$t('studio.mat.toneGroup')"
        >
          <button
            v-for="tone in tones"
            :key="tone"
            type="button"
            class="mat-chip min-h-11 min-w-11 rounded-[7px] px-2.5 font-mono text-[11px] font-semibold max-lg:short:min-h-9 lg:min-h-8"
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
    </div>

    <p v-if="caption" class="mb-3.5 flex justify-center short:mb-2.5">
      <span class="mat-pill text-center">{{ caption }}</span>
    </p>

    <div v-if="fill" class="mat-stage">
      <slot />
    </div>
    <slot v-else />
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

/* A size container gets no height from its content, only from flex-grow.
   The floor keeps swatches judgeable on tiny screens (the workbench
   scrolls instead). A page whose stage content has a larger minimum sets
   `--stage-min` on the mat so it never spills past the border. */
.mat-stage {
  container-type: size;
  flex: 1 1 0;
  min-height: var(--stage-min, 150px);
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

.mat-delta {
  animation: delta-pop 220ms var(--ease-spring) both;
}

@keyframes delta-pop {
  from {
    opacity: 0;
    transform: scale(0.92);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
</style>
