<template>
  <Modal size="medium" :is-open="store.settingsPopupOpen" @on-close="onClose">
    <div class="mb-4 text-center text-lg font-bold text-ink">
      {{ $t("settings.title") }}
    </div>

    <!-- Server Settings -->
    <div class="mb-4">
      <div class="mb-2 text-xl font-bold text-accent-ink">
        {{ $t("settings.serverSettings") }}
      </div>
      <hr class="mb-4 border-paper-edge" />

      <!-- Challenge Server URL -->
      <div class="mb-4">
        <BaseInput
          id="serverUrl"
          v-model="settings.serverUrl"
          :label="$t('settings.serverUrl')"
          :placeholder="defaultServerUrl"
          is3d
        />
        <!-- Status and reset share a row under the input. The reset label is
             long in every locale, so it must not overlay the URL field. -->
        <div class="mt-1.5 flex flex-wrap items-center justify-between gap-2">
          <span
            v-if="store.isServerAvailable"
            class="text-sm text-green-600 dark:text-green-400"
          >
            {{ $t("settings.serverStatus.available") }}
          </span>
          <span v-else class="text-sm text-red-600 dark:text-red-400">
            {{ $t("settings.serverStatus.unavailable") }}
          </span>
          <BaseButton
            v-if="settings.serverUrl !== defaultServerUrl"
            variant="paper"
            size="sm"
            @click="resetServerUrl"
          >
            <ph-arrow-counter-clockwise :size="16" aria-hidden="true" />
            {{ $t("settings.resetToDefault") }}
          </BaseButton>
        </div>
      </div>
    </div>

    <!-- UI Options -->
    <div class="mb-4">
      <div class="mb-2 text-xl font-bold text-accent-ink">
        {{ $t("settings.UIOptions") }}
      </div>
      <hr class="mb-4 border-paper-edge" />

      <!-- Dark Mode - NEW -->
      <div class="mb-4">
        <label class="mb-2 block font-bold text-ink">{{
          $t("settings.theme.title")
        }}</label>
        <div class="flex flex-wrap gap-2">
          <BaseButton
            v-for="theme in themeChoices"
            :key="theme"
            :variant="currentTheme === theme ? 'primary' : 'paper'"
            size="sm"
            is3d
            class="flex items-center gap-2"
            @click="setTheme(theme)"
          >
            <ph-device-mobile v-if="theme === 'system'" size="18" />
            <ph-moon v-else-if="theme === 'dark'" size="18" />
            <ph-sun v-else size="18" />
            {{ $t(`settings.theme.${theme}`) }}
          </BaseButton>
        </div>
      </div>

      <!-- Neutral Viewing Mat tone -->
      <div class="mb-4">
        <label class="mb-2 block font-bold text-ink">{{
          $t("studio.mat.setting")
        }}</label>
        <div class="flex flex-wrap gap-2">
          <BaseButton
            v-for="tone in matTones"
            :key="tone"
            :variant="store.matTone === tone ? 'primary' : 'paper'"
            size="sm"
            @click="store.updateMatTone(tone)"
          >
            <span
              class="inline-block size-4 rounded-sm border border-black/20"
              :class="tone === 'n5' ? 'bg-mat-n5' : 'bg-mat'"
              aria-hidden="true"
            />
            <template v-if="tone === 'n5'">{{ $t("studio.mat.n5") }}</template>
            <template v-else>
              <span class="dark:hidden">{{ $t("studio.mat.n8") }}</span>
              <span class="hidden dark:inline">{{ $t("studio.mat.n3") }}</span>
            </template>
          </BaseButton>
        </div>
      </div>

      <!-- Language -->
      <div class="mb-4">
        <label class="mb-2 block font-bold text-ink">{{
          $t("settings.language")
        }}</label>
        <div class="flex flex-wrap gap-2">
          <BaseButton
            v-for="lang in languages"
            :key="lang.code"
            :variant="settings.language === lang.code ? 'primary' : 'paper'"
            size="sm"
            is3d
            @click="handleChangeLanguage(lang.code)"
          >
            {{ lang.label }}
          </BaseButton>
        </div>
      </div>

      <!-- Confetti Effect -->
      <div class="mb-4">
        <label class="mb-2 block font-bold text-ink">{{
          $t("settings.confetti.label")
        }}</label>
        <div class="flex flex-wrap gap-2">
          <BaseButton
            v-for="value in [true, false]"
            :key="value.toString()"
            :variant="settings.enableConfetti === value ? 'primary' : 'paper'"
            size="sm"
            is3d
            @click="settings.enableConfetti = value"
          >
            {{
              value ? $t("settings.confetti.on") : $t("settings.confetti.off")
            }}
          </BaseButton>
        </div>
      </div>

      <!-- Sound effects (applies immediately, like the mat tone) -->
      <div class="mb-4">
        <label class="mb-2 block font-bold text-ink">{{
          $t("settings.sound.label")
        }}</label>
        <div class="flex flex-wrap gap-2">
          <BaseButton
            v-for="muted in [false, true]"
            :key="muted.toString()"
            :variant="store.soundMuted === muted ? 'primary' : 'paper'"
            size="sm"
            :aria-pressed="store.soundMuted === muted"
            @click="store.updateSoundMuted(muted)"
          >
            <ph-speaker-slash v-if="muted" :size="18" aria-hidden="true" />
            <ph-speaker-high v-else :size="18" aria-hidden="true" />
            {{ muted ? $t("settings.sound.off") : $t("settings.sound.on") }}
          </BaseButton>
        </div>
      </div>

      <!-- Vision simulation lens (applies immediately, like the mat tone) -->
      <div class="mb-4">
        <label class="mb-2 block font-bold text-ink">{{
          $t("settings.visionLens.label")
        }}</label>
        <div class="flex flex-wrap gap-2">
          <BaseButton
            v-for="lens in visionLenses"
            :key="lens"
            :variant="store.visionLens === lens ? 'primary' : 'paper'"
            size="sm"
            :aria-pressed="store.visionLens === lens"
            @click="store.updateVisionLens(lens)"
          >
            {{ $t(`settings.visionLens.options.${lens}`) }}
          </BaseButton>
        </div>
        <p class="mt-2 text-sm text-ink-muted">
          {{ $t("settings.visionLens.hint") }}
        </p>
      </div>

      <!-- Display Name -->
      <div class="mb-4">
        <BaseInput
          id="displayName"
          v-model="settings.displayName"
          :label="$t('settings.displayName')"
          :maxLength="50"
          is3d
        />
      </div>
    </div>

    <!-- Game Options - Only shown in game mode -->
    <div v-if="store.settingsMode === 'game'">
      <div class="mb-2 text-xl font-bold text-ink">
        {{ $t("settings.gameOptions") }}
      </div>
      <hr class="mb-4 border-paper-edge" />

      <!-- Precision - Only shown when NOT in contextual mode or image mode -->
      <div v-if="isBasicGameType" class="mb-4">
        <label class="mb-2 block font-bold text-ink">{{
          $t("settings.precision.label")
        }}</label>
        <div class="flex flex-wrap gap-2">
          <BaseButton
            v-for="value in [3, 5, 10, 20, 30]"
            :key="value"
            :variant="settings.precision === value ? 'primary' : 'paper'"
            size="sm"
            is3d
            @click="settings.precision = value"
          >
            {{ value }}
          </BaseButton>
        </div>
      </div>

      <!-- Color Mode - not for image mode or paint mixing (real paints) -->
      <div v-if="hasColorMode" class="mb-4">
        <label class="mb-2 block font-bold text-ink">{{
          $t("settings.colorMode.label")
        }}</label>
        <div class="flex flex-wrap gap-2">
          <BaseButton
            v-for="option in colorModeOptions"
            :key="option.value"
            :variant="settings.mode === option.value ? 'primary' : 'paper'"
            size="sm"
            is3d
            @click="settings.mode = option.value"
          >
            {{ $t(`settings.colorMode.options.${option.key}`) }}
          </BaseButton>
        </div>
        <p
          v-if="settings.mode === 'Protan' || settings.mode === 'Deutan'"
          class="mt-2 text-sm text-ink-muted"
        >
          {{ $t("settings.colorMode.redGreenSafeHint") }}
        </p>
      </div>

      <!-- Color Space - only the slider modes have one -->
      <div
        v-if="store.gameType === 'standard' || store.gameType === 'mixing'"
        class="mb-4"
      >
        <label class="mb-2 block font-bold text-ink">{{
          $t("settings.colorSpace.label") || "Color Space"
        }}</label>
        <div class="flex flex-wrap gap-2">
          <BaseButton
            v-for="value in ['hsv', 'rgb', 'oklab']"
            :key="value"
            :variant="settings.colorSpace === value ? 'primary' : 'paper'"
            size="sm"
            is3d
            @click="settings.colorSpace = value"
          >
            {{ value.toUpperCase() }}
          </BaseButton>
        </div>
      </div>

      <!-- Max Tries -->
      <div v-if="isBasicGameType" class="mb-4">
        <label class="mb-2 block font-bold text-ink">{{
          $t("settings.maxTries.label")
        }}</label>
        <div class="flex flex-wrap gap-2">
          <BaseButton
            v-for="value in [3, 5, 10]"
            :key="value"
            :variant="settings.maxTries === value ? 'primary' : 'paper'"
            size="sm"
            is3d
            @click="settings.maxTries = value"
          >
            {{ value }}
          </BaseButton>
        </div>
      </div>

      <!-- Realtime Preview -->
      <div v-if="isBasicGameType" class="mb-4">
        <label class="mb-2 block font-bold text-ink">{{
          $t("settings.realtimePreview.label")
        }}</label>
        <div class="flex flex-wrap gap-2">
          <BaseButton
            v-for="value in [true, false]"
            :key="value.toString()"
            :variant="settings.realtimePreview === value ? 'primary' : 'paper'"
            size="sm"
            is3d
            @click="settings.realtimePreview = value"
          >
            {{ value ? "On" : "Off" }}
          </BaseButton>
        </div>
      </div>

      <!-- Recall Timeout - Only shown when in recall mode -->
      <div v-if="store.gameType === 'recall'" class="mb-4">
        <label class="mb-2 block font-bold text-ink">{{
          $t("settings.recallTimeout.label")
        }}</label>
        <div class="flex flex-wrap gap-2">
          <BaseButton
            v-for="value in [3, 5, 10]"
            :key="value"
            :variant="settings.recallTimeout === value ? 'primary' : 'paper'"
            size="sm"
            is3d
            @click="settings.recallTimeout = value"
          >
            {{ value }}s
          </BaseButton>
        </div>
      </div>

      <div class="mb-2 rounded-lg px-4 py-2 text-sm">
        {{ $t("settings.notice") }}
      </div>
      <BaseButton variant="primary" fullWidth is3d @click="onApply">
        {{ $t("settings.cta") }}
      </BaseButton>
    </div>

    <div class="mb-4 mt-6">
      <div class="mb-2 text-xl font-bold text-accent-ink">
        {{ $t("settings.danger") }}
      </div>
      <hr class="mb-4 border-paper-edge" />

      <p class="mb-2 text-ink">
        {{ $t("settings.confirmReset") }}
      </p>

      <BaseButton
        variant="danger"
        fullWidth
        is3d
        @click="store.toggleResetPopup()"
      >
        {{ $t("settings.resetGameData") }}
      </BaseButton>
    </div>
  </Modal>
