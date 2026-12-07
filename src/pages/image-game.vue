<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import { useStudioAudio } from "../composables/useStudioAudio";
import { useGameStore } from "../stores/game";
import { ImageMode, type ImageSource } from "../stores/modes/ImageMode";
import type { AnyColor } from "../types/game";
import { asHSV } from "../utils/colorTypes";

const store = useGameStore();
const { play } = useStudioAudio();

// Track image loading and processing
const imageLoaded = ref(false);
const imageProcessing = ref(false);
const imageElement = ref<HTMLImageElement | null>(null);

// Track selected color index and tried wrong chips in the current round
const selectedColorIndex = ref(-1);
const wrongIndices = ref<number[]>([]);
const imageSource = ref<ImageSource>("studio");
const imageSources: ImageSource[] = ["studio", "photos"];

// Target circle properties (renamed from magnifier)
const targetCircleSize = ref(15);
// Remove targetCircleZoom

// Direct reference to ColorMode implementation
const colorMode = ref<ImageMode | null>(null);

// Track if the image URL is ready
const imageReady = ref(false);

// Track actual image display dimensions
const displayedImageWidth = ref(0);
const displayedImageHeight = ref(0);
const imageContainerRef = ref<HTMLElement | null>(null);
const imageWrapperRef = ref<HTMLElement | null>(null); // Add ref for image wrapper

// Calculate scale factors for the image
const imageScaleFactor = computed(() => {
  if (
    !imageElement.value ||
    !displayedImageWidth.value ||
    !imageElement.value.naturalWidth
  ) {
    return { x: 1, y: 1 };
  }

  return {
    x: displayedImageWidth.value / imageElement.value.naturalWidth,
    y: displayedImageHeight.value / imageElement.value.naturalHeight,
  };
});

// Check if target color is light to determine border color
const isTargetColorLight = computed(() => {
  if (!colorMode.value?.state?.randomColor) return false;

  // Get brightness value (v in HSV)
  // Image mode colors are HSV.
  const brightness = asHSV(colorMode.value.state.randomColor).v;

  // Consider colors with value > 70 as light
  return brightness > 70;
});

// Get target region with defensive checks
const getTargetRegion = computed(() => {
  if (!store.currentModeState?.targetRegion) {
    return { x: 0, y: 0, radius: 20, ready: false };
  }

  const region = store.currentModeState.targetRegion;
  const ready = store.currentModeState.targetRegionReady;

  return {
    x: Number(region.x) || 0,
    y: Number(region.y) || 0,
    radius: Number(region.radius) || 20,
    ready: Boolean(ready),
  };
});

// Check if color options are available
const hasColorOptions = computed(() => {
  const options =
    colorMode.value?.state?.colorOptions ||
    store.currentModeState?.colorOptions;
  return Array.isArray(options) && options.length > 0;
});

// Get current color options from either source
const currentColorOptions = computed(() => {
  return (
    colorMode.value?.state?.colorOptions ||
    store.currentModeState?.colorOptions ||
    []
  );
});

// Calculate adjusted position for target circle and magnifier
function getAdjustedPosition(x: number, y: number) {
  if (
    !imageElement.value ||
    !imageWrapperRef.value ||
    typeof x !== "number" ||
    typeof y !== "number"
  ) {
    return { x: 0, y: 0 };
  }

  try {
    // Get the actual dimensions of the image as displayed
    const imageRect = imageElement.value.getBoundingClientRect();

    // Calculate scaling of the image based on natural vs displayed size
    const scaleX = imageRect.width / imageElement.value.naturalWidth;
    const scaleY = imageRect.height / imageElement.value.naturalHeight;

    // Calculate the position within the image itself
    const scaledX = x * scaleX;
    const scaledY = y * scaleY;

    return {
      x: scaledX,
      y: scaledY,
    };
  } catch (error) {
    console.error("Error calculating position:", error);
    return { x: 0, y: 0 };
  }
}

