<script setup lang="ts">
// Gouache "paper flake" confetti for a first-try match: ~16 torn paper
// chips in studio pigments that drift down the parent for 1.5s.
//
// Fills its positioned parent (absolute, inset 0, clipped), so the parent
// decides where flakes may fall. StudioWorkbench only places this over the
// Aya card / header area, never over the Neutral Viewing Mat. Nothing is
// rendered under prefers-reduced-motion.
import { onBeforeUnmount, ref, watch } from "vue";

const props = defineProps<{
  /** Increment to drop a new burst; 0 renders nothing. */
  burst: number;
}>();

// Terracotta, ochre, sage, slate-teal (the studio pigments).
const PIGMENTS = ["#b5653f", "#d39b3f", "#7d9a7f", "#5c9391"];
const COUNT = 16;
const DURATION_MS = 1500;

interface Flake {
  id: string;
  style: Record<string, string>;
}

const flakes = ref<Flake[]>([]);
let clearTimer: ReturnType<typeof setTimeout> | undefined;

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function makeFlakes(burst: number): Flake[] {
  return Array.from({ length: COUNT }, (_, i) => {
    const w = rand(7, 12);
    // Irregular corners read as torn gouache paper rather than glitter.
    const r = () => `${Math.round(rand(25, 60))}%`;
    const delay = rand(0, 260);
    return {
      id: `${burst}-${i}`,
      style: {
        left: `${((i + rand(0.1, 0.9)) / COUNT) * 100}%`,
        width: `${w}px`,
        height: `${w * rand(0.55, 0.85)}px`,
        background: PIGMENTS[i % PIGMENTS.length],
        borderRadius: `${r()} ${r()} ${r()} ${r()} / ${r()} ${r()} ${r()} ${r()}`,
        "--dx": `${rand(-28, 28)}px`,
        "--r0": `${rand(-40, 40)}deg`,
        "--r1": `${rand(160, 360) * (Math.random() < 0.5 ? -1 : 1)}deg`,
        animationDelay: `${delay}ms`,
        animationDuration: `${DURATION_MS - delay}ms`,
      },
    };
  });
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

watch(
  () => props.burst,
  (burst) => {
    clearTimeout(clearTimer);
    if (!burst || prefersReducedMotion()) {
      flakes.value = [];
      return;
    }
    flakes.value = makeFlakes(burst);
    clearTimer = setTimeout(() => {
      flakes.value = [];
    }, DURATION_MS + 50);
  },
);

onBeforeUnmount(() => clearTimeout(clearTimer));
</script>

<template>
  <div
    v-if="flakes.length"
    class="paper-flakes pointer-events-none absolute inset-0 overflow-hidden"
    aria-hidden="true"
  >
    <span
      v-for="flake in flakes"
      :key="flake.id"
      class="flake"
      :style="flake.style"
    />
  </div>
</template>

<style scoped>
.paper-flakes {
  container-type: size;
  z-index: 20;
}

.flake {
  position: absolute;
  top: 0;
  opacity: 0;
  /* Matte gouache: a lighter top edge and a faint paper shadow. */
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.28),
    0 1px 1px rgb(44 38 35 / 0.18);
  animation-name: flake-drift;
  animation-timing-function: cubic-bezier(0.33, 0.1, 0.55, 1);
  animation-fill-mode: both;
}

@keyframes flake-drift {
  0% {
    opacity: 0;
    transform: translate(0, -14px) rotate(var(--r0));
  }
  12% {
    opacity: 0.95;
  }
  80% {
    opacity: 0.9;
  }
  100% {
    opacity: 0;
    transform: translate(var(--dx), calc(100cqh + 6px)) rotate(var(--r1));
  }
}
</style>
