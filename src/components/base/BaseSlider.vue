<template>
  <div class="flex w-full items-center gap-2.5">
    <label
      v-if="label"
      :for="inputId"
      class="w-8 shrink-0 rounded-lg border border-paper-edge bg-paper-warm py-1 text-center font-mono text-sm font-semibold text-ink"
      >{{ label }}<span class="sr-only">:</span></label
    >
    <div class="slider-wrap relative flex h-11 min-w-0 flex-1 items-center">
      <!-- The real range input: invisible, full height (44px hit area). -->
      <input
        :id="inputId"
        :value="modelValue"
        :aria-label="ariaLabel"
        type="range"
        :min="min"
        :max="max"
        :step="step"
        :class="['studio-range absolute inset-0 z-10 size-full', className]"
        @input="handleInput"
        @pointerdown="setActive(true)"
        @pointerup="setActive(false)"
        @pointercancel="setActive(false)"
        @blur="setActive(false)"
      />

      <!-- Visible track. Inset by half a thumb so the thumb centre lines
           up with the native thumb at both ends. -->
      <div
        class="track pointer-events-none h-4 w-full rounded-full"
        :class="trackGradient ? '' : variantBackgroundClass"
        :style="trackGradient ? { background: trackGradient } : undefined"
      />

      <!-- Neutral ceramic thumb -->
      <div
        class="thumb pointer-events-none absolute top-1/2"
        :class="{ 'is-active': isActive }"
        :style="{
          left: `calc(${THUMB / 2}px + (100% - ${THUMB}px) * ${fraction})`,
        }"
      />
    </div>

    <div
      v-if="showValue"
      aria-hidden="true"
      class="min-w-14 shrink-0 rounded-[9px] border border-[#d4d4d4] bg-[#efefef] px-1.5 py-[7px] text-center font-mono text-[13px] font-semibold text-[#2b2b2b] tabular-nums dark:border-[#3a3a3a] dark:bg-[#262626] dark:text-[#ededed]"
    >
      {{ modelValue }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { useStudioAudio } from "../../composables/useStudioAudio";

export type SliderVariant =
  | "default"
  | "hue"
  | "saturation"
  | "value"
  | "red"
  | "green"
  | "blue"
  | "lightness"
  | "a-axis"
  | "b-axis";

const props = withDefaults(
  defineProps<{
    modelValue: number | string;
    min?: number | string;
    max?: number | string;
    step?: number | string;
    variant?: SliderVariant;
    /**
     * Optional CSS background for the track (e.g. a gradient built from the
     * current color). Overrides the static `variant` gradient.
     */
    trackGradient?: string;
    label?: string;
    /** Accessible name when the visible label lives outside this component. */
    ariaLabel?: string;
    showValue?: boolean;
    className?: string;
  }>(),
  {
    min: 0,
    max: 100,
    step: 1,
    variant: "default",
    trackGradient: undefined,
    label: "",
    ariaLabel: undefined,
    showValue: true,
    className: "",
  },
);

/** Thumb diameter in px; must match the native thumb width below. */
const THUMB = 26;

const inputId = useId();

// A range input's value is always a string; callers parse it (parseInt).
const emit = defineEmits<{
  "update:modelValue": [value: string];
  /** true while the thumb is being dragged (pointer down). */
  active: [value: boolean];
}>();

const isActive = ref(false);

function setActive(value: boolean) {
  if (isActive.value === value) return;
  isActive.value = value;
  emit("active", value);
}

const fraction = computed(() => {
  const span = Number(props.max) - Number(props.min);
  if (!span) return 0;
  const f = (Number(props.modelValue) - Number(props.min)) / span;
  return Math.min(1, Math.max(0, f));
});

const variantBackgroundClass = computed(() => {
  switch (props.variant) {
    case "hue":
      return "hue-slider";
    case "saturation":
      return "saturation-slider";
    case "value":
      return "value-slider";
    case "red":
      return "red-slider";
    case "green":
      return "green-slider";
    case "blue":
      return "blue-slider";
    case "lightness":
      return "lightness-slider";
    case "a-axis":
      return "a-axis-slider";
    case "b-axis":
      return "b-axis-slider";
    default:
      return "neutral-slider";
  }
});

// A brush swish while the value moves (throttled to one per 95ms).
const { playBrushThrottled } = useStudioAudio();

const handleInput = (event: Event) => {
  playBrushThrottled();
  emit("update:modelValue", (event.target as HTMLInputElement).value);
};
</script>

<style scoped>
.studio-range {
  -webkit-appearance: none;
  appearance: none;
  margin: 0;
  background: transparent;
  opacity: 0;
  cursor: pointer;
}

.studio-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 26px;
  height: 26px;
}

.studio-range::-moz-range-thumb {
  width: 26px;
  height: 26px;
  border: 0;
}

.track {
  border: 1px solid rgb(44 38 35 / 0.22);
  box-shadow: inset 0 1px 3px rgb(0 0 0 / 0.16);
}

.thumb {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #f9f9f9;
  border: 2.5px solid #353535;
  box-shadow:
    0 2px 6px rgb(0 0 0 / 0.24),
    inset 0 1px 0 #fff;
  transform: translate(-50%, -50%);
  transition:
    transform 90ms var(--ease-spring),
    box-shadow 120ms ease;
}

.thumb::after {
  content: "";
  position: absolute;
  inset: 6px;
  border-radius: 50%;
  background: #353535;
  opacity: 0.22;
}

/* Drag + keyboard focus: soft charcoal halo, no pink ring. */
.thumb.is-active,
.studio-range:focus-visible ~ .thumb {
  transform: translate(-50%, -50%) scale(1.16);
  box-shadow:
    0 0 0 4px rgb(44 38 35 / 0.22),
    0 3px 8px rgb(0 0 0 / 0.25);
}

.studio-range:focus-visible ~ .thumb {
  outline: 3px solid var(--color-ink);
  outline-offset: 3px;
}

:global(.dark) .thumb.is-active,
:global(.dark) .studio-range:focus-visible ~ .thumb {
  box-shadow:
    0 0 0 4px rgb(237 237 237 / 0.25),
    0 3px 8px rgb(0 0 0 / 0.4);
}

.studio-range:focus-visible {
  outline: none;
}

@media (prefers-reduced-motion: reduce) {
  .thumb {
    transition: none;
  }
}

.neutral-slider {
  background: linear-gradient(to right, #3a3a3a, #d9d9d9);
}

.hue-slider {
  background: linear-gradient(
    to right,
    #ff0000 0%,
    #ffff00 17%,
    #00ff00 33%,
    #00ffff 50%,
    #0000ff 67%,
    #ff00ff 83%,
    #ff0000 100%
  );
}

.saturation-slider {
  background: linear-gradient(to right, #808080, #0000ff);
}

.value-slider {
  background: linear-gradient(to right, #000000, #ffffff);
}

.red-slider {
  background: linear-gradient(to right, #000000, #ff0000);
}

.green-slider {
  background: linear-gradient(to right, #000000, #00ff00);
}

.blue-slider {
  background: linear-gradient(to right, #000000, #0000ff);
}

.lightness-slider {
  background: linear-gradient(to right, #000000, #ffffff);
}

.a-axis-slider {
  background: linear-gradient(to right, #00ff00, #ff0000);
}

.b-axis-slider {
  background: linear-gradient(to right, #0000ff, #ffff00);
}
</style>
