<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useChallengeApi } from "../composables/useChallengeApi"; // Import the composable
import { useGameStore } from "../stores/game";
import type { ColorSpace } from "../types/game";
import GameNavBar from "../components/GameNavBar.vue";
import BaseButton from "../components/base/BaseButton.vue";
import BaseSlider from "../components/base/BaseSlider.vue";

const store = useGameStore();
const {
  createChallenge,
  isLoading: isApiLoading,
  error: apiError,
} = useChallengeApi(); // Use the composable
const mode = computed(() => store.mode);
const colorSpace = computed(() => store.colorSpace);
const realtimePreview = computed(() => store.realtimePreview);

// Make sure a standard round exists before the first render. On a cold load
// (refresh or a direct link to /game) initStore() is still awaiting the
// server health check and hasn't created a game mode yet, so ColorBlock would
// get an undefined color. Entering from the welcome screen or a challenge
// already did this, and is left untouched.
if (store.gameType !== "standard" || !store.currentGameMode) {
  store.updateGameType("standard");
  store.startOver();
}

onMounted(() => {
  // start a new round if current round is zero
  if (store.currentRound === 0) {
    store.startNewRound();
  }
});

// Slider values. BaseSlider emits the input's string value, so these hold a
// number initially and a numeric string after the first drag. parseInt
// coerces its argument to a string anyway; String() makes that explicit.
type SliderValue = number | string;

// HSV values
const userH = ref<SliderValue>(store.userColor?.h || 0);
const userS = ref<SliderValue>(store.userColor?.s || 0);
const userV = ref<SliderValue>(store.userColor?.v || 0);

// RGB values
const userR = ref<SliderValue>(store.userColor?.r || 0);
const userG = ref<SliderValue>(store.userColor?.g || 0);
const userB = ref<SliderValue>(store.userColor?.b || 0);

// OKLAB values
const userL = ref<SliderValue>(store.userColor?.L || 0);
const userA = ref<SliderValue>(store.userColor?.a || 0);
const userB_lab = ref<SliderValue>(store.userColor?.b || 0);

// Computed values for the current color space
const colorValues = computed((): [number, number, number] => {
  if (colorSpace.value === "rgb") {
    return [
      Number.parseInt(String(userR.value), 10),
      Number.parseInt(String(userG.value), 10),
      Number.parseInt(String(userB.value), 10),
    ];
  }

  if (colorSpace.value === "oklab") {
    return [
      Number.parseInt(String(userL.value), 10),
      Number.parseInt(String(userA.value), 10),
      Number.parseInt(String(userB_lab.value), 10),
    ];
  }

  // Default: HSV
  const hsv: [number, number, number] = [
    Number.parseInt(String(userH.value), 10),
    Number.parseInt(String(userS.value), 10),
    Number.parseInt(String(userV.value), 10),
  ];

  if (mode.value === "B/W") {
    hsv[0] = 0;
    hsv[1] = 0;
  }

  return hsv;
});

// Change the color space
// The template iterates a literal ['hsv', 'rgb', 'oklab'] array, which the
// template type checker widens to string[].
const changeColorSpace = (space: string) => {
  store.updateColorSpace(space as ColorSpace);
};

const submit = () => {
  store.updateUserColor(...colorValues.value);
  store.checkGuess();
};

watch([colorValues, realtimePreview], () => {
  if (realtimePreview.value) {
    store.updateUserColor(...colorValues.value);
  }
});

// Function to open the create challenge popup
const startChallenge = () => {
  console.log("Challenge Friends button clicked - opening popup");
  store.toggleCreateChallengePopup(); // Use the action from the store
};
</script>

<template>
  <div
    class="flex size-full flex-col justify-between p-2 pb-4 overflow-y-auto min-h-screen"
  >
    <div class="flex flex-col gap-3">
      <!-- Navigation bar separate from game toolbar -->
      <GameNavBar />

      <!-- Regular game toolbar with all stats -->
      <Toolbar />
      <HealthBar />
    </div>

    <div class="flex gap-2 my-2">
      <ColorBlock :color="store.randomColor!" />
      <ColorBlock :color="store.userColor!" />
    </div>

    <!-- Color Space Selector -->
    <div class="mb-2 mt-1">
      <div class="flex justify-center space-x-2">
        <BaseButton
          v-for="space in ['hsv', 'rgb', 'oklab']"
          :key="space"
          :variant="colorSpace === space ? 'primary' : 'secondary'"
          size="sm"
          is3d
          @click="changeColorSpace(space)"
        >
          {{ space.toUpperCase() }}
        </BaseButton>
      </div>
    </div>

    <!-- Sliders and Submit Button -->
    <div class="flex flex-col space-y-3 mt-auto">
      <!-- HSV Sliders -->
      <template v-if="colorSpace === 'hsv'">
        <BaseSlider
          v-model="userH"
          :min="0"
          :max="360"
          variant="hue"
          label="H"
        />
        <BaseSlider
          v-model="userS"
          :min="0"
          :max="100"
          variant="saturation"
          label="S"
        />
        <BaseSlider
          v-model="userV"
          :min="0"
          :max="100"
          variant="value"
          label="V"
        />
      </template>

      <!-- RGB Sliders -->
      <template v-else-if="colorSpace === 'rgb'">
        <BaseSlider
          v-model="userR"
          :min="0"
          :max="255"
          variant="red"
          label="R"
        />
        <BaseSlider
          v-model="userG"
          :min="0"
          :max="255"
          variant="green"
          label="G"
        />
        <BaseSlider
          v-model="userB"
          :min="0"
          :max="255"
          variant="blue"
          label="B"
        />
      </template>

      <!-- OKLAB Sliders -->
      <template v-else>
        <BaseSlider
          v-model="userL"
          :min="0"
          :max="100"
          variant="lightness"
          label="L"
        />
        <BaseSlider
          v-model="userA"
          :min="-100"
          :max="100"
          variant="a-axis"
          label="a"
        />
        <BaseSlider
          v-model="userB_lab"
          :min="-100"
          :max="100"
          variant="b-axis"
          label="b"
        />
      </template>

      <!-- Submit Button - Ensure it's always visible -->
      <div class="sticky bottom-0 pt-2 pb-1 bg-opacity-90 z-10">
        <BaseButton
          variant="primary"
          is3d
          full-width
          @click="submit"
          class="py-2"
        >
          {{ $t("submit") }}
        </BaseButton>
      </div>
    </div>
  </div>
</template>
