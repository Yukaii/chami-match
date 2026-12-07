<template>
  <Modal size="medium" :is-open="store.challengePopupOpen" @on-close="onClose">
    <div class="mb-4 text-center text-lg font-bold text-ink">
      {{ $t("challenge.title") }}
    </div>

    <!-- Challenge content will go here -->
    <div class="space-y-4">
      <!-- Join Challenge Section -->
      <div class="border-t pt-4 dark:border-gray-700">
        <h3
          class="text-lg font-semibold mb-2 text-center text-gray-700 dark:text-gray-300"
        >
          {{ $t("joinChallenge") }}
        </h3>
        <div class="mb-3">
          <BaseInput
            id="joinPlayerName"
            v-model="playerName"
            :label="$t('challenge.yourName')"
            :helper="$t('challenge.yourNameHint')"
            :maxLength="50"
            is3d
          />
        </div>
        <div class="flex gap-2">
          <div class="flex-1">
            <BaseInput
              v-model="accessCode"
              type="text"
              maxLength="6"
              :placeholder="$t('accessCode')"
              is3d
              className="flex-grow uppercase text-center tracking-widest font-mono"
              @blur="accessCode = accessCode.toUpperCase()"
            />
          </div>
          <BaseButton
            variant="primary"
            is3d
            :disabled="
              isApiLoading || accessCode.length !== 6 || !hasPlayerName
            "
            @click="handleJoinChallenge"
          >
            {{ isApiLoading ? $t("loading") : $t("join") }}
          </BaseButton>
        </div>
        <p v-if="apiError" class="text-red-500 text-sm mt-1 text-center">
          {{ apiError }}
        </p>
      </div>

      <!-- Joined Challenges List -->
      <div
        v-if="activeChallenges.length > 0"
        class="border-t pt-4 dark:border-gray-700"
      >
        <h3
          class="text-lg font-semibold mb-2 text-center text-gray-700 dark:text-gray-300"
        >
          {{ $t("joinedChallengesTitle") }}
        </h3>
        <ul class="space-y-2 max-h-40 overflow-y-auto">
          <li
            v-for="challenge in activeChallenges"
            :key="challenge.id"
            class="flex justify-between items-center p-2 bg-gray-100 dark:bg-gray-700 rounded"
          >
            <div class="flex-1 min-w-0 mr-2">
              <!-- Wrapper for text content -->
              <p class="truncate font-medium">
                {{ challenge.name }} ({{ challenge.accessCode }})
              </p>
              <p
                v-if="challenge.gameMode"
                class="text-xs text-gray-500 dark:text-gray-400 truncate"
              >
                {{
                  $t(`gameModes.${challenge.gameMode}.name`, challenge.gameMode)
                }}
                <!-- Display game mode -->
              </p>
            </div>
            <BaseButton
              variant="outline"
              size="xs"
              :disabled="isApiLoading || !hasPlayerName"
              @click="rejoinChallenge(challenge.id)"
              class="flex-shrink-0"
            >
              <!-- Prevent button shrinking -->
              {{ $t("play") }}
            </BaseButton>
          </li>
        </ul>
      </div>

      <!-- Expired/Unavailable Challenges List -->
      <div
        v-if="expiredChallenges.length > 0"
        class="border-t pt-4 dark:border-gray-700"
      >
        <h3
          class="text-lg font-semibold mb-2 text-center text-gray-500 dark:text-gray-400"
        >
          {{ $t("expiredChallengesTitle") }}
        </h3>
        <ul class="space-y-2 max-h-20 overflow-y-auto">
          <li
            v-for="challenge in expiredChallenges"
            :key="challenge.id"
            class="flex justify-between items-center p-2 bg-gray-200 dark:bg-gray-800 rounded opacity-60"
          >
            <span class="truncate mr-2 text-gray-500 dark:text-gray-400"
              >{{ challenge.name }} ({{ challenge.accessCode }})</span
            >
            <BaseButton
              variant="danger_outline"
              size="xs"
              @click="removeChallenge(challenge.id)"
            >
              {{ $t("remove") }}
            </BaseButton>
          </li>
        </ul>
      </div>

      <!-- Server Unavailable Message -->
      <div
        v-if="!store.isServerAvailable"
        class="border-t pt-4 dark:border-gray-700"
      >
        <div class="text-center text-red-500 dark:text-red-400">
          {{ $t("serverUnavailable") }}
        </div>
      </div>
    </div>

    <!-- Close button or other actions if needed -->
    <div class="mt-6 flex justify-end">
      <BaseButton variant="paper" @click="onClose">
        {{ $t("close") }}
      </BaseButton>
    </div>

    <!-- Confirmation Dialog Section -->
    <div
      v-if="challengeToRemoveId"
      class="mt-4 p-4 border border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20 rounded"
    >
      <p class="text-sm text-red-700 dark:text-red-300 mb-3">
        {{
          $t("confirmRemoveChallengeNotFoundMessage", {
            name: challengeToRemoveName,
          }) ||
          `You were not found in "${challengeToRemoveName}". Remove it from your list?`
        }}
      </p>
      <div class="flex justify-end gap-2">
        <BaseButton variant="danger" size="sm" @click="confirmRemoveChallenge">
          {{ $t("confirm") }}
        </BaseButton>
        <BaseButton variant="paper" size="sm" @click="cancelRemoveChallenge">
          {{ $t("cancel") }}
        </BaseButton>
      </div>
    </div>
  </Modal>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import { useChallengeApi } from "../composables/useChallengeApi";
