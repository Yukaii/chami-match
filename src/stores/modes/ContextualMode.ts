import { reactive } from "vue";
import type {
  AnyColor,
  ColorModeState,
  GameModeOptions,
  HSVColor,
  ViewCallback,
} from "../../types/game";
import { asHSV } from "../../utils/colorTypes";
import type { ViewCallbackEvent } from "./BaseMode";
import { StandardMode } from "./StandardMode";

export class ContextualMode extends StandardMode {
  constructor(options: GameModeOptions = {}) {
    super(options);
    this.type = "contextual";
    this.viewCallbacks = {};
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
      surroundingColor: reactive(
        this.generateSurroundingColor(baseState.randomColor),
      ),
      colorOptions: [],
    };
  }

  generateSurroundingColor(
    targetColor: AnyColor,
    contrastLevel = 30,
  ): HSVColor {
    const target = asHSV(targetColor);
    const hVariation = Math.random() > 0.5 ? contrastLevel : -contrastLevel;
    const sVariation = Math.random() * 20 - 10;
    const vVariation = Math.random() * 20 - 10;

    const h = Math.round((target.h + hVariation + 360) % 360);
    const s = Math.round(Math.max(0, Math.min(100, target.s + sVariation)));
    const v = Math.round(Math.max(0, Math.min(100, target.v + vVariation)));

    return { h, s, v };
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

    // Update surrounding color
    const newSurrounding = this.generateSurroundingColor(state.randomColor);
    state.surroundingColor!.h = newSurrounding.h;
    state.surroundingColor!.s = newSurrounding.s;
    state.surroundingColor!.v = newSurrounding.v;

    // Generate new color options
    state.colorOptions = this.generateColorOptions();

    // Call the onNewRound callback if registered (remove duplicate call)
    if (
      this.viewCallbacks &&
      typeof this.viewCallbacks.onNewRound === "function"
    ) {
      this.viewCallbacks.onNewRound();
    }
  }

  // Override checkGuess to require exact match, ignoring precision setting
  override checkGuess(): boolean {
    // In contextual mode, we need exact matches since user selects from predefined options
    const state = this.state!;
    const hIsExact = state.randomColor.h === state.userColor.h;
    const sIsExact = state.randomColor.s === state.userColor.s;
    const vIsExact = state.randomColor.v === state.userColor.v;

    return hIsExact && sIsExact && vIsExact;
  }
}
