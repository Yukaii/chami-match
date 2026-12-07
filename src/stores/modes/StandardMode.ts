import { reactive } from "vue";
import {
  hsvToOklab,
  hsvToRgb,
  oklabToHsv,
  rgbToHsv,
} from "../../utils/colorSpaceUtils";
import type {
  AnyColor,
  ColorModeState,
  ColorSpace,
  GameModeOptions,
  HSVColor,
  ModeHistoryRecord,
  RGBColor,
} from "../../types/game";
import { asHSV, asOklab, asRGB } from "../../utils/colorTypes";
import { dichromacyFor, perceivedDistance } from "../../utils/colorVision";
import { BaseMode } from "./BaseMode";

// OKLab ΔE: ~0.02 is barely noticeable, so 0.03 keeps wrong answers visibly
// different while staying "similar" (unfiltered, ~11% fall under 0.02).
const MIN_DISTRACTOR_DISTANCE = 0.03;
const MAX_DISTRACTOR_ATTEMPTS = 20;

export class StandardMode extends BaseMode<ColorModeState> {
  colorSpace: ColorSpace;

  constructor(options: GameModeOptions = {}) {
    super(options);
    this.type = "standard";
    this.colorSpace = options.colorSpace || "hsv"; // Default to HSV if not specified
  }

  override initState(): ColorModeState {
    return {
      randomColor: reactive(this.generateRandomColor()),
      userColor: reactive(this.getDefaultUserColor()),
      colorSpace: this.colorSpace, // Store the current color space in the state
    };
  }

  getDefaultUserColor(): AnyColor {
    if (this.colorSpace === "rgb") {
      return { r: 0, g: 0, b: 0 };
    }
    if (this.colorSpace === "oklab") {
      return { L: 0, a: 0, b: 0 };
    }
    return { h: 0, s: 0, v: 0 }; // Default to HSV
  }

  /** The next round's target, in HSV. Subclasses override this. */
  generateTargetHsv(): HSVColor {
    switch (this.options.colorMode || "Color") {
      case "B/W":
        return { h: 0, s: 0, v: Math.floor(Math.random() * 95) + 5 };
      // "Color", plus the red–green-safe "Protan" / "Deutan"
      default:
        return this.fitToColorVision({
          h: Math.floor(Math.random() * 360),
          s: Math.floor(Math.random() * 100),
          v: Math.floor(Math.random() * 95) + 5,
        });
    }
  }

  /** A new target, in the active color space. */
  generateRandomColor(): AnyColor {
    const hsvColor = this.generateTargetHsv();

    // Convert to the appropriate color space if needed
    if (this.colorSpace === "rgb") {
      // Convert HSV to RGB
      const { r, g, b } = this.hsvToRgb(hsvColor.h, hsvColor.s, hsvColor.v);
      return { r, g, b }; // Return only RGB values
    }
    if (this.colorSpace === "oklab") {
      // Convert HSV to OKLAB
      const { L, a, b } = hsvToOklab(hsvColor.h, hsvColor.s, hsvColor.v);
      return { L, a, b }; // Return only OKLAB values
    }
    return hsvColor; // Default to HSV
  }

  /**
   * A wrong answer near `target` (each HSV channel within ±`spread`), for the
   * multiple-choice modes. In the red–green-safe colour modes it is kept in
   * the player's gamut and retried until it looks different from the target
   * to them; otherwise a red/green nudge could make it identical.
   */
  generateDistractor(target: HSVColor, spread = 15): HSVColor {
    const type = dichromacyFor(this.options.colorMode);
    const nudge = (): HSVColor => {
      const vary = () => Math.random() * spread * 2 - spread;
      const clamp = (n: number) => Math.round(Math.max(0, Math.min(100, n)));
      return this.fitToColorVision({
        h: Math.round((target.h + vary() + 360) % 360),
        s: clamp(target.s + vary()),
        v: clamp(target.v + vary()),
      });
    };

    let candidate = nudge();
    if (!type) return candidate;
    for (
      let attempt = 0;
      attempt < MAX_DISTRACTOR_ATTEMPTS &&
      perceivedDistance(candidate, target, type) < MIN_DISTRACTOR_DISTANCE;
      attempt++
    ) {
      candidate = nudge();
    }
    return candidate;
  }

  // Helper method to convert HSV to RGB (used internally)
  hsvToRgb(h: number, s: number, v: number): RGBColor {
    // Import from utils/index.js - using the imported function from colorSpaceUtils
    return hsvToRgb(h, s, v);
  }

  override startRound(): void | Promise<void> {
    const random = this.generateRandomColor();
    const state = this.state!;

    // Update the state based on the color space
    if (this.colorSpace === "rgb") {
      state.randomColor.r = random.r;
      state.randomColor.g = random.g;
      state.randomColor.b = random.b;
    } else if (this.colorSpace === "oklab") {
      state.randomColor.L = random.L;
      state.randomColor.a = random.a;
      state.randomColor.b = random.b;
    } else {
      // Default to HSV
      state.randomColor.h = random.h;
      state.randomColor.s = random.s;
      state.randomColor.v = random.v;
    }
  }

  override updateUserColor(val1: number, val2: number, val3: number): void {
    const state = this.state!;
    if (this.colorSpace === "rgb") {
      state.userColor.r = val1;
      state.userColor.g = val2;
      state.userColor.b = val3;
    } else if (this.colorSpace === "oklab") {
      state.userColor.L = val1;
      state.userColor.a = val2;
      state.userColor.b = val3;
    } else {
      // Default to HSV
      state.userColor.h = val1;
      state.userColor.s = val2;
      state.userColor.v = val3;
    }
  }

