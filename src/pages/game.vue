<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useChallengeApi } from "../composables/useChallengeApi"; // Import the composable
import { useStudioAudio } from "../composables/useStudioAudio";
import { useGameStore } from "../stores/game";
import type { ColorSpace } from "../types/game";
import { hsvToRgb } from "../utils";
import { oklabToRgb } from "../utils/colorSpaceUtils";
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

const hasModalOpen = computed(
  () =>
    store.settingsPopupOpen ||
    store.recordPopupOpen ||
    store.aboutPopupOpen ||
    store.resetPopupOpen ||
    store.createChallengePopupOpen ||
    store.challengePopupOpen ||
    store.leaderboardPopupOpen ||
    Boolean(document.querySelector('[role="dialog"]')),
);

function onKeydown(event: KeyboardEvent) {
  if (event.key !== "Enter" || event.repeat || hasModalOpen.value) return;
  const target = event.target;
  if (
    target instanceof HTMLElement &&
    target.closest("button, a, select, textarea, input:not([type='range'])")
  ) {
    return;
  }
  event.preventDefault();
  submit();
}

onMounted(() => {
  // start a new round if current round is zero
  if (store.currentRound === 0) {
    store.startNewRound();
  }
  window.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeydown);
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
const colorSpaces: ColorSpace[] = ["hsv", "rgb", "oklab"];
const { play } = useStudioAudio();
const changeColorSpace = (space: ColorSpace) => {
  if (space === colorSpace.value) return;
  play("ceramic"); // ceramic clink, like setting down a palette dish
  store.updateColorSpace(space);
};

// Aya squints ("thinking") while a slider is being dragged.
const dragging = ref(false);
function onSliderActive(active: boolean) {
  dragging.value = active;
}

// Live track gradients: each channel's track shows what the mixed color
// would become across that channel, given the other two (display only).
type RGB = { r: number; g: number; b: number };
const css = ({ r, g, b }: RGB) => `rgb(${r}, ${g}, ${b})`;
const gradient = (stops: RGB[]) =>
  `linear-gradient(to right, ${stops.map(css).join(", ")})`;
const steps = (from: number, to: number, n = 6) =>
  Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));

// Live tracks reveal the mixed color (e.g. the V track ends at the current
// hue + saturation), so they're only allowed when "Realtime preview" is on
// and the guess swatch shows the mix anyway. Otherwise BaseSlider falls back
// to its static per-channel gradients.
type Tracks = Partial<
  Record<"s" | "v" | "r" | "g" | "b" | "L" | "a" | "bLab", string>
>;
const tracks = computed((): Tracks => {
  if (!realtimePreview.value) return {};
  const [c1, c2, c3] = colorValues.value.map((n) =>
    Number.isFinite(n) ? n : 0,
  );
  if (colorSpace.value === "rgb") {
    return {
      r: gradient([
        { r: 0, g: c2, b: c3 },
        { r: 255, g: c2, b: c3 },
      ]),
      g: gradient([
        { r: c1, g: 0, b: c3 },
        { r: c1, g: 255, b: c3 },
      ]),
      b: gradient([
        { r: c1, g: c2, b: 0 },
        { r: c1, g: c2, b: 255 },
      ]),
    };
  }
  if (colorSpace.value === "oklab") {
    // Same OKLAB->RGB mapping ColorBlock uses to paint the swatch.
    return {
      L: gradient(steps(0, 100).map((L) => oklabToRgb(L, c2, c3))),
      a: gradient(steps(-100, 100).map((a) => oklabToRgb(c1, a, c3))),
      bLab: gradient(steps(-100, 100).map((b) => oklabToRgb(c1, c2, b))),
    };
  }
  // HSV (colorValues already forces h = s = 0 in B/W mode)
  return {
    s: gradient([hsvToRgb(c1, 0, c3), hsvToRgb(c1, 100, c3)]),
    v: gradient([{ r: 0, g: 0, b: 0 }, hsvToRgb(c1, c2, 100)]),
  };
});

// Track whether the player has submitted at least once this round, so in
// non-realtime ("blind mix") mode the guess chip doesn't look like a stuck
// black box before the first try.
const hasSubmittedThisRound = ref(false);
watch(
  () => store.currentRound,
  () => {
    hasSubmittedThisRound.value = false;
  },
);
const guessRevealed = computed(
  () => realtimePreview.value || hasSubmittedThisRound.value,
);

