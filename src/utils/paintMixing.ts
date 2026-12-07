// Kubelka–Munk pigment mixing via spectral.js. Imported dynamically by
// PaintMixingMode so the library stays out of the startup bundle.
import { Color, mix } from "spectral.js";
import type { RGBColor } from "../types/game";
import { type MixRecipe, PIGMENTS } from "./paints";

/** The colour a recipe produces as real paint, as in-gamut sRGB 0–255. */
export function mixRecipe(recipe: MixRecipe): RGBColor {
  const result = mix(
    ...recipe.map(({ pigment, parts }): [Color, number] => [
      new Color(PIGMENTS[pigment]),
      parts,
    ]),
  );
  // toString() gamut-maps out-of-range mixes perceptually (OKLCh).
  const hex = result.toString({ format: "hex", method: "map" });
  return {
    r: Number.parseInt(hex.slice(1, 3), 16),
    g: Number.parseInt(hex.slice(3, 5), 16),
    b: Number.parseInt(hex.slice(5, 7), 16),
  };
}
