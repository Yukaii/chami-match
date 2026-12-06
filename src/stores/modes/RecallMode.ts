import type {
  AnyColor,
  ColorModeState,
  GameModeOptions,
  ViewCallback,
} from "../../types/game";
import { asHSV } from "../../utils/colorTypes";
import type { ViewCallbackEvent } from "./BaseMode";
import { StandardMode } from "./StandardMode";

export class RecallMode extends StandardMode {
  recallTimeout: number;

  constructor(options: GameModeOptions = {}) {
    super(options);
    this.type = "recall";
    this.viewCallbacks = {};
    this.recallTimeout = options.recallTimeout || 5; // Default 5 seconds
  }

  // Register a callback function from the view component
  override registerViewCallback(
    event: ViewCallbackEvent,
    callback: ViewCallback,
  ): void {
    this.viewCallbacks[event] = callback;
  }

  override initState(): ColorModeState {
    const baseState = super.initState();
    return {
      ...baseState,
      colorOptions: [],
      colorVisible: true,
      timerActive: false,
      timeRemaining: this.recallTimeout,
    };
  }

  override generateColorOptions(): AnyColor[] {
    const options: AnyColor[] = [];
    const randomColor = this.state!.randomColor;

    // Add the target color
    options.push({ ...randomColor });

    // Generate similar but incorrect colors (5 options)
    for (let i = 0; i < 5; i++) {
      const hVariation = Math.random() * 30 - 15;
      const sVariation = Math.random() * 30 - 15;
      const vVariation = Math.random() * 30 - 15;

      const h = Math.round((asHSV(randomColor).h + hVariation + 360) % 360);
      const s = Math.round(
        Math.max(0, Math.min(100, asHSV(randomColor).s + sVariation)),
      );
      const v = Math.round(
        Math.max(0, Math.min(100, asHSV(randomColor).v + vVariation)),
      );

      options.push({ h, s, v });
    }

    // Shuffle the options
    return options.sort(() => Math.random() - 0.5);
  }

  override startRound(): void | Promise<void> {
    super.startRound();
    const state = this.state!;

    // Reset state for new round
    state.colorVisible = true;
    state.timerActive = true;
    state.timeRemaining = this.recallTimeout;

    // Generate new color options
    state.colorOptions = this.generateColorOptions();

    // Call the onNewRound callback if registered
    if (
      this.viewCallbacks &&
      typeof this.viewCallbacks.onNewRound === "function"
    ) {
      this.viewCallbacks.onNewRound();
    }
  }

  // Override checkGuess to require exact match, ignoring precision setting
  override checkGuess(): boolean {
    // In recall mode, we need exact matches since user selects from predefined options
    const state = this.state!;
    const hIsExact = state.randomColor.h === state.userColor.h;
    const sIsExact = state.randomColor.s === state.userColor.s;
    const vIsExact = state.randomColor.v === state.userColor.v;

    return hIsExact && sIsExact && vIsExact;
  }

  // Helper method to hide the color after timeout
  hideColor(): void {
    const state = this.state!;
    state.colorVisible = false;
    state.timerActive = false;
  }
}
