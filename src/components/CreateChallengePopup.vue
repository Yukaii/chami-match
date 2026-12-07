<script setup lang="ts">
import { PhCheck } from "@phosphor-icons/vue";
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { useChallengeApi } from "../composables/useChallengeApi";
import { useDisplayNameInput } from "../composables/useDisplayNameInput";
import { useGameStore } from "../stores/game";
import type {
  CreateChallengePayload,
  CreateChallengeResponse,
} from "../types/challenge";
import Modal from "./Modal.vue";
import BaseButton from "./base/BaseButton.vue";
import BaseInput from "./base/BaseInput.vue";
import BaseSelect from "./base/BaseSelect.vue";

const { t: $t } = useI18n();
const store = useGameStore();
const { createChallenge, isLoading, error } = useChallengeApi();
const {
  name: playerName,
  isValid: hasPlayerName,
  commit: commitPlayerName,
} = useDisplayNameInput();
const emit = defineEmits<{
  close: [];
  challengeCreated: [];
}>();

type ExpiresIn = NonNullable<CreateChallengePayload["expiresIn"]>;

const challengeName = ref("");
const expiration = ref<ExpiresIn | null>("1h"); // Default expiration
const createdChallengeInfo = ref<CreateChallengeResponse | null>(null); // To store { id, accessCode, name, expiresAt }
const showCopiedMessage = ref(false);

// Vue's `<option :value>` type excludes null, but at runtime a null value is
// bound as-is and v-model yields it; `submitCreateChallenge` maps it to
// undefined. Typed as undefined only to satisfy the template check.
const expirationOptions: { value: ExpiresIn | undefined; label: string }[] = [
  { value: "1h", label: "1 Hour" },
  { value: "24h", label: "24 Hours" },
  { value: "3d", label: "3 Days" },
  { value: "7d", label: "7 Days" },
  { value: null as unknown as undefined, label: "Never" }, // Represent 'Never' as null or undefined
];

const resetForm = () => {
  challengeName.value = "";
  expiration.value = "1h";
  error.value = null;
  createdChallengeInfo.value = null;
};

const closePopup = () => {
  resetForm();
  emit("close");
};

const submitCreateChallenge = async () => {
  if (!challengeName.value) {
    error.value = $t("challenge.nameRequired");
    return;
  }
  if (!hasPlayerName.value) {
    error.value = $t("challenge.yourNameRequired");
    return;
  }

  const payload: CreateChallengePayload = {
    name: challengeName.value,
    expiresIn: expiration.value || undefined, // Send undefined if 'Never' selected
    gameMode: store.gameType, // Use the correct game type here
    settings: {
      precision: store.precision,
      maxLife: store.maxLife,
      gameType: store.gameType,
    },
    deviceId: store.deviceId,
    displayName: commitPlayerName(),
  };

  try {
    const result = await createChallenge(payload);
    createdChallengeInfo.value = result; // Store result to show sharing info

    // Also store the challenge context in Pinia for the creator
    store.currentChallengeId = result.id;
    store.currentParticipantId = result.participantId; // Get participant ID from response

    // Add the newly created challenge to the joined challenges list
    if (!store.joinedChallenges.some((c) => c.id === result.id)) {
      store.joinedChallenges.push({
        id: result.id,
        name: result.name,
        accessCode: result.accessCode,
        participantId: result.participantId,
        expiresAt: result.expiresAt, // Store the expiration time
        gameMode: store.gameType, // Use the game type selected for creation
      });
    }
  } catch (err) {
    // error should be set by the composable, but log just in case
    console.error("Failed to create challenge:", err, error.value);
    // Ensure error has a fallback if not set by composable
    if (!error.value) {
      error.value = $t("error.createFailed") || "Error creating challenge";
    }
  }
};