// Add debounce function
function debounce<A extends unknown[]>(
  fn: (...args: A) => void,
  delay: number,
) {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  return function (this: unknown, ...args: A) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn.apply(this, args), delay);
  };
}

// Debounced version of updateImageDimensions
const debouncedUpdateDimensions = debounce(() => {
  updateImageDimensions();
}, 100);

// Update the image dimensions
function updateImageDimensions() {
  if (imageElement.value) {
    const imageRect = imageElement.value.getBoundingClientRect();
    displayedImageWidth.value = imageRect.width;
    displayedImageHeight.value = imageRect.height;
    // Force position update when dimensions change
    positionUpdateTrigger.value++;
  }
}

// Initialize the ColorMode
async function initializeImageMode() {
  console.log("Initializing image mode, current state:", {
    gameType: store.gameType,
    hasGameMode: !!store.currentGameMode,
  });

  // Force the game type to color
  store.updateGameType("image");

  // Create a fresh start
  await new Promise((resolve) => setTimeout(resolve, 50));
  store.startOver();
  await new Promise((resolve) => setTimeout(resolve, 100));

  // Create new ColorMode instance if needed
  if (!store.currentGameMode || store.currentGameMode.type !== "image") {
    console.log("Creating ImageMode instance");
    colorMode.value = new ImageMode({
      colorMode: store.mode,
      precision: store.precision,
      realtimePreview: store.realtimePreview,
    });

    // Initialize its state
    const initState = colorMode.value.initState();
    colorMode.value.state = initState;

    // Fetch a new image right away
    await colorMode.value.fetchRandomImage();
    console.log("Created ColorMode:", colorMode.value);
  } else {
    // Use the existing one. Only ImageMode sets type "image".
    colorMode.value = store.currentGameMode as ImageMode;
    console.log("Using existing ColorMode:", colorMode.value);
  }

  // Set image ready flag once we have an image URL
  if (colorMode.value?.state?.imageUrl) {
    imageReady.value = true;
  }
}

function setSource(source: ImageSource) {
  if (imageSource.value === source) return;
  play("ceramic");
  imageSource.value = source;
  if (colorMode.value) {
    colorMode.value.setImageSource(source);
    resetSelection();
  }
}

function onKeydown(event: KeyboardEvent) {
  if (
    event.repeat ||
    !hasColorOptions.value ||
    document.querySelector('[role="dialog"]') ||
    (event.target instanceof HTMLElement &&
      event.target.closest("input, textarea, select"))
  ) {
    return;
  }
  const idx = Number.parseInt(event.key, 10) - 1;
  const options = currentColorOptions.value;
  if (idx >= 0 && idx < options.length && !wrongIndices.value.includes(idx)) {
    selectColor(options[idx], idx);
  }
}

// Initialize when component mounts
onMounted(async () => {
  console.log("ImageGameScreen mounted, initializing");
  await initializeImageMode();
  if (colorMode.value) {
    imageSource.value = colorMode.value.source;
  }

  // Add resize listener with the debounced function
  window.addEventListener("resize", debouncedUpdateDimensions);
  window.addEventListener("keydown", onKeydown);

  // Initial dimension update
  nextTick(() => {
    updateImageDimensions();
  });

  // Setup ResizeObserver for more reliable size change detection
  if (window.ResizeObserver) {
    resizeObserver = new ResizeObserver(debouncedUpdateDimensions);

    // Observe both the wrapper and the image
    if (imageWrapperRef.value) {
      resizeObserver.observe(imageWrapperRef.value);
    }
    if (imageElement.value) {
      resizeObserver.observe(imageElement.value);
    }
  }
});

// Clean up event listeners and observers
onBeforeUnmount(() => {
  window.removeEventListener("resize", debouncedUpdateDimensions);
  window.removeEventListener("keydown", onKeydown);
  if (resizeObserver) {
    resizeObserver.disconnect();
  }
});

