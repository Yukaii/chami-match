<script setup lang="ts">
// An illustrated portrait of Aya or Prof. Yanagi on its cream paper ground.
// Size it with a class on the component; the art fills it. `crop` picks
// the bust (cards) or the face crop (small avatars); `lgCrop` switches crop
// at the lg breakpoint through <picture>, so only one file downloads.
// Falls back to the original SVG bust if the image fails to load.
// Decorative by default (aria-hidden); pass `label` when it carries meaning.
import { computed, onMounted, ref, watch } from "vue";
import {
  portraitUrl,
  SPEAKER_EXPRESSIONS,
  type PortraitCrop,
  type PortraitExpression,
  type Speaker,
} from "../utils/storyArt";
import type { AyaExpression } from "./AyaMascot.vue";
import AyaMascot from "./AyaMascot.vue";
import YanagiBust from "./YanagiBust.vue";

const props = withDefaults(
  defineProps<{
    speaker: Speaker;
    expression?: PortraitExpression;
    crop?: PortraitCrop;
    lgCrop?: PortraitCrop;
    /** Scale the art toward the head, for small busts where the face
     *  matters more than the apron (1 = the full bust). */
    zoom?: number;
    label?: string;
  }>(),
  {
    expression: "neutral",
    crop: "bust",
    lgCrop: undefined,
    zoom: 1,
    label: undefined,
  },
);

const src = computed(() =>
  portraitUrl(props.speaker, props.expression, props.crop),
);
const lgSrc = computed(() =>
  props.lgCrop && props.lgCrop !== props.crop
    ? portraitUrl(props.speaker, props.expression, props.lgCrop)
    : undefined,
);

const failed = ref(false);
watch(src, () => (failed.value = false));

// Expressions swap mid-conversation and on every round result; warm the
// cache for the speaker's other faces once the page is idle so a swap
// never shows a blank frame.
onMounted(() => {
  const warm = () => {
    for (const expression of SPEAKER_EXPRESSIONS[props.speaker]) {
      for (const crop of new Set([props.crop, props.lgCrop ?? props.crop])) {
        const url = portraitUrl(props.speaker, expression, crop);
        if (url) new Image().src = url;
      }
    }
  };
  if ("requestIdleCallback" in window) requestIdleCallback(warm);
  else setTimeout(warm, 300);
});

const ayaFallback = computed(() => props.expression as AyaExpression);
</script>

<template>
  <span
    class="character-portrait relative block overflow-hidden bg-[#f8f2e6]"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
    :data-speaker="speaker"
    :data-expression="expression"
  >
    <picture v-if="src && !failed">
      <source v-if="lgSrc" media="(min-width: 1024px)" :srcset="lgSrc" />
      <img
        :src="src"
        alt=""
        decoding="async"
        draggable="false"
        class="size-full object-cover object-[50%_15%] select-none"
        :style="
          zoom !== 1
            ? { transform: `scale(${zoom})`, transformOrigin: '50% 28%' }
            : undefined
        "
        @error="failed = true"
      />
    </picture>
    <YanagiBust v-else-if="speaker === 'yanagi'" size="100%" />
    <AyaMascot v-else size="100%" :expression="ayaFallback" />
  </span>
</template>

<style scoped>
/* The art is painted on cream paper; dim it a touch in dark mode so it
   sits on the dark cards like a print rather than a light box. */
:global(.dark) .character-portrait img {
  filter: brightness(0.9) saturate(0.95);
}
</style>
