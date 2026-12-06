import type { AnyColor, HSVColor, OklabColor, RGBColor } from "../types/game";

// `AnyColor` keeps every channel optional because a color's shape depends on
// the active color space. Once the space is known (e.g. after checking
// `colorSpace === "rgb"`), these give a view with the channels required.
// They are type-level only: no runtime check, so values pass through as-is
// (a missing channel stays `undefined`, exactly as in the untyped code).

export function asHSV(color: AnyColor): HSVColor {
  return color as HSVColor;
}

export function asRGB(color: AnyColor): RGBColor {
  return color as RGBColor;
}

export function asOklab(color: AnyColor): OklabColor {
  return color as OklabColor;
}
