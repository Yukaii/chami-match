<template>
  <!-- Swatch chip; sized by its parent (the mat's swatch stage). -->
  <div
    class="aspect-square w-full rounded-[10px] border border-black/12 lg:aspect-[1.18/1]"
    :style="{ backgroundColor: colorStr }"
  />
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useGameStore } from "../stores/game";
import { hsvToRgb } from "../utils";
import { oklabToRgb } from "../utils/colorSpaceUtils";
import { asHSV, asOklab, asRGB } from "../utils/colorTypes";
import type { AnyColor } from "../types/game";

const store = useGameStore();
const colorSpace = computed(() => store.colorSpace);

const props = defineProps<{
  color: AnyColor;
}>();

const colorStr = computed(() => {
  // Check which color space we're using
  if (colorSpace.value === "rgb") {
    // RGB color space
    const { r, g, b } = asRGB(props.color);
    return `rgb(${r}, ${g}, ${b})`;
  }

  if (colorSpace.value === "oklab") {
    // OKLAB color space - convert to RGB for display
    const { L, a, b } = asOklab(props.color);
    const rgb = oklabToRgb(L, a, b);
    return `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
  }

  // Default HSV color space
  const { h, s, v } = asHSV(props.color);
  const rgbColor = hsvToRgb(h, s, v);
  return `rgb(${rgbColor.r}, ${rgbColor.g}, ${rgbColor.b})`;
});
</script>
