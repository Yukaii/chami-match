import type {
  ColorModeState,
  GameModeOptions,
  HSVColor,
  RGBColor,
} from "../../types/game";
import { rgbToHsv } from "../../utils/colorSpaceUtils";
import { type MixRecipe, randomRecipe } from "../../utils/paints";
import { StandardMode } from "./StandardMode";

type Mixer = (recipe: MixRecipe) => RGBColor;

/**
 * Paint Mixing: Aya shows two paints and a ratio, and the player mixes the
 * result with the sliders. The hidden target is the Kubelka–Munk (real
 * pigment) mix, so blue + yellow makes green, not the grey of an RGB
 * average. Everything else (scoring, colour spaces, history) is Standard
 * mode's; only the target generation differs. The colour mode setting
 * (B/W, Protan, ...) doesn't apply: the paints are what they are.
 */
export class PaintMixingMode extends StandardMode {
  // spectral.js is loaded on the first round to keep it out of the startup
  // bundle; until then the (unshown) target is a placeholder grey.
  private mixer: Mixer | null = null;
  private nextRecipe: MixRecipe | null = null;

  constructor(options: GameModeOptions = {}) {
    super(options);
    this.type = "mixing";
  }

  override initState(): ColorModeState {
    return { ...super.initState(), mixRecipe: null };
  }

  override generateTargetHsv(): HSVColor {
    if (!this.mixer || !this.nextRecipe) return { h: 0, s: 0, v: 50 };
    const { r, g, b } = this.mixer(this.nextRecipe);
    return rgbToHsv(r, g, b);
  }

  override async startRound(): Promise<void> {
    this.mixer ??= (await import("../../utils/paintMixing")).mixRecipe;
    this.nextRecipe = randomRecipe();
    super.startRound();
    this.state!.mixRecipe = this.nextRecipe;
  }
}
