<script setup lang="ts">
// The protan/deutan simulation lens (Settings › Vision simulation). Holds
// the SVG filters and applies the active one to <html>. Filtering the root
// element matters: a `filter` on any other element would become the
// containing block for its position: fixed descendants (modals, sticky
// bars) and shift them; the root element is exempt.
import { watchEffect } from "vue";
import { useGameStore } from "../stores/game";
import { type Dichromacy, feColorMatrixValues } from "../utils/colorVision";

const store = useGameStore();
const lenses: Dichromacy[] = ["protan", "deutan"];

watchEffect(() => {
  const lens = store.visionLens;
  document.documentElement.style.filter =
    lens === "none" ? "" : `url(#vision-lens-${lens})`;
});
</script>

<template>
  <svg
    aria-hidden="true"
    width="0"
    height="0"
    class="pointer-events-none absolute"
    focusable="false"
  >
    <filter
      v-for="lens in lenses"
      :id="`vision-lens-${lens}`"
      :key="lens"
      color-interpolation-filters="linearRGB"
    >
      <feColorMatrix type="matrix" :values="feColorMatrixValues(lens)" />
    </filter>
  </svg>
</template>
