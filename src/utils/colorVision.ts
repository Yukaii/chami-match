// Red–green colour vision deficiency (protan / deutan) support.
//
// Protan and deutan viewers can't tell colours apart along red–green
// "confusion lines", so what they see collapses onto a 2-D gamut of
// blue↔yellow plus lightness. The red–green-safe colour modes generate
// targets inside that gamut, and the simulation lens (later) previews it.
//
// Simulation uses the Machado, Oliveira & Fernandes (2009) matrices at
// severity 1.0 (full dichromacy). They operate on *linear* RGB, so sRGB
// gamma is removed first and re-applied after.

import type { ColorMode, HSVColor, RGBColor } from "../types/game";
import { hsvToRgb, rgbToHsv } from "./colorSpaceUtils";

export type Dichromacy = "protan" | "deutan";

// Row-major 3×3 matrices.
const MACHADO: Record<Dichromacy, readonly number[]> = {
  protan: [
    0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882,
    -0.048116, 1.051998,
  ],
  deutan: [
    0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182,
    0.04294, 0.968881,
  ],
};

/**
 * The matrix as an SVG `<feColorMatrix type="matrix">` value (4×5, alpha
 * passed through). feColorMatrix works in linear RGB by default, which is
 * the space these matrices expect.
 */
export function feColorMatrixValues(type: Dichromacy): string {
  const m = MACHADO[type];
  const row = (i: number) => `${m[i]} ${m[i + 1]} ${m[i + 2]} 0 0`;
  return [row(0), row(3), row(6), "0 0 0 1 0"].join("  ");
}

/** Which deficiency a colour mode targets, or null for the regular modes. */
export function dichromacyFor(mode: ColorMode | undefined): Dichromacy | null {
  if (mode === "Protan") return "protan";
  if (mode === "Deutan") return "deutan";
  return null;
}

const toLinear = (channel: number): number => {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const toSrgb = (linear: number): number => {
  const c = Math.min(1, Math.max(0, linear));
  const encoded = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
  return Math.round(encoded * 255);
};

function simulateLinear(
  rgb: RGBColor,
  type: Dichromacy,
): [number, number, number] {
  const m = MACHADO[type];
  const r = toLinear(rgb.r);
  const g = toLinear(rgb.g);
  const b = toLinear(rgb.b);
  return [
    m[0]! * r + m[1]! * g + m[2]! * b,
    m[3]! * r + m[4]! * g + m[5]! * b,
    m[6]! * r + m[7]! * g + m[8]! * b,
  ];
}

/** How an sRGB colour (0–255 channels) looks to a protan/deutan viewer. */
export function simulateDichromacy(rgb: RGBColor, type: Dichromacy): RGBColor {
  const [r, g, b] = simulateLinear(rgb, type);
  return { r: toSrgb(r), g: toSrgb(g), b: toSrgb(b) };
}

/**
 * Move an HSV colour into the viewer's gamut: the colour they'd perceive.
 * Every result differs from its neighbours only in ways they can see.
 */
export function toDichromatGamut(hsv: HSVColor, type: Dichromacy): HSVColor {
  const seen = simulateDichromacy(hsvToRgb(hsv.h, hsv.s, hsv.v), type);
  return rgbToHsv(seen.r, seen.g, seen.b);
}

// Linear sRGB → OKLab (Ottosson 2020). Used only for distances; the app's
// `hsvToOklab` is a rough approximation meant for the slider UI.
function linearToOklab([r, g, b]: [number, number, number]): number[] {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/**
 * Perceptual distance (OKLab ΔE, ~0.02 is barely noticeable) between two
 * colours as a protan/deutan viewer sees them.
 */
export function perceivedDistance(
  a: HSVColor,
  b: HSVColor,
  type: Dichromacy,
): number {
  const [L1, a1, b1] = linearToOklab(
    simulateLinear(hsvToRgb(a.h, a.s, a.v), type),
  );
  const [L2, a2, b2] = linearToOklab(
    simulateLinear(hsvToRgb(b.h, b.s, b.v), type),
  );
  return Math.hypot(L1! - L2!, a1! - a2!, b1! - b2!);
}
