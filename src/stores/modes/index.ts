import { ContextualMode } from "./ContextualMode";
import { ImageMode } from "./ImageMode";
import { PaintMixingMode } from "./PaintMixingMode";
import { RecallMode } from "./RecallMode";
import { RelativeMode } from "./RelativeMode";
import type { GameModeOptions, GameType } from "../../types/game";
import { BaseMode } from "./BaseMode";
import { StandardMode } from "./StandardMode";

/** Any game mode instance, as held by the store. */
export type GameMode = BaseMode;

export type AnyGameMode =
  | StandardMode
  | ContextualMode
  | RelativeMode
  | RecallMode
  | ImageMode
  | PaintMixingMode;

export function createGameMode(
  type: GameType,
  options: GameModeOptions = {},
): AnyGameMode {
  switch (type) {
    case "contextual":
      return new ContextualMode(options);
    case "relative":
      return new RelativeMode(options);
    case "image":
      return new ImageMode(options);
    case "mixing":
      return new PaintMixingMode(options);
    case "recall":
      return new RecallMode({
        ...options,
        recallTimeout: options.recallTimeout || 5,
      });
    // case "standard":
    default:
      return new StandardMode(options);
  }
}

export {
  BaseMode,
  ContextualMode,
  ImageMode,
  PaintMixingMode,
  RecallMode,
  RelativeMode,
  StandardMode,
};