// Function to copy text to clipboard
const copyToClipboard = async () => {
  const url = getChallengeUrl();
  if (!url) return;
  try {
    await navigator.clipboard.writeText(url);
    showCopiedMessage.value = true;
    setTimeout(() => {
      showCopiedMessage.value = false;
    }, 2000);
  } catch (err) {
    console.error("Failed to copy text: ", err);
    showCopiedMessage.value = false;
  }
};

const getChallengeUrl = (): string => {
  if (!createdChallengeInfo.value?.accessCode) return "";
  // Construct the URL with the current origin and root path, adding the challenge code as a query parameter
  const baseUrl = `${window.location.origin}/`; // Use root path with template literal
  const url = new URL(baseUrl);
  url.searchParams.set("challengeCode", createdChallengeInfo.value.accessCode);
  return url.toString();
};
</script>

<template>
  <Modal :is-open="true" @on-close="closePopup">
    <template #header>
      <h3 class="text-lg font-medium leading-6 text-ink">
        {{
          createdChallengeInfo
            ? $t("challenge.createdTitle")
            : $t("challenge.createTitle")
        }}
      </h3>
    </template>

    <div class="mt-2">
      <template v-if="!createdChallengeInfo">
        <p class="text-sm text-gray-500 dark:text-gray-400 mb-4">
          {{ $t("challenge.setupInfo") }}
        </p>
        <form @submit.prevent="submitCreateChallenge">
          <div class="mb-4">
            <BaseInput
              id="challengeName"
              v-model="challengeName"
              :label="$t('challenge.name')"
              required
              is3d
            />
          </div>

          <div class="mb-4">
            <BaseInput
              id="challengePlayerName"
              v-model="playerName"
              :label="$t('challenge.yourName')"
              :helper="$t('challenge.yourNameHint')"
              :maxLength="50"
              is3d
            />
          </div>

          <div class="mb-4">
            <BaseSelect
              id="expiration"
              v-model="expiration"
              :label="$t('challenge.expiresIn')"
              is3d
            >
              <option
                v-for="option in expirationOptions"
                :key="option.value ?? 'null'"
                :value="option.value"
              >
                {{ option.label }}
              </option>
            </BaseSelect>
          </div>

          <p v-if="error" class="text-sm text-red-500 mb-3">{{ error }}</p>

          <div class="mt-4 flex justify-end space-x-2">
            <BaseButton type="button" variant="paper" @click="closePopup">{{
              $t("cancel")
            }}</BaseButton>
            <BaseButton type="submit" variant="primary" :disabled="isLoading">
              {{ isLoading ? $t("loading") : $t("create") }}
            </BaseButton>
          </div>
        </form>
      </template>
      <template v-else>
        <p class="text-sm text-gray-700 dark:text-gray-300 mb-2">
          {{ $t("challenge.shareCode") }}
        </p>
        <div
          class="p-3 bg-gray-100 dark:bg-gray-700 rounded font-mono text-center text-xl tracking-widest my-3"
        >
          {{ createdChallengeInfo.accessCode }}
        </div>
        <p
          v-if="createdChallengeInfo.expiresAt"
          class="text-xs text-gray-500 dark:text-gray-400 text-center mb-3"
        >
          {{
            $t("challenge.expiresOn", {
              date: new Date(createdChallengeInfo.expiresAt).toLocaleString(),
            })
          }}
        </p>
        <div class="flex justify-center space-x-2">
          <BaseButton
            variant="paper"
            @click="copyToClipboard()"
            class="relative"
          >
            {{ $t("challenge.copyLink") }}
            <!-- Changed text to Copy Link -->
            <span
              v-if="showCopiedMessage"
              class="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-green-500 text-white px-2 py-1 rounded text-sm flex items-center gap-1"
            >
              <PhCheck class="h-4 w-4" weight="bold" />
              {{ $t("challenge.copied") }}
            </span>
          </BaseButton>
          <BaseButton variant="primary" @click="closePopup">{{
            $t("challenge.done")
          }}</BaseButton>
        </div>
      </template>
    </div>
  </Modal>
</template>
