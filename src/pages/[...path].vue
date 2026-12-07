<script setup lang="ts">
import { PhArrowLeft } from "@phosphor-icons/vue";
import { useI18n } from "vue-i18n";
import BaseButton from "../components/base/BaseButton.vue";

const { t } = useI18n();
</script>

<template>
  <div
    class="flex h-full items-center justify-center overflow-y-auto px-4 py-10"
  >
    <section
      class="paper-card flex w-full max-w-md flex-col items-center gap-4 px-6 py-8 text-center"
    >
      <span class="washi-tape -rotate-1 font-mono">404</span>
      <h1 class="font-display text-2xl font-bold text-ink">
        {{ t("notFound.title") }}
      </h1>
      <p class="text-sm leading-relaxed text-ink-soft">
        {{ t("notFound.description") }}
      </p>
      <BaseButton variant="primary" size="md" to="/" class-name="mt-1">
        <PhArrowLeft :size="16" aria-hidden="true" />
        {{ t("notFound.backHome") }}
      </BaseButton>
    </section>
  </div>
</template>
