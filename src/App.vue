<script setup lang="ts">
import { onMounted } from "vue";
import { useI18n } from "vue-i18n";
import AboutPopup from "./components/AboutPopup.vue";
import CreateChallengePopup from "./components/CreateChallengePopup.vue";
import ErrorBoundary from "./components/ErrorBoundary.vue";
import LeaderboardPopup from "./components/LeaderboardPopup.vue"; // Import Leaderboard Popup
import PwaUpdateToast from "./components/PwaUpdateToast.vue";
import RecordPopup from "./components/RecordPopup.vue";
import ResetPopup from "./components/ResetPopup.vue";
import SettingsPopup from "./components/SettingsPopup.vue";
import { useGameStore } from "./stores/game"; // Import store
import { applyTheme, getThemeChoice, watchSystemTheme } from "./utils/theme";

const { t, locale } = useI18n();

// Keep <html lang> in sync with the UI language so screen readers pick the
// right voice (index.html ships a static fallback).
useHead({ htmlAttrs: { lang: () => locale.value } });
const store = useGameStore(); // Use the store

// index.html already applied the theme before first paint; re-apply here so
// the class is correct even without that inline script, and follow OS
// changes while the choice is "system". New visitors default to light.
onMounted(() => {
  applyTheme(getThemeChoice());
  watchSystemTheme();
});

// Getters keep the tags reactive to `locale` changes; unhead v2+ requires
// these composables to run in setup (not inside a watcher callback).
useSeoMeta({
  title: () => t("title"),
  description: () => t("description"),
  ogDescription: () => t("description"),
  ogTitle: () => t("title"),
  ogImage: `${import.meta.env.VITE_BASE_URL}/og.png`,
  twitterCard: "summary_large_image",
});
</script>

<template>
  <div class="app-container h-full">
    <div class="ios-pwa-top-cap" aria-hidden="true" />
    <main class="app-content h-full">
      <ErrorBoundary>
        <router-view />
      </ErrorBoundary>
    </main>
    <ErrorBoundary>
      <SettingsPopup />
    </ErrorBoundary>

    <ErrorBoundary>
      <AboutPopup />
    </ErrorBoundary>

    <ErrorBoundary>
      <RecordPopup />
    </ErrorBoundary>

    <ErrorBoundary>
      <ResetPopup />
    </ErrorBoundary>

    <!-- Conditionally render the Create Challenge Popup -->
    <ErrorBoundary>
      <CreateChallengePopup
        v-if="store.createChallengePopupOpen"
        @close="store.toggleCreateChallengePopup"
      />
    </ErrorBoundary>

    <!-- Conditionally render the Leaderboard Popup -->
    <ErrorBoundary>
      <LeaderboardPopup
        v-if="store.leaderboardPopupOpen"
        @close="store.toggleLeaderboardPopup"
      />
    </ErrorBoundary>

    <PwaUpdateToast />
    <VisionLensFilter />
  </div>
</template>
