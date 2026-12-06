<template>
  <!-- Matte clay hearts. Always rendered outside the Neutral Viewing Mat. -->
  <div
    class="inline-flex items-center gap-1"
    role="img"
    :aria-label="
      $t('studio.livesStatus', { n: store.lives, max: store.maxLife })
    "
  >
    <span
      v-for="life in store.maxLife"
      :key="life"
      class="heart inline-flex"
      :class="{ 'is-lost': life > store.lives }"
      aria-hidden="true"
    >
      <PhHeart :size="20" weight="fill" />
    </span>
  </div>
</template>

<script setup lang="ts">
import { PhHeart } from "@phosphor-icons/vue";
import { useGameStore } from "../stores/game";

const store = useGameStore();
</script>

<style scoped>
/* A lost heart shrinks and fades over 420ms (README §5, "Miss"). Refilled
   hearts (a new round) come back on the same curve. */
.heart {
  color: var(--color-heart);
  transition:
    transform 420ms var(--ease-studio),
    opacity 420ms var(--ease-studio),
    color 420ms var(--ease-studio);
}

.heart.is-lost {
  color: var(--color-heart-lost);
  opacity: 0.28;
  transform: scale(0.72);
}
</style>