// Handle image load
async function handleImageLoad() {
  if (!imageElement.value || imageProcessing.value) return;

  console.log("Image loaded, processing...");
  imageProcessing.value = true;

  try {
    // Ensure colorMode is initialized
    if (!colorMode.value?.state) {
      console.log("Reinitializing color mode state");
      await initializeImageMode();
    }

    // initializeImageMode() always assigns colorMode.
    const extractedColor = await colorMode.value!.selectRandomColorFromImage(
      imageElement.value,
    );
    console.log("Extracted color:", extractedColor);

    imageLoaded.value = true;
    await nextTick();
    updateImageDimensions();

    // Update color mode with extracted color
    colorMode.value!.setTargetColorAndGenerateOptions(extractedColor);

    // Set the current game mode
    store.currentGameMode = colorMode.value;

    // Update the game mode state
    if (colorMode.value?.state) {
      const newState = {
        targetRegion: colorMode.value.state.targetRegion,
        targetRegionReady: true,
        colorOptions: [...(colorMode.value.state.colorOptions || [])],
        imageUrl: colorMode.value.state.imageUrl,
        randomColor: { ...colorMode.value.state.randomColor },
      };

      // Ensure atomic state update
      Object.assign(colorMode.value.state, newState);
      // currentGameMode was just set to colorMode, so its state is non-null.
      Object.assign(store.currentModeState!, newState);
    }
  } catch (error) {
    console.error("Error processing image:", error);
    imageLoaded.value = false;
  } finally {
    imageProcessing.value = false;
    // Ensure dimensions are updated after processing completes
    nextTick(() => updateImageDimensions());
  }
}

// Handle color selection
function selectColor(color: AnyColor | undefined, index: number) {
  if (!color || wrongIndices.value.includes(index)) return;

  const roundBefore = store.currentRound;
  selectedColorIndex.value = index;
  // Image mode options are HSV.
  const hsv = asHSV(color);
  if (colorMode.value) {
    // state is set by initializeImageMode() before options are shown.
    colorMode.value.state!.userColor.h = hsv.h;
    colorMode.value.state!.userColor.s = hsv.s;
    colorMode.value.state!.userColor.v = hsv.v;
  }
  store.updateUserColor(hsv.h, hsv.s, hsv.v);
  store.checkGuess();
  if (
    store.currentRound === roundBefore &&
    !wrongIndices.value.includes(index)
  ) {
    wrongIndices.value = [...wrongIndices.value, index];
  } else if (store.currentRound !== roundBefore) {
    selectedColorIndex.value = -1;
    wrongIndices.value = [];
  }
}

// Reset selection and start a new round
function resetSelection() {
  selectedColorIndex.value = -1; // Reset selected index
  wrongIndices.value = [];
  if (colorMode.value && typeof colorMode.value.startRound === "function") {
    imageLoaded.value = false;
    imageProcessing.value = false;
    colorMode.value.startRound().then(() => {
      if (colorMode.value?.state) {
        const newState = {
          targetRegion: colorMode.value.state.targetRegion,
          targetRegionReady: true,
          colorOptions: [...(colorMode.value.state.colorOptions || [])],
          imageUrl: colorMode.value.state.imageUrl,
        };
        Object.assign(colorMode.value.state, newState);
        // Asserted as the untyped code assumed; Object.assign throws on null.
        Object.assign(store.currentModeState!, newState);
      }
    });
  }
}

// Development mode flag
// const isDevMode = ref(import.meta.env.DEV);
const isDevMode = ref(false);

// Fixed size for inner color dot (in pixels)
const innerColorDotSize = 10;

// Add a watcher to update dimensions when key properties change
watch(
  [
    () => imageElement.value?.naturalWidth,
    () => imageElement.value?.naturalHeight,
    () => imageWrapperRef.value?.clientWidth,
    () => imageWrapperRef.value?.clientHeight,
    imageLoaded,
  ],
  () => {
    if (imageLoaded.value && !imageProcessing.value) {
      nextTick(() => {
        updateImageDimensions();
        // Force position update
        positionUpdateTrigger.value++;
      });
    }
  },
);

// Add a reactive counter to force position updates
const positionUpdateTrigger = ref(0);

