<template>
  <RouterLink
    v-if="to && !disabled"
    :to="to"
    :class="buttonClasses"
    @click="onClick"
  >
    <span class="relative flex items-center justify-center gap-2">
      <slot />
    </span>
  </RouterLink>
  <button
    v-else
    :type="type"
    :class="buttonClasses"
    :disabled="disabled"
    @click="onClick"
  >
    <span class="relative flex items-center justify-center gap-2">
      <slot />
    </span>
  </button>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { RouteLocationRaw } from "vue-router";
import { useStudioAudio } from "../../composables/useStudioAudio";
import { cn } from "../../utils";

// Paint Studio buttons: a tactile "lip" (a hard bottom shadow) that
// collapses when pressed. Studio hues are for the outer frame only; none of
// these variants are used inside the Neutral Viewing Mat.
export type ButtonVariant =
  | "primary" // terracotta CTA
  | "secondary" // sage
  | "paper" // cream paper, the default chrome button
  | "danger" // brick
  | "danger_outline"
  | "info" // slate pigment
  | "outline"
  | "ghost";
export type ButtonSize = "xs" | "sm" | "md" | "lg";

const props = withDefaults(
  defineProps<{
    variant?: ButtonVariant;
    size?: ButtonSize;
    type?: "button" | "submit" | "reset";
    fullWidth?: boolean;
    disabled?: boolean;
    /** Kept for existing callers; every solid variant is tactile now. */
    is3d?: boolean;
    className?: string;
    /** Drop the variant classes and use only `className`. */
    overrideStyles?: boolean;
    /** Skip the wooden-tap click sound. */
    silent?: boolean;
    /** Render as a crawlable `<RouterLink>` when provided. */
    to?: RouteLocationRaw;
  }>(),
  {
    variant: "primary",
    size: "md",
    type: "button",
    fullWidth: false,
    disabled: false,
    is3d: false,
    className: "",
    overrideStyles: false,
    silent: false,
  },
);

// `--lip` is the hard bottom edge; pressing translates down by the
// difference and shrinks it (see .studio-btn below).
const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-terracotta text-white [--lip:var(--color-terracotta-lip)] hover:bg-terracotta-hover",
  secondary:
    "bg-sage text-white [--lip:var(--color-sage-lip)] hover:bg-sage-hover",
  paper:
    "bg-paper text-ink border border-paper-edge [--lip:var(--color-paper-lip)] hover:bg-paper-hi",
  danger:
    "bg-brick text-white [--lip:var(--color-brick-lip)] hover:brightness-110",
  danger_outline:
    "bg-transparent text-brick border-2 border-brick hover:bg-terracotta-soft dark:text-accent-ink dark:border-accent-ink is-flat",
  info: "bg-slate-pigment text-white [--lip:var(--color-slate-pigment-lip)] hover:brightness-110",
  outline:
    "bg-transparent text-ink border-2 border-paper-edge hover:bg-paper-warm is-flat",
  ghost: "bg-transparent text-ink hover:bg-paper-warm is-flat",
};

// Touch targets stay >= 44px below lg; desktop can be a little denser.
const sizeClasses: Record<ButtonSize, string> = {
  xs: "min-h-8 px-2 py-0.5 text-xs rounded-lg",
  sm: "min-h-11 lg:min-h-[38px] px-3 py-1 text-sm rounded-[10px]",
  md: "min-h-11 px-4 py-2 text-[15px] rounded-[12px]",
  lg: "min-h-[52px] px-6 py-3 text-[17px] rounded-[12px]",
};

const buttonClasses = computed(() =>
  cn(
    "studio-btn inline-flex items-center justify-center font-display font-bold select-none",
    sizeClasses[props.size],
    props.fullWidth ? "w-full" : "",
    props.disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
    props.overrideStyles ? "" : variantClasses[props.variant],
    props.className,
  ),
);

const emit = defineEmits<{
  click: [event: MouseEvent];
}>();

// Every studio button answers with a soft wooden tap (unless muted).
const { play } = useStudioAudio();

function onClick(event: MouseEvent) {
  if (!props.silent) play("wood");
  emit("click", event);
}
</script>

<style scoped>
.studio-btn {
  --lip-h: 3px;
  box-shadow:
    0 var(--lip-h) 0 var(--lip, transparent),
    0 5px 12px rgb(44 38 35 / 0.14);
  transition:
    transform 110ms var(--ease-press),
    box-shadow 110ms var(--ease-press),
    background-color 140ms ease,
    filter 140ms ease;
}

.studio-btn.is-flat {
  box-shadow: none;
}

.studio-btn:not(:disabled):active {
  transform: translateY(2px);
  --lip-h: 1px;
}

.studio-btn.is-flat:not(:disabled):active {
  transform: translateY(1px);
}

@media (prefers-reduced-motion: reduce) {
  .studio-btn:not(:disabled):active {
    transform: none;
  }
}
</style>
