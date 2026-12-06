<script setup lang="ts">
import { useRouter } from "vue-router";
import { useGameStore } from "../stores/game";
import { PhTrophy } from "@phosphor-icons/vue";
import BaseButton from "./base/BaseButton.vue";

const router = useRouter();
const store = useGameStore();
const emit = defineEmits<{
  startOver: [];
}>();

function goToHome() {
  router.push("/");
}

function startOver() {
  // Use the Pinia store to reset
  store.startOver();

  // Still emit event for backward compatibility
  emit("startOver");
}

function viewLeaderboard() {
  if (store.currentChallengeId) {
    // router.push({ name: 'ChallengeLeaderboard', params: { id: store.currentChallengeId } }); // No longer navigate
    store.toggleLeaderboardPopup(); // Toggle the popup instead
  }
}

function startChallenge() {
  store.toggleCreateChallengePopup();
}
</script>

<template>
  <nav
    class="flex w-full items-center justify-between gap-2"
    :aria-label="$t('studio.gameNav')"
  >
    <div class="flex items-center gap-2">
      <BaseButton variant="paper" size="sm" @click="goToHome">
        <span aria-hidden="true">←</span> {{ $t("home") }}
      </BaseButton>

      <!-- Create Challenge (not in challenge mode, server available) -->
      <BaseButton
        v-if="!store.currentChallengeId && store.isServerAvailable"
        variant="paper"
        size="sm"
        @click="startChallenge"
      >
        <ph-trophy :size="16" aria-hidden="true" />
        <!-- Icon-only on phones so the nav stays one row in every locale -->
        <span class="sr-only sm:not-sr-only">{{ $t("challengeFriends") }}</span>
      </BaseButton>
    </div>

    <div class="flex items-center gap-2">
      <!-- Challenge mode indicator -->
      <span
        v-if="store.currentChallengeId && store.isServerAvailable"
        class="hidden rounded-lg bg-sage-soft px-2 py-1 text-xs font-bold text-sage-ink sm:inline"
      >
        {{ $t("challengeMode") }}
      </span>

      <!-- View Leaderboard (challenge mode, server available) -->
      <BaseButton
        v-if="store.currentChallengeId && store.isServerAvailable"
        variant="info"
        size="sm"
        @click="viewLeaderboard"
      >
        {{ $t("viewLeaderboard") }}
      </BaseButton>

      <!-- Server unavailable -->
      <span v-if="!store.isServerAvailable" class="text-xs text-ink-muted">
        {{ $t("serverUnavailableShort") }}
      </span>

      <BaseButton variant="paper" size="sm" @click="startOver">
        <span aria-hidden="true">↺</span> {{ $t("startOver") }}
      </BaseButton>
    </div>
  </nav>
</template>