import { useDisplayNameInput } from "../composables/useDisplayNameInput";
import { useGameStore } from "../stores/game";
import type {
  JoinChallengePayload,
  JoinChallengeResponse,
} from "../types/challenge";
import type { GameType, JoinedChallenge } from "../types/game";
import Modal from "./Modal.vue";
import BaseButton from "./base/BaseButton.vue";
import BaseInput from "./base/BaseInput.vue";

// Shape of errors this component probes in `rejoinChallenge`.
type MaybeHttpError = { response?: { status?: number }; message?: unknown };

const { t: $t } = useI18n();
const store = useGameStore();
const router = useRouter();
const route = useRoute();

// Expiry timestamps from the server are Unix milliseconds. Older stored
// entries may hold an ISO string. Returns null when unknown/unparseable.
function expiryMs(expiresAt: number | string | undefined): number | null {
  if (expiresAt === undefined) return null;
  const ms =
    typeof expiresAt === "string" ? Date.parse(expiresAt) : Number(expiresAt);
  return Number.isNaN(ms) ? null : ms;
}

const isExpired = (challenge: JoinedChallenge): boolean => {
  const ms = expiryMs(challenge.expiresAt);
  return ms !== null && ms <= Date.now();
};

const activeChallenges = computed(() =>
  store.joinedChallenges.filter((challenge) => !isExpired(challenge)),
);

const expiredChallenges = computed(() =>
  store.joinedChallenges.filter((challenge) => isExpired(challenge)),
);

const {
  joinChallenge,
  isLoading: isApiLoading,
  error: apiError,
} = useChallengeApi();

const accessCode = ref("");
const {
  name: playerName,
  isValid: hasPlayerName,
  reset: resetPlayerName,
  commit: commitPlayerName,
} = useDisplayNameInput();

// This popup stays mounted on the home page, so pick up a name changed in
// Settings since the last time it was open.
watch(
  () => store.challengePopupOpen,
  (open) => {
    if (open) resetPlayerName();
  },
);
const challengeToRemoveId = ref<string | null>(null); // State for confirmation

// Computed property to get the name of the challenge to remove
const challengeToRemoveName = computed(() => {
  if (!challengeToRemoveId.value) return "";
  const challenge = store.joinedChallenges.find(
    (c) => c.id === challengeToRemoveId.value,
  );
  return challenge ? challenge.name : "this challenge";
});

// Function to remove challenge from store
const removeChallenge = (challengeId: string) => {
  store.joinedChallenges = store.joinedChallenges.filter(
    (c) => c.id !== challengeId,
  );
};

// Function to handle confirmation of removal
const confirmRemoveChallenge = () => {
  if (challengeToRemoveId.value) {
    removeChallenge(challengeToRemoveId.value);
    apiError.value = null; // Clear error after removal
    challengeToRemoveId.value = null; // Reset confirmation state
  }
};

// Function to cancel removal
const cancelRemoveChallenge = () => {
  challengeToRemoveId.value = null; // Reset confirmation state
  apiError.value = null; // Also clear the error message on cancel
};

// --- Logic moved from WelcomeScreen ---

