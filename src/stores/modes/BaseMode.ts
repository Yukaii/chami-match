import type {
  AnyColor,
  ColorSpace,
  GameModeOptions,
  GameType,
  HSVColor,
  ModeHistoryRecord,
  ModeState,
  ViewCallback,
} from "../../types/game";
import { dichromacyFor, toDichromatGamut } from "../../utils/colorVision";

export type ViewCallbackEvent = "onNewRound";

/**
 * Base class for all game modes
 *
 * `S` is the shape of `state` once `initState()` has run; the store assigns
 * `mode.state = mode.initState()` right after construction.
 */
export class BaseMode<S extends ModeState = ModeState> {
  options: GameModeOptions;
  state: S | null;
  type: GameType | "base";
  viewCallbacks: Partial<Record<ViewCallbackEvent, ViewCallback>>;

  constructor(options: GameModeOptions = {}) {
    this.options = options;
    this.state = null;
    this.type = "base";
    this.viewCallbacks = {};
  }

  /**
   * In the red–green-safe colour modes, replace a generated colour with the
   * one a protan/deutan player perceives, so every target is distinguishable
   * for them. Other modes get the colour back unchanged.
   */
  protected fitToColorVision(hsv: HSVColor): HSVColor {
    const type = dichromacyFor(this.options.colorMode);
    return type ? toDichromatGamut(hsv, type) : hsv;
  }

  // Optional capabilities. Declared here (no runtime members) so the store can
  // call them conditionally, e.g. `mode.setColorSpace?.(space)`.
  updateUserColor?(val1: number, val2: number, val3: number): void;
  updateUserValueDifference?(value: number): void;
  setColorSpace?(colorSpace: ColorSpace): void;
  generateColorOptions?(): AnyColor[];

  // Register a callback function from the view component
  registerViewCallback(event: ViewCallbackEvent, callback: ViewCallback): void {
    this.viewCallbacks[event] = callback;
  }

  // Initialize mode-specific state
  initState(): S {
    // Subclasses override with their real state; the base has none.
    return {} as S;
  }

  // Start a new round - implement in child classes
  startRound(): void | Promise<void> {
    throw new Error("startRound method must be implemented by child class");
  }

  // Check if guess is correct - implement in child classes
  checkGuess(): boolean {
    throw new Error("checkGuess method must be implemented by child class");
  }

  // Reset user input - implement in child classes
  resetUserInput(): void {
    throw new Error("resetUserInput method must be implemented by child class");
  }

  // Create mode-specific history record - implement in child classes
  createHistoryRecord(
    wasSuccess: boolean,
    round: number,
    sessionId: string,
  ): ModeHistoryRecord {
    throw new Error(
      "createHistoryRecord method must be implemented by child class",
    );
  }
}