</template>

<script setup lang="ts">
import {
  PhArrowCounterClockwise,
  PhDeviceMobile,
  PhMoon,
  PhSpeakerHigh,
  PhSpeakerSlash,
  PhSun,
} from "@phosphor-icons/vue";
import { computed, reactive, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useGameStore } from "../stores/game";
import type { ColorMode, ColorSpace, MatTone, VisionLens } from "../types/game";
import {
  getThemeChoice,
  setThemeChoice,
  type ThemeChoice,
} from "../utils/theme";
import BaseButton from "./base/BaseButton.vue";
import BaseInput from "./base/BaseInput.vue";

const { locale, t: $t } = useI18n();
const store = useGameStore();
const defaultServerUrl =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8787"; // Use correct env var
const languages = [
  { code: "zh-TW", label: "繁體中文" },
  { code: "en", label: "English" },
  { code: "ja", label: "日本語" },
];

// Computed properties for game type conditions
const isBasicGameType = computed(
  () =>
    store.gameType !== "image" &&
    store.gameType !== "contextual" &&
    store.gameType !== "recall",
);

const hasColorMode = computed(
  () => store.gameType !== "image" && store.gameType !== "mixing",
);

// Stored values stay as-is ("B/W" was persisted long before i18n labels).
const colorModeOptions: { value: ColorMode; key: string }[] = [
  { value: "Color", key: "color" },
  { value: "B/W", key: "bw" },
  { value: "Protan", key: "protan" },
  { value: "Deutan", key: "deutan" },
];

