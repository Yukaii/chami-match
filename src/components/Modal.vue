<template>
  <div :class="className" @click="onClose">
    <div
      class="animate-pop-in z-50 flex max-h-[85%] w-[92%] flex-col space-y-4 overflow-auto rounded-2xl border border-paper-edge bg-paper p-5 text-ink shadow-[var(--shadow-card)] sm:p-6"
      :class="[sizeClass]"
      @click.stop
    >
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { cn } from "../utils/index";

export type ModalSize = "small" | "default" | "medium" | "large" | "xl";

const props = withDefaults(
  defineProps<{
    isOpen?: boolean;
    modalClass?: string;
    size?: ModalSize;
  }>(),
  {
    isOpen: false,
    modalClass: "",
    size: "default",
  },
);

const sizeClass = computed(() => {
  const sizes: Record<ModalSize, string> = {
    small: "max-w-xs",
    default: "max-w-xs",
    medium: "max-w-md",
    large: "max-w-lg",
    xl: "max-w-xl",
  };
  return sizes[props.size] || sizes.default;
});

const className = computed(() => {
  return cn(
    "fixed left-0 top-0 z-50 flex size-full items-center justify-center bg-[rgb(44_38_35/0.45)] backdrop-blur-xs",
    props.modalClass,
    !props.isOpen && "hidden",
  );
});

const emit = defineEmits<{
  onClose: [];
}>();
const onClose = () => {
  emit("onClose");
};
</script>

<style scoped>
@keyframes pop-in {
  0% {
    opacity: 0;
    transform: scale(0.96) translateY(12px);
  }
  100% {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.animate-pop-in {
  animation: pop-in 0.24s var(--ease-studio) forwards;
}

@media (prefers-reduced-motion: reduce) {
  .animate-pop-in {
    animation: none;
  }
}
</style>
