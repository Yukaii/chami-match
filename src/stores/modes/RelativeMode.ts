import { reactive } from "vue";
import type {
  GameModeOptions,
  HSVColor,
  ModeHistoryRecord,
  RelativeModeState,
} from "../../types/game";
import { BaseMode } from "./BaseMode";

export class RelativeMode extends BaseMode<RelativeModeState> {
  constructor(options: GameModeOptions = {}) {
    super(options);
    this.type = "relative";
  }

  override initState(): RelativeModeState {
    const colors = this.generateRelativeValueColors();
    return {
      relativeColors: reactive({
        color1: colors.color1,
        color2: colors.color2,
        valueDifference: colors.valueDifference,
      }),
      userValueDifference: 0, // Changed from ref(0) to simple number
    };
  }

  generateRandomColor(): HSVColor {
    const mode = this.options.colorMode || "Color";
    switch (mode) {
      case "B/W": {
        return {
          h: 0,
          s: 0,
          v: Math.floor(Math.random() * 95) + 5,
        };
      }
      // "Color", plus the red–green-safe "Protan" / "Deutan"
      default: {
        return this.fitToColorVision({
          h: Math.floor(Math.random() * 360),
          s: Math.floor(Math.random() * 100),
          v: Math.floor(Math.random() * 95) + 5,
        });
      }
    }
  }

  generateRelativeValueColors(): RelativeModeState["relativeColors"] {
    // First generate a base color
    const baseColor = this.generateRandomColor();

    // Determine a random value difference between 10-90
    const valueDifference = Math.floor(Math.random() * 80) + 10;

    // Create the second color with the value difference
    const secondColor = { ...baseColor };

    // Ensure the second color's value stays within 0-100 range
    if (Math.random() > 0.5) {
      secondColor.v = Math.min(100, baseColor.v + valueDifference);
    } else {
      secondColor.v = Math.max(0, baseColor.v - valueDifference);
    }

    return {
      color1: baseColor,
      color2: secondColor,
      valueDifference: Math.abs(secondColor.v - baseColor.v),
    };
  }

  override startRound(): void | Promise<void> {
    const newColors = this.generateRelativeValueColors();
    const state = this.state!;
    state.relativeColors.color1 = newColors.color1;
    state.relativeColors.color2 = newColors.color2;
    state.relativeColors.valueDifference = newColors.valueDifference;
    this.resetUserInput();
  }

  override resetUserInput(): void {
    this.state!.userValueDifference = 0; // Fixed: no .value needed
  }

  override updateUserValueDifference(value: number): void {
    this.state!.userValueDifference = value; // Fixed: no .value needed
  }

  override checkGuess(): boolean {
    const precision = this.options.precision || 10;
    const state = this.state!;
    const guessedDifference = state.userValueDifference; // Fixed: no .value needed
    const actualDifference = state.relativeColors.valueDifference;

    return Math.abs(guessedDifference - actualDifference) <= precision;
  }

  override createHistoryRecord(
    wasSuccess: boolean,
    round: number,
    sessionId: string,
  ): ModeHistoryRecord {
    const state = this.state!;
    return {
      type: "difference",
      guessedDifference: state.userValueDifference,
      actualDifference: state.relativeColors.valueDifference,
    };
  }
}