// `mode` and `colorSpace` are widened to string because the template assigns
// them from inline literal lists (inferred as string[]); onApply narrows them.
const settings = reactive<{
  language: string;
  precision: number;
  mode: string;
  colorSpace: string;
  maxTries: number;
  realtimePreview: boolean;
  enableConfetti: boolean;
  recallTimeout: number;
  displayName: string;
  serverUrl: string;
}>({
  language: localStorage.getItem("lang") || navigator.language || "zh-TW",
  precision: store.precision,
  mode: store.mode,
  colorSpace: store.colorSpace,
  maxTries: store.maxLife,
  realtimePreview: store.realtimePreview,
  enableConfetti: store.preferences.enableConfetti ?? true,
  recallTimeout: store.recallTimeout,
  displayName: store.preferences.displayName || "Player",
  serverUrl: store.challengeServerUrl, // Add server URL
});

const resetServerUrl = () => {
  settings.serverUrl = defaultServerUrl;
};

// Theme handling (see utils/theme.ts). A saved choice is shown as-is; new
// visitors see the light default selected. Nothing is written until the
// user picks one.
const themeChoices: ThemeChoice[] = ["system", "dark", "light"];
const matTones: MatTone[] = ["n8", "n5"];
const visionLenses: VisionLens[] = ["none", "protan", "deutan"];
const currentTheme = ref<ThemeChoice>(getThemeChoice());

