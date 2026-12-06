<script setup lang="ts">
// The gold-foil "★" stamp for a first-try match: lands at 1.6x, overshoots
// to 0.92x and settles at 1x, tilted -6deg (380ms). Decorative; the parent
// positions it (absolutely, outside the Neutral Viewing Mat) and decides
// how long it stays.
withDefaults(
  defineProps<{
    show: boolean;
    /** Diameter in px. */
    size?: number;
  }>(),
  { size: 56 },
);
</script>

<template>
  <Transition name="stamp">
    <span
      v-if="show"
      class="gold-stamp pointer-events-none"
      :style="{ width: `${size}px`, height: `${size}px` }"
      aria-hidden="true"
    >
      <span class="gold-stamp__ring">
        <span :style="{ fontSize: `${Math.round(size * 0.46)}px` }">★</span>
      </span>
    </span>
  </Transition>
</template>

<style scoped>
.gold-stamp {
  display: grid;
  place-items: center;
  border-radius: 50%;
  padding: 3px;
  /* Foil: warm highlight, ochre body, deeper rim. */
  background:
    radial-gradient(
      circle at 32% 28%,
      rgb(255 246 214 / 0.95) 0 12%,
      transparent 36%
    ),
    conic-gradient(
      from 210deg,
      #c99438,
      #f0cf7c,
      #b9842c,
      #e8c062,
      #a8772a,
      #c99438
    );
  box-shadow:
    0 2px 0 #8a5a17,
    0 6px 14px rgb(44 38 35 / 0.28);
  transform: rotate(-6deg);
  animation: stamp-land 380ms var(--ease-spring) both;
}

.gold-stamp__ring {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  border-radius: 50%;
  border: 1.5px dashed rgb(110 70 16 / 0.55);
  color: #6e4610;
  font-weight: 700;
  line-height: 1;
  text-shadow: 0 1px 0 rgb(255 240 200 / 0.7);
}

@keyframes stamp-land {
  0% {
    opacity: 0;
    transform: scale(1.6) rotate(-6deg);
  }
  55% {
    opacity: 1;
    transform: scale(0.92) rotate(-6deg);
  }
  100% {
    opacity: 1;
    transform: scale(1) rotate(-6deg);
  }
}

.stamp-leave-active {
  transition:
    opacity 260ms ease,
    transform 260ms ease;
}

.stamp-leave-to {
  opacity: 0;
  transform: scale(0.96) rotate(-6deg);
}
</style>