const submit = () => {
  hasSubmittedThisRound.value = true;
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
  <StudioWorkbench :aya-expression="dragging ? 'thinking' : 'neutral'">
    <!-- Swatches on the 0%-chroma mat -->
    <NeutralViewingMat fill>
      <div class="swatch-pair">
        <figure class="swatch-fig">
          <ColorBlock
            :key="store.currentRound"
            class="swatch swatch-enter"
            :color="store.randomColor!"
          />
          <figcaption class="mat-pill">{{ $t("actualColor") }}</figcaption>
        </figure>
        <figure class="swatch-fig">
          <ColorBlock
            v-if="guessRevealed"
            class="swatch"
            :color="store.userColor!"
          />
          <div
            v-else
            class="swatch flex flex-col items-center justify-center gap-1 rounded-[10px] border border-dashed border-mat-ink/35 bg-mat-pill/65 px-2 text-center text-mat-ink-muted"
            aria-hidden="true"
          >
            <span class="font-mono text-2xl font-bold leading-none">?</span>
            <span class="text-[11px] font-semibold leading-tight">{{
              $t("studio.blindMixHint")
            }}</span>
          </div>
          <figcaption class="mat-pill">{{ $t("guessedColor") }}</figcaption>
        </figure>
      </div>
    </NeutralViewingMat>

    <!-- Mixing tray: sliders, then color space + submit on one row -->
    <div
      class="paper-card flex shrink-0 flex-col gap-3 px-3 pt-3 pb-3 max-lg:short:gap-2 max-lg:short:pt-2 lg:px-5 lg:py-4 lg:short:py-3"
    >
      <div class="flex flex-col gap-1 lg:short:gap-0">
        <!-- HSV Sliders -->
        <template v-if="colorSpace === 'hsv'">
          <BaseSlider
            v-model="userH"
            :min="0"
            :max="360"
            variant="hue"
            label="H"
            @active="onSliderActive"
          />
          <BaseSlider
            v-model="userS"
            :min="0"
            :max="100"
            variant="saturation"
            :track-gradient="tracks.s"
            label="S"
            @active="onSliderActive"
          />
          <BaseSlider
            v-model="userV"
            :min="0"
            :max="100"
            variant="value"
            :track-gradient="tracks.v"
            label="V"
            @active="onSliderActive"
          />
        </template>

        <!-- RGB Sliders -->
        <template v-else-if="colorSpace === 'rgb'">
          <BaseSlider
            v-model="userR"
            :min="0"
            :max="255"
            variant="red"
            :track-gradient="tracks.r"
            label="R"
            @active="onSliderActive"
          />
          <BaseSlider
            v-model="userG"
            :min="0"
            :max="255"
            variant="green"
            :track-gradient="tracks.g"
            label="G"
            @active="onSliderActive"
          />
          <BaseSlider
            v-model="userB"
            :min="0"
            :max="255"
            variant="blue"
            :track-gradient="tracks.b"
            label="B"
            @active="onSliderActive"
          />
        </template>

        <!-- OKLAB Sliders -->
        <template v-else>
          <BaseSlider
            v-model="userL"
            :min="0"
            :max="100"
            variant="lightness"
            :track-gradient="tracks.L"
            label="L"
            @active="onSliderActive"
          />
          <BaseSlider
            v-model="userA"
            :min="-100"
            :max="100"
            variant="a-axis"
            :track-gradient="tracks.a"
            label="a"
            @active="onSliderActive"
          />
          <BaseSlider
            v-model="userB_lab"
            :min="-100"
            :max="100"
            variant="b-axis"
            :track-gradient="tracks.bLab"
            label="b"
            @active="onSliderActive"
          />
        </template>
      </div>

      <!-- Sticky so Submit stays reachable if a tiny screen still scrolls.
           (The precision target is already shown above the mat.) -->
      <div
        class="sticky bottom-0 z-10 -mx-3 flex items-center gap-2 bg-paper px-3 pt-1 pb-0.5 lg:static lg:mx-0 lg:justify-between lg:gap-4 lg:bg-transparent lg:px-0"
      >
        <div
          class="inline-flex shrink-0 gap-1 rounded-xl border border-[#d5cab9] bg-[#e3dcd0] p-1 dark:border-[#4a423c] dark:bg-[#24201d]"
          role="group"
          :aria-label="$t('settings.colorSpace.label')"
        >
          <button
            v-for="space in colorSpaces"
            :key="space"
            type="button"
            class="min-h-11 rounded-[9px] px-3 font-mono text-xs font-semibold transition-colors sm:px-4 lg:min-h-9"
            :class="
              colorSpace === space
                ? 'bg-ink text-paper shadow-[0_2px_5px_rgb(44_38_35/0.2)]'
                : 'text-ink-soft hover:text-ink'
            "
            :aria-pressed="colorSpace === space"
            @click="changeColorSpace(space)"
          >
            {{ space.toUpperCase() }}
          </button>
        </div>
        <BaseButton
          variant="primary"
          size="lg"
          full-width
          class-name="min-w-0 flex-1 lg:w-auto lg:max-w-80 lg:min-w-60"
          @click="submit"
        >
          {{ $t("submit") }}
        </BaseButton>
      </div>
    </div>
  </StudioWorkbench>
</template>

<style scoped>
/* Two swatches, as large as the mat stage allows in both directions. The
   width is at most half the stage (minus the gap); the height is at most
   the stage minus the caption. Tall stages get squares; short ones go
   wider, up to 1.4:1, before the width shrinks too. */
.swatch-pair {
  --gap: 18px;
  --caption: 34px;
  display: flex;
  height: 100%;
  align-items: center;
  justify-content: center;
  gap: var(--gap);
}

.swatch-fig {
  --w: min((100cqw - var(--gap)) / 2, (100cqh - var(--caption)) * 1.4, 420px);
  display: flex;
  width: var(--w);
  flex-direction: column;
  gap: 8px;
}

.swatch-fig > .swatch {
  height: min(var(--w), 100cqh - var(--caption));
}

@media (min-width: 64rem) {
  .swatch-pair {
    --gap: 28px;
  }
}
</style>