  // Set the color space
  override setColorSpace(colorSpace: ColorSpace): void {
    const state = this.state!;
    // Store the current color values in HSV for conversion
    let currentHsv: HSVColor;

    // Convert current color to HSV for transition
    if (this.colorSpace === "rgb") {
      const { r, g, b } = asRGB(state.randomColor);
      currentHsv = rgbToHsv(r, g, b);
    } else if (this.colorSpace === "oklab") {
      const { L, a, b } = asOklab(state.randomColor);
      currentHsv = oklabToHsv(L, a, b);
    } else {
      // Already HSV
      const randomHsv = asHSV(state.randomColor);
      currentHsv = {
        h: randomHsv.h,
        s: randomHsv.s,
        v: randomHsv.v,
      };
    }

    // Update the color space
    this.colorSpace = colorSpace;
    state.colorSpace = colorSpace;

    // Reset user color for the new color space
    const defaultColor = this.getDefaultUserColor();
    (Object.keys(defaultColor) as (keyof AnyColor)[]).forEach((key) => {
      state.userColor[key] = defaultColor[key];
    });

    // Convert the current color to the new color space
    let newColor: AnyColor;
    if (colorSpace === "rgb") {
      newColor = hsvToRgb(currentHsv.h, currentHsv.s, currentHsv.v);
    } else if (colorSpace === "oklab") {
      newColor = hsvToOklab(currentHsv.h, currentHsv.s, currentHsv.v);
    } else {
      newColor = currentHsv;
    }

    // Clear existing properties from randomColor
    (Object.keys(state.randomColor) as (keyof AnyColor)[]).forEach((key) => {
      delete state.randomColor[key];
    });

    // Set new properties based on color space
    (Object.keys(newColor) as (keyof AnyColor)[]).forEach((key) => {
      state.randomColor[key] = newColor[key];
    });
  }

  override checkGuess(): boolean {
    const precision = this.options.precision || 10;
    const state = this.state!;

    // Check based on the current color space
    if (this.colorSpace === "rgb") {
      // Compare RGB values directly
      const targetRgb = asRGB(state.randomColor);
      const userRgb = asRGB(state.userColor);

      // Calculate percentage differences for RGB (0-255 scale)
      const rDiff = Math.abs(targetRgb.r - userRgb.r) / 2.55; // Convert to percentage
      const gDiff = Math.abs(targetRgb.g - userRgb.g) / 2.55;
      const bDiff = Math.abs(targetRgb.b - userRgb.b) / 2.55;

      return rDiff <= precision && gDiff <= precision && bDiff <= precision;
    }

    if (this.colorSpace === "oklab") {
      // Compare OKLAB values directly
      const targetLab = asOklab(state.randomColor);
      const userLab = asOklab(state.userColor);

      // For OKLAB, L is 0-100, a and b are -100 to +100
      const LDiff = Math.abs(targetLab.L - userLab.L); // Already percentage
      const aDiff = Math.abs(targetLab.a - userLab.a) / 2; // Convert to percentage (200 range)
      const bDiff = Math.abs(targetLab.b - userLab.b) / 2;

      return LDiff <= precision && aDiff <= precision && bDiff <= precision;
    }

    // Default HSV comparison
    const randomHsv = asHSV(state.randomColor);
    const userHsv = asHSV(state.userColor);
    const hIsGood = Math.abs(randomHsv.h - userHsv.h) <= precision;
    const sIsGood = Math.abs(randomHsv.s - userHsv.s) <= precision;
    const vIsGood = Math.abs(randomHsv.v - userHsv.v) <= precision;

    return hIsGood && sIsGood && vIsGood;
  }

  override createHistoryRecord(
    wasSuccess: boolean,
    round: number,
    sessionId: string,
  ): ModeHistoryRecord {
    const state = this.state!;
    // Create filtered copies of the colors based on the active color space
    let actualColor: AnyColor = {};
    let guessedColor: AnyColor = {};

    // Select only the properties relevant to the current color space
    if (this.colorSpace === "hsv") {
      // For HSV, include only h, s, v properties
      actualColor = {
        h: state.randomColor.h,
        s: state.randomColor.s,
        v: state.randomColor.v,
      };
      guessedColor = {
        h: state.userColor.h,
        s: state.userColor.s,
        v: state.userColor.v,
      };
    } else if (this.colorSpace === "rgb") {
      // For RGB, include only r, g, b properties
      actualColor = {
        r: state.randomColor.r,
        g: state.randomColor.g,
        b: state.randomColor.b,
      };
      guessedColor = {
        r: state.userColor.r,
        g: state.userColor.g,
        b: state.userColor.b,
      };
    } else if (this.colorSpace === "oklab") {
      // For OKLAB, include only L, a, b properties
      actualColor = {
        L: state.randomColor.L,
        a: state.randomColor.a,
        b: state.randomColor.b,
      };
      guessedColor = {
        L: state.userColor.L,
        a: state.userColor.a,
        b: state.userColor.b,
      };
    }

    // Include color space information in the record
    return {
      type: "color",
      guessedColor,
      actualColor,
      colorSpace: this.colorSpace, // Store the color space used
    };
  }
}
