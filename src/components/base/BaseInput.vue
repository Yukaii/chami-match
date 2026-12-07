<template>
  <div class="w-auto">
    <label v-if="label" :for="id" class="mb-2 block font-medium text-ink">
      {{ label }}
    </label>
    <div class="relative">
      <input
        :id="id"
        :type="type"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :maxlength="maxLength"
        :class="inputClasses"
        @input="
          $emit('update:modelValue', ($event.target as HTMLInputElement).value)
        "
        @blur="$emit('blur', $event)"
        @focus="$emit('focus', $event)"
      />
      <div
        v-if="$slots.prefix"
        class="absolute inset-y-0 left-0 flex items-center pl-3"
      >
        <slot name="prefix" />
      </div>
      <div
        v-if="$slots.suffix"
        class="absolute inset-y-0 right-0 flex items-center pr-3"
      >
        <slot name="suffix" />
      </div>
    </div>
    <p v-if="helper" class="mt-1 text-sm text-ink-muted">
      {{ helper }}
    </p>
    <p v-if="error" class="mt-1 text-sm text-red-600 dark:text-red-400">
      {{ error }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { cn } from "../../utils";

export type InputVariant = "default" | "success" | "error";
export type InputSize = "sm" | "md" | "lg";

const props = withDefaults(
  defineProps<{
    modelValue?: string | number;
    id?: string;
    label?: string;
    type?: string;
    placeholder?: string;
    disabled?: boolean;
    variant?: InputVariant;
    size?: InputSize;
    maxLength?: string | number;
    helper?: string;
    error?: string;
    is3d?: boolean;
    fullWidth?: boolean;
    className?: string;
    overrideStyles?: boolean;
  }>(),
  {
    modelValue: "",
    id: () => `input-${Math.random().toString(36).substring(2, 9)}`,
    label: "",
    type: "text",
    placeholder: "",
    disabled: false,
    variant: "default",
    size: "md",
    maxLength: undefined,
    helper: "",
    error: "",
    is3d: false,
    fullWidth: true,
    className: "",
    overrideStyles: false,
  },
);

// Pre-existing quirk kept as-is: props never carry `$slots`, so these lookups
// are always undefined and the prefix/suffix padding is never applied.
const propSlots = (props as unknown as { $slots?: Record<string, unknown> })
  .$slots;

const sizeClasses = computed(() => ({
  sm: "px-2 py-1 text-sm",
  md: "px-3 py-2",
  lg: "px-4 py-3 text-lg",
}));

const variantClasses = computed(() => ({
  // Studio palette: paper field, terracotta focus (accent-ink in the
  // dark theme, where terracotta itself is too dim on charcoal paper).
  default:
    "border-paper-edge bg-paper-hi text-ink placeholder:text-ink-muted focus:border-terracotta focus:ring-terracotta/45 dark:focus:border-accent-ink dark:focus:ring-accent-ink/55",
  success:
    "border-green-300 focus:border-green-500 focus:ring-green-500 dark:border-green-600 dark:focus:border-green-400 dark:focus:ring-green-400",
  error:
    "border-red-300 focus:border-red-500 focus:ring-red-500 dark:border-red-600 dark:focus:border-red-400 dark:focus:ring-red-400",
}));

const inputClasses = computed(() => {
  // Base classes that are always applied
  const baseClasses = [
    "block rounded-lg border transition-all duration-200 focus:outline-none focus:ring-3 focus:ring-offset-2 focus:ring-offset-paper",
    sizeClasses.value[props.size],
    props.fullWidth ? "w-full" : "",
    propSlots?.prefix ? "pl-10" : "",
    propSlots?.suffix ? "pr-10" : "",
    props.disabled ? "cursor-not-allowed opacity-50 bg-paper-warm" : "",
    props.is3d
      ? "shadow-[0_4px_0_rgba(0,0,0,0.1),0_5px_5px_rgba(0,0,0,0.05)] hover:shadow-[0_3px_0_rgba(0,0,0,0.1),0_4px_4px_rgba(0,0,0,0.05)] focus:shadow-[0_1px_0_rgba(0,0,0,0.1),0_2px_2px_rgba(0,0,0,0.05)] hover:-translate-y-0.5 focus:-translate-y-1 active:translate-y-0.5 dark:shadow-[0_4px_0_rgba(0,0,0,0.15),0_5px_5px_rgba(0,0,0,0.05)]"
      : "",
  ];

  // Get variant classes if not overridden
  const variant = props.overrideStyles
    ? ""
    : variantClasses.value[props.variant];

  return cn(...baseClasses, variant, props.className);
});

defineEmits<{
  "update:modelValue": [value: string];
  blur: [event: FocusEvent];
  focus: [event: FocusEvent];
}>();
</script>

<style scoped>
/* The focus ring comes from the variant classes (studio accent). */
input:focus {
  outline: none;
}
</style>