function setTheme(theme: ThemeChoice) {
  currentTheme.value = theme;
  setThemeChoice(theme);
}

const onClose = () => {
  // Save display name when closing, regardless of mode
  // Save server URL and display name when closing, regardless of mode
  store.updateChallengeServerUrl(settings.serverUrl); // Save server URL
  store.updateDisplayName(settings.displayName);
  store.toggleSettingsPopup();
};

// Fix: Watch the store property directly
watch(
  () => store.settingsPopupOpen,
  (isOpen) => {
    if (isOpen) {
      settings.precision = store.precision;
      settings.mode = store.mode;
      settings.colorSpace = store.colorSpace;
      settings.maxTries = store.maxLife;
      settings.realtimePreview = store.realtimePreview;
      settings.enableConfetti = store.preferences.enableConfetti ?? true;
      settings.recallTimeout = store.recallTimeout;
      settings.displayName = store.preferences.displayName || "Player"; // Sync display name
      settings.serverUrl = store.challengeServerUrl; // Sync server URL
    }
  },
);

const onApply = async () => {
  // Update server URL and check availability first
  await store.updateChallengeServerUrl(settings.serverUrl);

  // Update other settings
  store.updatePrecision(settings.precision);
  // Only values from the template's fixed option lists are ever assigned.
  store.updateMode(settings.mode as ColorMode);
  store.updateColorSpace(settings.colorSpace as ColorSpace);
  store.updateMaxLife(settings.maxTries);
  store.updateRealtimePreview(settings.realtimePreview);
  store.updateConfetti(settings.enableConfetti);
  store.updateRecallTimeout(settings.recallTimeout);
  store.updateDisplayName(settings.displayName);
  store.startOver();
  onClose();
};

const handleChangeLanguage = (lang: string) => {
  settings.language = lang;
  locale.value = lang;
  localStorage.setItem("lang", lang);

  // Also save confetti and display name setting when changing language
  store.updateConfetti(settings.enableConfetti);
  store.updateDisplayName(settings.displayName);
};
</script>