// Create a reactive computed property for the adjusted position
const adjustedTargetPosition = computed(() => {
  // Including positionUpdateTrigger in the computation makes this reactive
  void positionUpdateTrigger.value;
  if (!getTargetRegion.value || getTargetRegion.value.x === undefined) {
    return { x: 0, y: 0 };
  }
  return getAdjustedPosition(getTargetRegion.value.x, getTargetRegion.value.y);
});

// Track resize observer
let resizeObserver: ResizeObserver | null = null;

// Update observer targets when refs change
watch([imageWrapperRef, imageElement], ([newWrapper, newImage]) => {
  if (resizeObserver) {
    resizeObserver.disconnect();

    if (newWrapper) {
      resizeObserver.observe(newWrapper);
    }
    if (newImage) {
      resizeObserver.observe(newImage);
    }
  }
});
</script>

<template>
  <StudioWorkbench @start-over="resetSelection">
    <p class="text-center text-sm text-ink-soft">
      {{ $t("gameModes.color.instructions") }}
    </p>

    <!-- The photo is matted on the neutral board like a gallery print,
         with the option chips along the mat's bottom edge. -->
    <NeutralViewingMat fill class="[--stage-min:270px]">
      <template #header-extra>
        <div
          class="source-toggle inline-flex gap-0.5 rounded-[9px] p-0.5"
          role="group"
          :aria-label="$t('studio.imageSource.label')"
        >
          <button
            v-for="src in imageSources"
            :key="src"
            type="button"
            class="source-chip min-h-11 rounded-[7px] px-2 font-mono text-[11px] font-semibold max-lg:short:min-h-9 lg:min-h-8"
            :class="{ 'is-active': imageSource === src }"
            :aria-pressed="imageSource === src"
            :data-testid="`image-source-${src}`"
            @click="setSource(src)"
          >
            {{ $t(`studio.imageSource.${src}`) }}
          </button>
        </div>
      </template>
      <div class="flex h-full flex-col">
        <div ref="imageContainerRef" class="image-container relative">
          <!-- Loading spinner -->
          <div
            v-if="!imageLoaded || imageProcessing"
            class="absolute inset-0 flex items-center justify-center"
            :style="{ backgroundColor: 'var(--mat-bg)' }"
          >
            <div
              class="h-12 w-12 animate-spin rounded-full border-t-2 border-b-2 border-mat-ink"
            ></div>
          </div>

          <!-- Image with target circle -->
          <div class="relative flex h-full w-full items-center justify-center">
            <div class="image-target-wrapper relative" ref="imageWrapperRef">
              <img
                v-if="store.currentModeState?.imageUrl"
                :key="store.currentModeState.imageUrl"
                ref="imageElement"
                :src="store.currentModeState.imageUrl"
                :alt="$t('gameModes.color.imageAlt')"
                class="game-image object-contain"
                crossorigin="anonymous"
                @load="handleImageLoad"
                @error="
                  console.error(
                    'Image failed to load:',
                    store.currentModeState.imageUrl,
                  )
                "
              />

              <!-- Target circle overlay -->
              <div
                v-if="
                  imageLoaded &&
                  !imageProcessing &&
                  getTargetRegion?.x !== undefined
                "
                class="pointer-events-none absolute overflow-hidden rounded-full shadow-lg"
                :class="{
                  'border-2 border-black': isTargetColorLight,
                  'border-2 border-white': !isTargetColorLight,
                }"
                :style="{
                  width: `${targetCircleSize}px`,
                  height: `${targetCircleSize}px`,
                  top: `${adjustedTargetPosition.y - targetCircleSize / 2}px`,
                  left: `${adjustedTargetPosition.x - targetCircleSize / 2}px`,
                  zIndex: 10,
                }"
              ></div>
            </div>
          </div>

          <!-- Debug overlay for development -->
          <div
            v-if="
              isDevMode && imageLoaded && !imageProcessing && getTargetRegion
            "
            class="absolute top-0 left-0 bg-black/50 p-2 text-xs text-white"
          >
            <div>Target: {{ getTargetRegion.x }}, {{ getTargetRegion.y }}</div>
            <div>
              Adjusted:
              {{ getAdjustedPosition(getTargetRegion.x, getTargetRegion.y).x }},
              {{ getAdjustedPosition(getTargetRegion.x, getTargetRegion.y).y }}
            </div>
            <div>Scale: {{ imageScaleFactor.x }}, {{ imageScaleFactor.y }}</div>
            <div>
              Image: {{ displayedImageWidth }}x{{ displayedImageHeight }}
            </div>
          </div>
        </div>

        <!-- Color selection options along the bottom edge -->
        <div class="mt-4 flex w-full shrink-0 flex-col short:mt-3">
          <h2 class="mb-2.5 flex justify-center short:mb-2">
            <span class="mat-pill">{{
              $t("gameModes.color.selectPrompt")
            }}</span>
          </h2>

          <div class="color-grid w-full">
            <template v-if="hasColorOptions">
              <button
                v-for="(color, index) in currentColorOptions"
                :key="index"
                type="button"
                class="mat-option color-button min-h-11 rounded-[10px] border border-black/12"
                :class="{
                  'is-selected': selectedColorIndex === index,
                  'is-wrong': wrongIndices.includes(index),
                }"
                :disabled="wrongIndices.includes(index)"
                :style="`background-color: hsl(${color?.h || 0}, ${color?.s || 0}%, ${color?.v || 0}%);`"
                :aria-label="$t('colorOption', { n: index + 1 })"
                :aria-pressed="selectedColorIndex === index"
                @click="selectColor(color, index)"
              />
            </template>
            <template v-else>
              <div
                v-for="index in 6"
                :key="index"
                class="min-h-11 rounded-[10px] bg-mat-pill"
              />
            </template>
          </div>
        </div>
      </div>
    </NeutralViewingMat>
  </StudioWorkbench>
