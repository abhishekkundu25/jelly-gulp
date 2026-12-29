import type { Colour, SeaLook } from "../contract.ts";

const DAY: Pick<SeaLook, "sky" | "clouds" | "juices" | "fizz" | "terraces" | "beams"> = {
  sky: [[1.00, 0.95, 0.84], [0.66, 0.90, 0.94], [0.37, 0.72, 0.92]], clouds: [[1.00, 0.98, 0.94], [0.79, 0.86, 0.95]], fizz: 0, terraces: 0, beams: 1,
  juices: [[1.0, 0.34, 0.42], [1.0, 0.66, 0.16], [1.0, 0.90, 0.24], [0.52, 0.88, 0.30], [0.36, 0.62, 1.0], [0.78, 0.45, 0.98]],
};
export type LandId = "tide" | "coral" | "reef" | "kelp" | "kelpwood" | "soda" | "well" | "ice" | "icecave" | "wreck" | "hold" | "blue" | "midnight" | "road" | "deep" | "trench" | "storm";
const DARK: Colour = [0.3, 0.3, 0.4], CORAL: Colour = [1.0, 0.44, 0.30], CREAM: Colour = [1.0, 0.97, 0.92], MOSS: Colour = [0.42, 0.66, 0.30], FROST: Colour = [0.86, 0.96, 1.0], ROSE: Colour = [1.0, 0.44, 0.62], VIOLET: Colour = [0.74, 0.40, 1.0], LILAC: Colour = [0.66, 0.54, 1.0], PEACH: Colour = [1.0, 0.56, 0.42];
/** How each of the twelve levels looks. No yellow stands anywhere near food: gold is what fits. No two neighbours are alike, neither in colour nor in how light they are nor in what one sees standing there. */
export const LANDS: Readonly<Record<LandId, SeaLook>> = {
  /** Morning over sea grass: green and gold. */
  tide: { ...DAY, water: [[0.34, 0.76, 0.50], [0.15, 0.58, 0.42], [0.08, 0.42, 0.34]], light: [1.0, 0.96, 0.78], ground: [1.00, 0.90, 0.68], hills: [[0.50, 0.90, 0.60], [0.86, 0.88, 0.42], [0.42, 0.84, 0.70], [1.00, 0.72, 0.44]], weed: [[0.36, 0.84, 0.42], [0.66, 0.92, 0.28]], rise: 0.55, stands: [{ kind: "snail", each: 23, often: 0.7, high: [0.9, 1.3], dyes: [ROSE] }, { kind: "clam", each: 37, often: 0.7, high: [1.0, 1.4], dyes: [ROSE] }] },
  /** A lagoon at noon: white sand, water like glass, and gardens of fans in all colours. */
  coral: { ...DAY, water: [[0.32, 0.80, 0.94], [0.12, 0.64, 0.88], [0.04, 0.42, 0.74]], light: [1.0, 0.99, 0.95], ground: [1.00, 0.97, 0.90], hills: [[1.00, 0.62, 0.40], [1.00, 0.50, 0.56], [0.72, 0.56, 1.00], [1.00, 0.80, 0.42]], weed: [[1.00, 0.62, 0.30], [0.92, 0.42, 0.62]], beams: 0.8, rise: 0.45, stands: [
    { kind: "fan", each: 6.5, often: 0.75, high: [4, 8], dyes: [DARK], far: 0.66 }, { kind: "tubes", each: 9, often: 0.6, high: [3, 5], dyes: [DARK], far: 0.5 },
    { kind: "fan", each: 8.5, often: 0.72, high: [3.0, 6.0], dyes: [CORAL, VIOLET, PEACH, ROSE], sways: 0.03 },
    { kind: "flask", each: 71, often: 0.8, high: [1.35, 1.5], dyes: [[0.6, 0.95, 0.85]], sinks: 0.32 },
    { kind: "table", each: 21, often: 0.9, high: [1.9, 2.05], dyes: [LILAC, [0.46, 0.84, 0.76]] },
    { kind: "tubes", each: 10, often: 0.6, high: [1.4, 2.8], dyes: [LILAC, ROSE, PEACH], sways: 0.01 },
    { kind: "branch", each: 7.5, often: 0.68, high: [1.3, 2.7], dyes: [CORAL, ROSE, [0.50, 0.86, 0.92]], sways: 0.012 },
    { kind: "anemone", each: 9, often: 0.6, high: [1.0, 1.7], dyes: [[0.56, 0.90, 0.50], VIOLET, ROSE], sways: 0.13 },
    { kind: "lostring", each: 43, often: 0.75, high: [0.85, 1.0], dyes: [ROSE] },
  ] },
  /** An old reef: violet shade between arches, hollows under the rock, and light that falls in from above. */
  reef: { ...DAY, water: [[0.32, 0.68, 0.90], [0.16, 0.38, 0.74], [0.10, 0.17, 0.46]], light: [1.0, 0.95, 0.90], ground: [0.93, 0.88, 0.94], hills: [[0.56, 0.44, 0.92], [0.40, 0.60, 0.92], [0.44, 0.44, 0.92], [0.70, 0.46, 0.86]], weed: [[0.92, 0.42, 0.62], [0.66, 0.44, 0.96]], beams: 1.9, rise: 0.8, stands: [
    { kind: "arch", each: 11, often: 0.9, high: [8, 12], dyes: [DARK], far: 0.45 }, { kind: "hollow", each: 9, often: 0.85, high: [3.5, 7], dyes: [DARK], far: 0.15 },
    { kind: "throne", each: 58, often: 1, high: [7.8, 7.8], dyes: [VIOLET], sways: 0.012, clears: 1.0, isBed: true },
    { kind: "arch", each: 27, often: 0.75, high: [7.5, 9.5], dyes: [LILAC, [0.44, 0.76, 0.84]], haze: 0.10 },
    { kind: "fan", each: 11, often: 0.6, high: [2.6, 4.6], dyes: [CORAL, ROSE, VIOLET], sways: 0.03 },
    { kind: "hollow", each: 21, often: 1, high: [3.5, 3.65], dyes: [LILAC, [0.40, 0.70, 0.86], PEACH] },
    { kind: "tubes", each: 12, often: 0.6, high: [1.5, 2.8], dyes: [PEACH, LILAC], sways: 0.01 },
    { kind: "anemone", each: 9.5, often: 0.6, high: [1.0, 1.8], dyes: [ROSE, [0.40, 0.84, 0.86], PEACH], sways: 0.13 },
  ] },
  /** The edge of a wood of kelp in the afternoon: tall dark stems in deep green, and honey light only high above. Those near by stand in groves (`grovesIn`). */
  kelp: { ...DAY, water: [[0.42, 0.55, 0.15], [0.12, 0.35, 0.17], [0.03, 0.15, 0.12]], light: [1.0, 0.88, 0.52], ground: [0.52, 0.60, 0.42], hills: [[0.20, 0.50, 0.30], [0.30, 0.54, 0.28], [0.18, 0.44, 0.34], [0.36, 0.52, 0.26]], weed: [[0.46, 0.66, 0.18], [0.70, 0.62, 0.18]], beams: 2.6, rise: 0.25, stands: [
    { kind: "kelp", each: 4.2, often: 0.9, high: [22, 30], dyes: [DARK], far: 0.62 }, { kind: "kelp", each: 5.5, often: 0.8, high: [20, 28], dyes: [DARK], far: 0.25 },
    { kind: "teacup", each: 53, often: 0.8, high: [0.95, 1.1], dyes: [CREAM], sinks: 0.10 },
    { kind: "lostkey", each: 37, often: 0.75, high: [0.9, 1.0], dyes: [LILAC] },
  ] },
  /** Its dark middle: the light comes in few, thick beams. */
  kelpwood: { ...DAY, water: [[0.24, 0.42, 0.16], [0.05, 0.22, 0.13], [0.012, 0.08, 0.08]], light: [0.92, 0.92, 0.58], ground: [0.52, 0.60, 0.42], hills: [[0.20, 0.50, 0.30], [0.30, 0.54, 0.28], [0.18, 0.44, 0.34], [0.36, 0.52, 0.26]], weed: [[0.22, 0.50, 0.20], [0.40, 0.50, 0.16]], beams: 1.9, rise: 0.25, stands: [
    { kind: "kelp", each: 3.1, often: 0.95, high: [22, 30], dyes: [DARK], far: 0.62 }, { kind: "kelp", each: 5.5, often: 0.8, high: [20, 28], dyes: [DARK], far: 0.25 },
    { kind: "trunk", each: 17, often: 0.8, high: [3.2, 3.9], dyes: [[0.30, 0.50, 0.20], [0.42, 0.46, 0.16]], haze: 0.16 },
    { kind: "nest", each: 57, often: 1, high: [3.2, 3.2], dyes: [MOSS], clears: 1.7, isBed: true },
    { kind: "lostkey", each: 61, often: 0.7, high: [0.9, 1.0], dyes: [LILAC] },
  ] },
  /** Grape soda in the last light of the day: terraces, and pillars of bubbles. */
  soda: { ...DAY, water: [[0.68, 0.38, 0.77], [0.42, 0.21, 0.62], [0.19, 0.07, 0.38]], light: [1.00, 0.88, 0.84], ground: [1.00, 0.92, 0.84], hills: [[1.00, 0.62, 0.76], [1.00, 0.85, 0.63], [0.78, 0.61, 1.00], [1.00, 0.54, 0.61]], weed: [[0.73, 0.55, 1.00], [1.00, 0.50, 0.65]], sky: [[1.00, 0.82, 0.54], [1.00, 0.62, 0.69], [0.49, 0.44, 0.82]], clouds: [[1.00, 0.90, 0.82], [0.78, 0.56, 0.82]], fizz: 1, terraces: 1, stands: [
    { kind: "straw", each: 27, often: 0.75, high: [1.2, 1.7], dyes: [CREAM] },
    { kind: "pail", each: 49, often: 0.8, high: [1.0, 1.15], dyes: [CREAM], sinks: 0.12 },
  ] },
  /** The deep spring: dusk above, and the light comes from below, out of the vents. */
  well: { ...DAY, water: [[0.36, 0.24, 0.60], [0.24, 0.11, 0.47], [0.66, 0.32, 0.58]], light: [1.0, 0.86, 0.88], ground: [1.0, 0.80, 0.78], hills: [[0.86, 0.44, 0.72], [1.00, 0.62, 0.56], [0.62, 0.44, 0.96], [0.96, 0.46, 0.62]], weed: [[0.90, 0.46, 0.76], [0.66, 0.44, 0.96]], sky: [[1.00, 0.70, 0.52], [0.80, 0.46, 0.70], [0.32, 0.28, 0.62]], clouds: [[1.00, 0.80, 0.76], [0.56, 0.40, 0.72]], beams: 0.5, fizz: 1, rise: 0.35, stands: [
    { kind: "vent", each: 9, often: 0.85, high: [4.5, 9], dyes: [DARK], far: 0.55 }, { kind: "vent", each: 12, often: 0.7, high: [3, 5.5], dyes: [DARK], far: 0.2 },
    { kind: "basin", each: 62, often: 1, high: [1.8, 1.8], dyes: [ROSE], clears: 4.6, isBed: true },
    { kind: "straw", each: 33, often: 0.6, high: [1.2, 1.6], dyes: [CREAM] },
  ] },
  /** Under floes of clear ice, with open water between them: white light, and deep blue below. */
  ice: { ...DAY, water: [[0.36, 0.69, 0.91], [0.15, 0.47, 0.80], [0.07, 0.27, 0.62]], light: [0.94, 0.99, 1.0], ground: [0.96, 0.98, 1.00], hills: [[0.80, 0.94, 1.00], [0.90, 0.90, 1.00], [0.74, 0.90, 0.96], [0.94, 0.98, 1.00]], weed: [[0.60, 0.86, 0.94], [0.78, 0.84, 1.00]], sky: [[1.00, 0.94, 0.92], [0.78, 0.90, 0.98], [0.50, 0.72, 0.94]], beams: 1.5, rise: 0.8, stands: [
    { kind: "ice", each: 6.5, often: 0.8, high: [1.6, 3.6], dyes: [DARK], hangs: true, far: 0.5 },
    { kind: "floe", each: 14.5, often: 1, high: [1.5, 2.2], dyes: [FROST], hangs: true },
    { kind: "sled", each: 47, often: 0.8, high: [1.2, 1.35], dyes: [CREAM] }, { kind: "skate", each: 31, often: 0.7, high: [0.85, 0.95], dyes: [CREAM] },
  ] },
  /** Below the thick ice, where it is old: blue dusk, a roof nearly without holes, and cones of ice that hang from it. */
  icecave: { ...DAY, water: [[0.22, 0.46, 0.76], [0.09, 0.22, 0.54], [0.10, 0.14, 0.40]], light: [0.82, 0.94, 1.0], ground: [0.78, 0.84, 1.00], hills: [[0.50, 0.62, 1.00], [0.62, 0.56, 1.00], [0.42, 0.72, 0.96], [0.66, 0.70, 1.00]], weed: [[0.46, 0.72, 0.96], [0.62, 0.62, 1.00]], sky: [[1.00, 0.94, 0.92], [0.78, 0.90, 0.98], [0.50, 0.72, 0.94]], beams: 2.6, rise: 0.45, sparks: 0.25, stands: [
    { kind: "ice", each: 5.5, often: 1, high: [5, 12], dyes: [DARK], hangs: true, far: 0.45 }, { kind: "peak", each: 11, often: 0.8, high: [3, 6.5], dyes: [DARK], far: 0.25 },
    { kind: "ice", each: 19, often: 0.7, high: [4, 6], dyes: [FROST], hangs: true },
    { kind: "floe", each: 13.5, often: 1, high: [2.5, 2.9], dyes: [FROST], hangs: true },
    { kind: "snowbed", each: 59, often: 1, high: [2.5, 2.5], dyes: [FROST], clears: 3.4, isBed: true },
    { kind: "candy", each: 13, often: 0.6, high: [1.6, 3.0], dyes: [FROST] },
  ] },
  /** Beside a wreck of gingerbread: a warm dim afternoon, and great ships far away in it. */
  wreck: { ...DAY, water: [[0.66, 0.43, 0.21], [0.42, 0.26, 0.16], [0.16, 0.09, 0.09]], light: [1.0, 0.80, 0.52], ground: [0.86, 0.66, 0.46], hills: [[0.66, 0.40, 0.22], [0.76, 0.50, 0.28], [0.56, 0.34, 0.24], [0.80, 0.56, 0.34]], weed: [[0.62, 0.42, 0.20], [0.50, 0.34, 0.24]], beams: 1.9, rise: 0.3, stands: [
    { kind: "cabin", each: 31, often: 0.75, high: [9.6, 9.6], dyes: [PEACH], isEven: true },
    { kind: "hull", each: 19, often: 0.9, high: [5, 7], dyes: [DARK], far: 0.5 },
    { kind: "wreck", each: 19, often: 0.9, high: [5.6, 8], dyes: [DARK], far: 0.2 },
    { kind: "anchor", each: 41, often: 0.8, high: [2.4, 2.8], dyes: [LILAC] }, { kind: "barrel", each: 17, often: 0.6, high: [1.3, 1.5], dyes: [PEACH] },
  ] },
  /** Inside it: room after room, dark as chocolate, with thin beams between the boards and red lamps. */
  hold: { ...DAY, water: [[0.42, 0.24, 0.15], [0.26, 0.14, 0.12], [0.16, 0.085, 0.10]], light: [1.0, 0.76, 0.50], ground: [0.60, 0.40, 0.30], hills: [[0.50, 0.28, 0.18], [0.56, 0.34, 0.22], [0.42, 0.24, 0.20], [0.60, 0.38, 0.26]], weed: [[0.50, 0.32, 0.18], [0.40, 0.26, 0.20]], beams: 2.8, rise: 0, stands: [
    { kind: "wreck", each: 12, often: 1, high: [11, 13], dyes: [DARK], far: 0.48 },
    { kind: "sailbed", each: 88, often: 1, high: [4.0, 4.0], dyes: [PEACH], clears: 3.75, isBed: true },
    { kind: "cabin", each: 20.5, often: 1, high: [9.6, 9.6], dyes: [PEACH], isEven: true },
    { kind: "barrel", each: 9, often: 0.6, high: [1.3, 1.5], dyes: [PEACH] },
  ] },
  /** Nothing but water and light, blue in all directions. */
  blue: { ...DAY, water: [[0.24, 0.66, 0.98], [0.04, 0.37, 0.87], [0.02, 0.15, 0.56]], light: [0.92, 0.98, 1.0], ground: [0.50, 0.62, 0.90], hills: [[0.34, 0.50, 0.98], [0.30, 0.70, 0.95], [0.46, 0.44, 0.96], [0.30, 0.62, 1.00]], weed: [[0.34, 0.60, 0.98], [0.40, 0.50, 0.98]], beams: 2.6, rise: 0 },
  /** Night: only what glows by itself is seen. */
  midnight: { ...DAY, water: [[0.17, 0.17, 0.42], [0.055, 0.045, 0.19], [0.018, 0.012, 0.075]], light: [0.62, 0.68, 1.0], ground: [0.20, 0.18, 0.42], hills: [[0.30, 0.24, 0.70], [0.20, 0.34, 0.70], [0.40, 0.20, 0.66], [0.20, 0.26, 0.60]], weed: [[0.20, 0.70, 0.90], [0.60, 0.40, 1.00]], sky: [[0.40, 0.40, 0.70], [0.12, 0.13, 0.36], [0.04, 0.04, 0.16]], clouds: [[0.60, 0.62, 0.86], [0.20, 0.20, 0.42]], beams: 0.35, rise: 0.5, sparks: 1 },
  /** A wide morning in rose and gold, and mountains in the distance. */
  road: { ...DAY, water: [[0.84, 0.56, 0.38], [0.60, 0.40, 0.52], [0.28, 0.30, 0.52]], light: [1.0, 0.88, 0.70], ground: [0.90, 0.78, 0.76], hills: [[0.80, 0.60, 0.70], [0.88, 0.70, 0.66], [0.62, 0.58, 0.76], [0.90, 0.76, 0.70]], weed: [[0.66, 0.60, 0.76], [0.80, 0.62, 0.70]], beams: 0.9, rise: 0, stands: [{ kind: "peak", each: 11, often: 0.95, high: [6, 11], dyes: [DARK], far: 0.68 }, { kind: "peak", each: 13, often: 0.9, high: [3, 6], dyes: [DARK], far: 0.3 }] },
  /** Evening on the high sea: the sky burns, its light falls in red gold beams into dark cobalt. */
  deep: { ...DAY, water: [[0.28, 0.31, 0.62], [0.11, 0.17, 0.49], [0.035, 0.05, 0.25]], light: [1.0, 0.70, 0.42], ground: [0.44, 0.40, 0.70], hills: [[0.36, 0.34, 0.76], [0.50, 0.36, 0.72], [0.30, 0.36, 0.80], [0.44, 0.40, 0.80]], weed: [[0.40, 0.44, 0.90], [0.60, 0.44, 0.80]], sky: [[1.00, 0.76, 0.40], [1.00, 0.50, 0.44], [0.44, 0.34, 0.66]], clouds: [[1.00, 0.78, 0.60], [0.66, 0.40, 0.60]], beams: 1.8, rise: 0 },
  /** Between two walls: a strip of green light above, and lamps in the black. */
  trench: { ...DAY, water: [[0.10, 0.45, 0.38], [0.02, 0.20, 0.20], [0.005, 0.045, 0.06]], light: [0.60, 1.0, 0.84], ground: [0.10, 0.22, 0.22], hills: [[0.10, 0.36, 0.34], [0.10, 0.30, 0.36], [0.14, 0.40, 0.34], [0.10, 0.26, 0.30]], weed: [[0.10, 0.70, 0.56], [0.20, 0.60, 0.70]], beams: 1.5, rise: 0, sparks: 0.6, stands: [{ kind: "cliff", each: 21, often: 1, high: [18, 20], dyes: [DARK], far: 0.10 }, { kind: "cliff", each: 13, often: 0.9, high: [17, 20], dyes: [DARK], far: 0.62 }] },
  /** Storm over the last sea: slate and lightning. */
  storm: { ...DAY, water: [[0.52, 0.54, 0.65], [0.27, 0.26, 0.39], [0.12, 0.09, 0.19]], light: [0.94, 0.94, 1.0], ground: [0.36, 0.32, 0.42], hills: [[0.36, 0.30, 0.46], [0.42, 0.34, 0.44], [0.30, 0.30, 0.44], [0.44, 0.36, 0.50]], weed: [[0.40, 0.36, 0.56], [0.50, 0.36, 0.50]], sky: [[0.62, 0.62, 0.70], [0.34, 0.34, 0.46], [0.18, 0.17, 0.28]], clouds: [[0.58, 0.58, 0.68], [0.20, 0.19, 0.30]], beams: 0.4, rise: 0, storm: 1, stands: [{ kind: "peak", each: 9, often: 0.8, high: [6, 13], dyes: [DARK], far: 0.3 }] },
};
