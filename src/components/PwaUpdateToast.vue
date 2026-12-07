<template>
  <Transition name="pwa-toast">
    <div
      v-if="updateAvailable"
      role="status"
      aria-live="polite"
      class="pointer-events-none fixed inset-x-3 bottom-3 z-40 flex justify-center sm:inset-x-auto sm:right-5 sm:bottom-5 sm:justify-end"
    >
      <div
        class="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-paper-edge bg-paper px-4 py-3 text-ink shadow-[var(--shadow-card)]"
      >
        <span
          class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-terracotta-soft text-accent-ink"
          aria-hidden="true"
        >
          <PhArrowsClockwise :size="18" weight="bold" />
        </span>

        <p class="min-w-0 flex-1 text-sm font-medium text-ink">
          {{ $t("pwa.updateAvailable") }}
        </p>

        <div class="flex shrink-0 items-center gap-1.5">
          <BaseButton variant="primary" size="xs" @click="applyUpdate">
            {{ $t("pwa.updateAction") }}
          </BaseButton>
          <button
            type="button"
            class="flex size-8 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-paper-warm hover:text-ink"
            :aria-label="$t('pwa.dismiss')"
            @click="dismissUpdate"
          >
            <PhX :size="16" weight="bold" />
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { PhArrowsClockwise, PhX } from "@phosphor-icons/vue";
import { usePwaUpdate } from "../composables/usePwaUpdate";
import BaseButton from "./base/BaseButton.vue";

const { updateAvailable, applyUpdate, dismissUpdate } = usePwaUpdate();
</script>

<style scoped>
.pwa-toast-enter-active,
.pwa-toast-leave-active {
  transition:
    opacity 180ms var(--ease-studio),
    transform 180ms var(--ease-studio);
}

.pwa-toast-enter-from,
.pwa-toast-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