</template>

<style scoped>
.color-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(2, 1fr);
  gap: 0.75rem;
  min-height: 8rem;
}

/* Desktop: one row of chips along the mat's bottom edge. */
@media (min-width: 64rem) {
  .color-grid {
    grid-template-columns: repeat(6, 1fr);
    grid-template-rows: 1fr;
    min-height: 4.5rem;
    gap: 1rem;
  }
}

/* Short screens: chips at the 44px touch minimum. */
@media (max-height: 760px) {
  .color-grid {
    min-height: calc(88px + 0.75rem);
  }
}
@media (max-height: 760px) and (min-width: 64rem) {
  .color-grid {
    min-height: 3.5rem;
  }
}

/* The photo takes the stage height left above the chips. It's a size
   container so the image can fit both directions; the target circle is
   positioned from the image's measured rect (ResizeObserver), so it follows. */
.image-container {
  container-type: size;
  position: relative;
  display: flex;
  flex: 1 1 0;
  justify-content: center;
  align-items: center;
  width: 100%;
  max-width: 40rem;
  margin: 0 auto;
  overflow: hidden;
  min-height: 140px;
}

.game-image {
  display: block;
  max-width: calc(100cqw - 8px);
  max-height: min(calc(100cqh - 8px), 420px);
  object-fit: contain;
  border-radius: 4px;
  /* Thin white print border, like a matted gallery print (achromatic). */
  box-shadow:
    0 0 0 4px #ffffff,
    0 2px 10px rgb(0 0 0 / 0.18);
}

.source-toggle {
  background: var(--color-mat-pill);
  border: 1px solid var(--color-mat-pill-border);
}

.source-chip {
  color: var(--color-mat-ink-muted);
  cursor: pointer;
}

.source-chip.is-active {
  background: var(--color-mat-active);
  color: var(--color-mat-active-ink);
}

/* Renamed class from magnifier to target-circle */
.target-circle {
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.target-circle img {
  object-fit: cover;
  image-rendering: pixelated;
  image-rendering: -webkit-optimize-contrast;
}

.image-target-wrapper {
  position: relative;
  display: inline-block;
}
</style>
