// Minimal types for spectral.js (Kubelka–Munk pigment mixing, MIT), which
// ships as an untyped UMD bundle. Only the parts used by utils/paintMixing.
declare module "spectral.js" {
  export class Color {
    constructor(color: string | [number, number, number]);
    /** sRGB channels, 0–255 (may be fractional or out of gamut). */
    readonly sRGB: [number, number, number];
    toString(options?: {
      format?: "hex" | "rgb";
      method?: "map" | "clip";
    }): string;
  }
  /** Mix colors by Kubelka–Munk; each entry is [color, weight]. */
  export function mix(...colors: [Color, number][]): Color;
}
