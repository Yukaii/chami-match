// The Paint Mixing palette: eight common artist pigments and random two-paint
// recipes. Display data only; the actual Kubelka–Munk mixing lives in
// paintMixing.ts, which is loaded on demand.
//
// The set is chosen to teach colour theory through real paint behaviour:
// blue + yellow makes green (not RGB-average grey), complements neutralise
// (cadmium red + phthalo green → grey-brown, ultramarine + burnt sienna →
// near-black), and white tints rather than simply lightens.

export const PIGMENTS = {
  titaniumWhite: "#F2F0E8",
  hansaYellow: "#FCD200",
  yellowOchre: "#C8902C",
  cadmiumRed: "#D3292A",
  quinacridoneRose: "#C1185A",
  ultramarine: "#1B2C8C",
  phthaloGreen: "#00705A",
  burntSienna: "#8C3A22",
} as const;

export type PigmentId = keyof typeof PIGMENTS;

/** One paint in a recipe: which pigment, and how many parts of it. */
export interface RecipePart {
  pigment: PigmentId;
  parts: number;
}

/** Two different paints and their ratio, e.g. 1 ultramarine : 2 yellow. */
export type MixRecipe = [RecipePart, RecipePart];

const PIGMENT_IDS = Object.keys(PIGMENTS) as PigmentId[];

// Ratios as parts. Equal multiples (2:2) are left out since they are 1:1.
const RATIOS: readonly [number, number][] = [
  [1, 1],
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
];

const pick = <T>(items: readonly T[]): T =>
  items[Math.floor(Math.random() * items.length)]!;

export function randomRecipe(): MixRecipe {
  const first = pick(PIGMENT_IDS);
  const second = pick(PIGMENT_IDS.filter((id) => id !== first));
  const [a, b] = pick(RATIOS);
  return [
    { pigment: first, parts: a },
    { pigment: second, parts: b },
  ];
}
