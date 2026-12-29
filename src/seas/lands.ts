import type { Colour, SeaLook } from "../contract.ts";

const DAY: Pick<SeaLook, "sky" | "clouds" | "juices" | "fizz" | "terraces" | "beams"> = {
  sky: [[1.00, 0.95, 0.84], [0.66, 0.90, 0.94], [0.37, 0.72, 0.92]], clouds: [[1.00, 0.98, 0.94], [0.79, 0.86, 0.95]], fizz: 0, terraces: 0, beams: 1,
  juices: [[1.0, 0.34, 0.42], [1.0, 0.66, 0.16], [1.0, 0.90, 0.24], [0.52, 0.88, 0.30], [0.36, 0.62, 1.0], [0.78, 0.45, 0.98]],
};
export type LandId = "tide" | "coral" | "kelp" | "soda" | "ice" | "wreck" | "blue" | "midnight" | "road" | "deep" | "trench" | "storm";
const DARK: Colour = [0.3, 0.3, 0.4];
/** How each of the twelve levels looks. No two neighbours are alike, neither in colour nor in how light they are nor in what one sees standing there. */
export const LANDS: Readonly<Record<LandId, SeaLook>> = {
  /** Morning over sea grass: green and gold. */
  tide: { ...DAY, water: [[0.86, 0.97, 0.78], [0.50, 0.84, 0.66], [0.24, 0.58, 0.46]], light: [1.0, 0.96, 0.78], ground: [1.00, 0.90, 0.68], hills: [[0.50, 0.90, 0.60], [0.86, 0.88, 0.42], [0.42, 0.84, 0.70], [1.00, 0.72, 0.44]], weed: [[0.36, 0.84, 0.42], [0.66, 0.92, 0.28]], rise: 0.55 },
  /** A lagoon at noon: white sand, water like glass, and gardens of fans in all colours. */
  coral: { ...DAY, water: [[0.78, 0.97, 1.00], [0.24, 0.80, 0.94], [0.06, 0.50, 0.78]], light: [1.0, 0.99, 0.95], ground: [1.00, 0.97, 0.90], hills: [[1.00, 0.62, 0.40], [1.00, 0.50, 0.56], [0.72, 0.56, 1.00], [1.00, 0.80, 0.42]], weed: [[1.00, 0.62, 0.30], [0.92, 0.42, 0.62]], beams: 0.8, rise: 0.45, stands: [
    { kind: "fan", each: 7.5, often: 0.75, high: [3.0, 6.2], dyes: [[1.0, 0.44, 0.30], [0.80, 0.42, 0.96], [1.0, 0.70, 0.22]], sways: 0.03 },
    { kind: "branch", each: 6, often: 0.70, high: [1.6, 3.2], dyes: [[1.0, 0.56, 0.30], [1.0, 0.40, 0.52], [0.98, 0.84, 0.36]], sways: 0.012 },
    { kind: "tubes", each: 9, often: 0.55, high: [1.5, 2.8], dyes: [[0.62, 0.46, 1.0], [0.98, 0.46, 0.66]], sways: 0.01 },
    { kind: "fan", each: 6, often: 0.7, high: [4, 8], dyes: [DARK], far: 0.55 },
  ] },
  /** A wood of kelp in the afternoon: tall dark stems, and honey light that falls between them. */
  kelp: { ...DAY, water: [[0.98, 0.80, 0.34], [0.46, 0.45, 0.13], [0.10, 0.17, 0.07]], light: [1.0, 0.88, 0.52], ground: [0.70, 0.62, 0.38], hills: [[0.40, 0.56, 0.24], [0.56, 0.60, 0.24], [0.30, 0.50, 0.30], [0.60, 0.50, 0.22]], weed: [[0.46, 0.66, 0.18], [0.70, 0.62, 0.18]], beams: 2.6, rise: 0.25, stands: [
    { kind: "kelp", each: 4.2, often: 0.9, high: [22, 30], dyes: [DARK], far: 0.62 }, { kind: "kelp", each: 5.5, often: 0.8, high: [20, 28], dyes: [DARK], far: 0.25 },
    { kind: "kelp", each: 8.5, often: 0.62, high: [17, 26], dyes: [[0.36, 0.52, 0.10], [0.56, 0.52, 0.10]], sways: 0.04 },
  ] },
  /** Grape soda in the last light of the day: terraces, and pillars of bubbles. */
  soda: { ...DAY, water: [[0.98, 0.74, 0.90], [0.60, 0.32, 0.76], [0.23, 0.09, 0.42]], light: [1.00, 0.88, 0.84], ground: [1.00, 0.92, 0.84], hills: [[1.00, 0.62, 0.76], [1.00, 0.85, 0.63], [0.78, 0.61, 1.00], [1.00, 0.54, 0.61]], weed: [[0.73, 0.55, 1.00], [1.00, 0.50, 0.65]], sky: [[1.00, 0.82, 0.54], [1.00, 0.62, 0.69], [0.49, 0.44, 0.82]], clouds: [[1.00, 0.90, 0.82], [0.78, 0.56, 0.82]], fizz: 1, terraces: 1 },
  /** Under a roof of clear ice: everything pale, the light comes blue through it. */
  ice: { ...DAY, water: [[0.95, 0.99, 1.00], [0.62, 0.83, 0.95], [0.32, 0.56, 0.80]], light: [0.94, 0.99, 1.0], ground: [0.96, 0.98, 1.00], hills: [[0.80, 0.94, 1.00], [0.90, 0.90, 1.00], [0.74, 0.90, 0.96], [0.94, 0.98, 1.00]], weed: [[0.60, 0.86, 0.94], [0.78, 0.84, 1.00]], beams: 0.5, rise: 0.8, stands: [
    { kind: "ice", each: 5.2, often: 1, high: [2.6, 5.2], dyes: [[0.86, 0.96, 1.0]], hangs: true }, { kind: "ice", each: 4.6, often: 1, high: [3, 7], dyes: [DARK], hangs: true, far: 0.5 },
    { kind: "candy", each: 9, often: 0.6, high: [1.6, 3.4], dyes: [[0.9, 0.97, 1.0]] },
  ] },
  /** Inside a wreck of gingerbread: brown and dim, with light in the windows. */
  wreck: { ...DAY, water: [[0.90, 0.68, 0.40], [0.46, 0.29, 0.18], [0.16, 0.09, 0.09]], light: [1.0, 0.80, 0.52], ground: [0.86, 0.66, 0.46], hills: [[0.66, 0.40, 0.22], [0.76, 0.50, 0.28], [0.56, 0.34, 0.24], [0.80, 0.56, 0.34]], weed: [[0.62, 0.42, 0.20], [0.50, 0.34, 0.24]], beams: 1.9, rise: 0.3, stands: [
    { kind: "wreck", each: 13, often: 1, high: [8, 10.5], dyes: [DARK], far: 0.35 }, { kind: "wreck", each: 21, often: 0.8, high: [5.5, 7.5], dyes: [[0.8, 0.4, 0.15]], haze: 0.10 },
  ] },
  /** Nothing but water and light, blue in all directions. */
  blue: { ...DAY, water: [[0.36, 0.76, 1.00], [0.05, 0.40, 0.90], [0.02, 0.15, 0.56]], light: [0.92, 0.98, 1.0], ground: [0.50, 0.62, 0.90], hills: [[0.34, 0.50, 0.98], [0.30, 0.70, 0.95], [0.46, 0.44, 0.96], [0.30, 0.62, 1.00]], weed: [[0.34, 0.60, 0.98], [0.40, 0.50, 0.98]], beams: 2.6, rise: 0 },
  /** Night: only what glows by itself is seen. */
  midnight: { ...DAY, water: [[0.17, 0.17, 0.42], [0.055, 0.045, 0.19], [0.018, 0.012, 0.075]], light: [0.62, 0.68, 1.0], ground: [0.20, 0.18, 0.42], hills: [[0.30, 0.24, 0.70], [0.20, 0.34, 0.70], [0.40, 0.20, 0.66], [0.20, 0.26, 0.60]], weed: [[0.20, 0.70, 0.90], [0.60, 0.40, 1.00]], sky: [[0.40, 0.40, 0.70], [0.12, 0.13, 0.36], [0.04, 0.04, 0.16]], clouds: [[0.60, 0.62, 0.86], [0.20, 0.20, 0.42]], beams: 0.35, rise: 0.5, sparks: 1 },
  /** A wide grey morning, mild as milk, and mountains in the distance. */
  road: { ...DAY, water: [[1.00, 0.93, 0.86], [0.66, 0.78, 0.76], [0.32, 0.48, 0.52]], light: [1.0, 0.94, 0.86], ground: [0.86, 0.86, 0.82], hills: [[0.56, 0.72, 0.72], [0.70, 0.74, 0.70], [0.50, 0.66, 0.70], [0.76, 0.76, 0.74]], weed: [[0.50, 0.72, 0.64], [0.64, 0.74, 0.60]], beams: 0.9, rise: 0, stands: [{ kind: "peak", each: 11, often: 0.95, high: [6, 11], dyes: [DARK], far: 0.68 }, { kind: "peak", each: 13, often: 0.9, high: [3, 6], dyes: [DARK], far: 0.3 }] },
  /** Evening on the high sea: the sky burns, its light falls in red gold beams into dark cobalt. */
  deep: { ...DAY, water: [[0.44, 0.50, 0.78], [0.12, 0.19, 0.52], [0.035, 0.05, 0.25]], light: [1.0, 0.70, 0.42], ground: [0.44, 0.40, 0.70], hills: [[0.36, 0.34, 0.76], [0.50, 0.36, 0.72], [0.30, 0.36, 0.80], [0.44, 0.40, 0.80]], weed: [[0.40, 0.44, 0.90], [0.60, 0.44, 0.80]], sky: [[1.00, 0.76, 0.40], [1.00, 0.50, 0.44], [0.44, 0.34, 0.66]], clouds: [[1.00, 0.78, 0.60], [0.66, 0.40, 0.60]], beams: 1.8, rise: 0 },
  /** Between two walls: a strip of green light above, and lamps in the black. */
  trench: { ...DAY, water: [[0.16, 0.62, 0.52], [0.02, 0.20, 0.20], [0.005, 0.045, 0.06]], light: [0.60, 1.0, 0.84], ground: [0.10, 0.22, 0.22], hills: [[0.10, 0.36, 0.34], [0.10, 0.30, 0.36], [0.14, 0.40, 0.34], [0.10, 0.26, 0.30]], weed: [[0.10, 0.70, 0.56], [0.20, 0.60, 0.70]], beams: 1.5, rise: 0, sparks: 0.6, stands: [{ kind: "cliff", each: 21, often: 1, high: [18, 20], dyes: [DARK], far: 0.10 }, { kind: "cliff", each: 13, often: 0.9, high: [17, 20], dyes: [DARK], far: 0.62 }] },
  /** Storm over the last sea: slate and lightning. */
  storm: { ...DAY, water: [[0.74, 0.76, 0.84], [0.30, 0.29, 0.42], [0.12, 0.09, 0.19]], light: [0.94, 0.94, 1.0], ground: [0.36, 0.32, 0.42], hills: [[0.36, 0.30, 0.46], [0.42, 0.34, 0.44], [0.30, 0.30, 0.44], [0.44, 0.36, 0.50]], weed: [[0.40, 0.36, 0.56], [0.50, 0.36, 0.50]], sky: [[0.62, 0.62, 0.70], [0.34, 0.34, 0.46], [0.18, 0.17, 0.28]], clouds: [[0.58, 0.58, 0.68], [0.20, 0.19, 0.30]], beams: 0.4, rise: 0, stands: [{ kind: "peak", each: 9, often: 0.8, high: [6, 13], dyes: [DARK], far: 0.3 }] },
};