// Store the challenge context, start a fresh session and open the game.
// `challenge.participantId` is the only place the server exposes our id
// (the participants list is sanitized), and attempts can't be submitted
// without it.
function enterChallenge(challenge: JoinChallengeResponse) {
  const stored = store.joinedChallenges.find((c) => c.id === challenge.id);
  if (stored) {
    stored.participantId = challenge.participantId;
    stored.expiresAt = challenge.expiresAt;
    stored.gameMode ??= challenge.gameMode;
  } else {
    store.joinedChallenges.push({
      id: challenge.id,
      name: challenge.name,
      accessCode: challenge.accessCode,
      participantId: challenge.participantId,
      expiresAt: challenge.expiresAt,
      gameMode: challenge.gameMode,
    });
  }

  // The server stores whatever game type the creator's client sent.
  store.updateGameType(challenge.settings.gameType as GameType);
  const gameModeRoute =
    store.gameModes.find((mode) => mode.type === challenge.settings.gameType)
      ?.route || "/game";

  // startOver() clears the challenge context, so set it afterwards.
  store.startOver();
  store.currentChallengeId = challenge.id;
  store.currentParticipantId = challenge.participantId;

  onClose();
  router.push(gameModeRoute);
}

const handleJoinChallenge = async () => {
  apiError.value = null; // Clear previous errors
  if (!accessCode.value || accessCode.value.length !== 6) {
    apiError.value =
      $t("error.invalidAccessCode") ||
      "Please enter a valid 6-character access code.";
    return;
  }
  if (!hasPlayerName.value) {
    apiError.value = $t("challenge.yourNameRequired");
    return;
  }

  const payload: JoinChallengePayload = {
    accessCode: accessCode.value.toUpperCase(), // Ensure uppercase
    deviceId: store.deviceId,
    displayName: commitPlayerName(),
  };

  try {
    enterChallenge(await joinChallenge(payload));
  } catch (err) {
    console.error("Failed to join challenge:", err, apiError.value);
    if (!apiError.value) {
      apiError.value = $t("error.joinFailed") || "Error joining challenge";
    }
  }
};

// Rejoining goes through the join endpoint: it is idempotent per deviceId
// (returns our existing participant) and returns our participantId, which
// also repairs entries saved by older versions without one.
const rejoinChallenge = async (challengeId: string) => {
  apiError.value = null; // Clear previous errors
  const stored = store.joinedChallenges.find((c) => c.id === challengeId);
  if (!stored?.accessCode) {
    challengeToRemoveId.value = challengeId;
    return;
  }
  if (!hasPlayerName.value) {
    apiError.value = $t("challenge.yourNameRequired");
    return;
  }
  try {
    enterChallenge(
      await joinChallenge({
        accessCode: stored.accessCode,
        deviceId: store.deviceId,
        displayName: commitPlayerName(),
      }),
    );
  } catch (err) {
    // Log the raw error first
    // Log the raw error first
    console.error("Failed to rejoin challenge:", err); // Keep logging raw error

    const httpErr = (
      typeof err === "object" && err !== null ? err : undefined
    ) as MaybeHttpError | undefined;

    // Check specifically for 404 status or 'not found' message
    const isNotFoundError =
      httpErr?.response?.status === 404 ||
      (httpErr?.message &&
        typeof httpErr.message === "string" &&
        httpErr.message.toLowerCase().includes("not found"));

    if (isNotFoundError) {
      // Clear the general API error message
      apiError.value = null;
      // Set the ID to trigger the confirmation dialog
      challengeToRemoveId.value = challengeId;
    } else {
      // Handle other potential errors
      // Ensure confirmation state is reset
      challengeToRemoveId.value = null;
      // Set the general API error message
      apiError.value =
        (httpErr?.message as string | undefined) ||
        $t("error.rejoinFailed") ||
        "Error rejoining challenge";
      console.error("Rejoin API Error (Other):", apiError.value);
    }
  }
};

// --- End of moved logic ---

const onClose = () => {
  store.toggleChallengePopup(); // Use the new toggle function
};

// Invite links (`/?challengeCode=ABC123`, built by CreateChallengePopup)
// open this popup with the code filled in, so the invitee only has to pick
// a name and press Join. The param is then dropped from the URL so a reload
// doesn't reopen the popup.
onMounted(() => {
  const { challengeCode, ...rest } = route.query;
  if (typeof challengeCode !== "string") return;
  if (/^[a-z0-9]{6}$/i.test(challengeCode)) {
    accessCode.value = challengeCode.toUpperCase();
    store.challengePopupOpen = true;
  }
  void router.replace({ query: rest });
});
</script>
