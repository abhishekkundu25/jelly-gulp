import type { Colour, SeaLook, Shine } from "../contract.ts";

/** What a look has when it says nothing else. All of it is told: a second place takes from the first one of its sea whatever it does not say itself. */
const DAY: Pick<SeaLook, "sky" | "clouds" | "juices" | "fizz" | "terraces" | "beams" | "rise" | "sparks" | "storm" | "snow" | "aurora" | "floor" | "rainbow" | "stands"> = {
  rise: 1, sparks: 0, storm: 0, snow: 0, aurora: 0, floor: 1, rainbow: 0, stands: [],
  sky: [[1.00, 0.95, 0.84], [0.66, 0.90, 0.94], [0.37, 0.72, 0.92]], clouds: [[1.00, 0.98, 0.94], [0.79, 0.86, 0.95]], fizz: 0, terraces: 0, beams: 1,
  juices: [[1.0, 0.34, 0.42], [1.0, 0.66, 0.16], [1.0, 0.90, 0.24], [0.52, 0.88, 0.30], [0.36, 0.62, 1.0], [0.78, 0.45, 0.98]],
};
export type LandId = "tide" | "coral" | "reef" | "kelp" | "kelpwood" | "soda" | "well" | "ice" | "icecave" | "wreck" | "hold" | "blue" | "bluedeep" | "midnight" | "moonwell" | "road" | "strait" | "deep" | "abyss" | "trench" | "cave" | "storm" | "eye" | "evening";
const DARK: Colour = [0.3, 0.3, 0.4], CORAL: Colour = [1.0, 0.44, 0.30], CREAM: Colour = [1.0, 0.97, 0.92], MOSS: Colour = [0.42, 0.66, 0.30], FROST: Colour = [0.86, 0.96, 1.0], ROSE: Colour = [1.0, 0.44, 0.62], VIOLET: Colour = [0.74, 0.40, 1.0], LILAC: Colour = [0.66, 0.54, 1.0], PEACH: Colour = [1.0, 0.56, 0.42];
/** The light of a hearth, and what ice makes of the sun: slanting beams in faint colours below a floe. */
const MOON: Colour = [0.55, 0.72, 1.0], NIGHT: SeaLook["sky"] = [[0.40, 0.40, 0.70], [0.12, 0.13, 0.36], [0.04, 0.04, 0.16]];
const GLOOM: SeaLook["sky"] = [[0.62, 0.62, 0.70], [0.34, 0.34, 0.46], [0.18, 0.17, 0.28]];
const DUSK: SeaLook["sky"] = [[1.00, 0.76, 0.40], [1.00, 0.50, 0.44], [0.44, 0.34, 0.66]];
const HEARTH: Colour = [1.0, 0.26, 0.04], BOW: readonly Shine[] = [[-1.7, [1.0, 0.35, 0.55]], [-0.7, [1.0, 0.75, 0.40]], [0.2, [0.35, 1.0, 0.60]], [1.1, [0.30, 0.65, 1.0]], [1.9, [0.70, 0.40, 1.0]]].map(([x, light]) => ({ x: x as number, y: -1.5, wide: 0.42, high: 1.5, way: -0.35, light: light as unknown as Colour, much: 0.16 }));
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
  /** Under floes of clear ice, with open water between them: pale turquoise, snow of sugar that sinks through it, and light that breaks into faint colours. */
  ice: { ...DAY, water: [[0.44, 0.78, 0.86], [0.18, 0.57, 0.72], [0.07, 0.34, 0.54]], light: [0.96, 1.0, 1.0], ground: [1.00, 1.00, 1.00], hills: [[0.92, 0.98, 1.00], [0.96, 0.95, 1.00], [0.88, 0.97, 0.98], [0.97, 0.99, 1.00]], weed: [[0.60, 0.86, 0.94], [0.78, 0.84, 1.00]], sky: [[1.00, 0.94, 0.92], [0.78, 0.90, 0.98], [0.50, 0.72, 0.94]], beams: 1.1, rise: 0, snow: 1, stands: [
    { kind: "snowdrift", each: 12, often: 1, high: [3.0, 5.0], dyes: [DARK], far: 0.5 }, { kind: "candy", each: 9, often: 0.7, high: [3.0, 5.5], dyes: [DARK], far: 0.3 },
    { kind: "snowdrift", each: 8, often: 0.9, high: [1.0, 2.0], dyes: [FROST] },
    { kind: "floe", each: 14.5, often: 1, high: [1.5, 2.2], dyes: [FROST], hangs: true, shines: BOW },
    { kind: "candy", each: 8, often: 0.75, high: [1.4, 3.0], dyes: [FROST, [0.94, 0.86, 1.0], [0.80, 1.0, 0.96]] },
    { kind: "sled", each: 47, often: 0.8, high: [1.2, 1.35], dyes: [CREAM] }, { kind: "skate", each: 31, often: 0.7, high: [0.85, 0.95], dyes: [CREAM] },
  ] },

  /** Below the thick ice, where it is old: violet blue, a roof nearly without holes, cones that hang from it, and northern lights that move through it all. */
  icecave: { ...DAY, water: [[0.32, 0.36, 0.78], [0.16, 0.15, 0.52], [0.13, 0.09, 0.36]], light: [0.86, 0.92, 1.0], ground: [0.80, 0.80, 1.00], hills: [[0.60, 0.56, 1.00], [0.70, 0.54, 1.00], [0.50, 0.66, 1.00], [0.70, 0.66, 1.00]], weed: [[0.46, 0.72, 0.96], [0.62, 0.62, 1.00]], sky: [[1.00, 0.94, 0.92], [0.78, 0.90, 0.98], [0.50, 0.72, 0.94]], beams: 0.5, rise: 0, snow: 0.35, aurora: 1, stands: [
    { kind: "snowdrift", each: 12, often: 1, high: [2.4, 4.4], dyes: [DARK], far: 0.55 }, { kind: "candy", each: 8, often: 0.8, high: [3.5, 7], dyes: [DARK], far: 0.25 },
    { kind: "ice", each: 19, often: 0.7, high: [4, 6], dyes: [FROST], hangs: true },
    { kind: "floe", each: 13.5, often: 1, high: [2.5, 2.9], dyes: [FROST], hangs: true, shines: BOW },
    { kind: "snowbed", each: 59, often: 1, high: [2.5, 2.5], dyes: [FROST], clears: 3.4, isBed: true },
    { kind: "candy", each: 10, often: 0.7, high: [1.6, 3.2], dyes: [FROST, [0.92, 0.80, 1.0], [0.76, 0.98, 1.0]] },
  ] },

  /** Beside a wreck of gingerbread in a deep teal evening: warm windows, and small lights in all colours between its masts. */
  wreck: { ...DAY, water: [[0.09, 0.49, 0.56], [0.04, 0.28, 0.38], [0.03, 0.12, 0.24]], light: [0.97, 0.94, 0.88], ground: [0.46, 0.66, 0.78], hills: [[0.16, 0.44, 0.52], [0.20, 0.40, 0.56], [0.14, 0.48, 0.50], [0.22, 0.46, 0.58]], weed: [[0.20, 0.50, 0.50], [0.26, 0.42, 0.56]], sky: [[1.00, 0.76, 0.62], [0.72, 0.62, 0.78], [0.24, 0.36, 0.56]], clouds: [[1.00, 0.82, 0.76], [0.54, 0.50, 0.68]], beams: 0.45, rise: 0, stands: [
    { kind: "cabin", each: 31, often: 0.75, high: [9.6, 9.6], dyes: [PEACH], isEven: true, shines: [[-0.62, 0.38], [0.62, 0.38], [0.52, 0.88]].map(([x, y]) => ({ x: x!, y: y!, wide: 0.17, high: 0.16, light: HEARTH, much: 0.40, takes: 0.55 })) },
    { kind: "hull", each: 19, often: 0.9, high: [5, 7], dyes: [DARK], far: 0.5 },
    { kind: "wreck", each: 19, often: 0.9, high: [5.6, 8], dyes: [DARK], far: 0.2, shines: [...[-0.56, 0.16, 0.76].map((x) => ({ x, y: 0.40, wide: 0.30, high: 0.27, light: HEARTH, much: 0.42, takes: 0.5 })), { x: -0.5, y: 1.0, wide: 0.55, high: 0.20, light: [0.5, 0.7, 1.0], much: 0.22 }, { x: 0.2, y: 1.0, wide: 0.55, high: 0.20, light: [1.0, 0.4, 0.8], much: 0.20 }] },
    { kind: "anchor", each: 41, often: 0.8, high: [2.4, 2.8], dyes: [LILAC] }, { kind: "barrel", each: 17, often: 0.6, high: [1.3, 1.5], dyes: [PEACH] },
  ] },

  /** Inside it: room after room, the ribs of the ship cool and dark far away, warm lanterns under the decks and light behind the windows. */
  hold: { ...DAY, water: [[0.05, 0.28, 0.42], [0.035, 0.15, 0.29], [0.03, 0.075, 0.18]], light: [0.90, 0.92, 0.92], ground: [0.32, 0.47, 0.68], hills: [[0.16, 0.30, 0.42], [0.20, 0.28, 0.44], [0.14, 0.34, 0.40], [0.22, 0.32, 0.46]], weed: [[0.20, 0.50, 0.50], [0.26, 0.42, 0.56]], sky: [[1.00, 0.76, 0.62], [0.72, 0.62, 0.78], [0.24, 0.36, 0.56]], clouds: [[1.00, 0.82, 0.76], [0.54, 0.50, 0.68]], beams: 0.7, rise: 0, stands: [
    { kind: "ribs", each: 12, often: 1, high: [11, 13], dyes: [DARK], far: 0.48 },
    { kind: "sailbed", each: 88, often: 1, high: [4.0, 4.0], dyes: [PEACH], clears: 3.75, isBed: true, shines: [{ x: -1.3, y: 0.95, wide: 0.55, high: 0.55, light: HEARTH, much: 0.26, takes: 0.4 }, { x: 1.3, y: 0.95, wide: 0.55, high: 0.55, light: HEARTH, much: 0.26, takes: 0.4 }] },
    { kind: "cabin", each: 20.5, often: 1, high: [9.6, 9.6], dyes: [PEACH], isEven: true, shines: [[-0.62, 0.38], [0.62, 0.38], [0.52, 0.88]].map(([x, y]) => ({ x: x!, y: y!, wide: 0.17, high: 0.16, light: HEARTH, much: 0.40, takes: 0.55 })) },
    { kind: "barrel", each: 9, often: 0.6, high: [1.3, 1.5], dyes: [PEACH] },
  ] },

  /** Nothing but water and light and distance: no ground, only blue that gets deeper, and far away great shoals that go their way. */
  blue: { ...DAY, water: [[0.24, 0.66, 0.98], [0.05, 0.37, 0.87], [0.015, 0.11, 0.46]], light: [0.92, 0.98, 1.0], ground: [0.50, 0.62, 0.90], hills: [[0.34, 0.50, 0.98], [0.30, 0.70, 0.95], [0.46, 0.44, 0.96], [0.30, 0.62, 1.00]], weed: [[0.34, 0.60, 0.98], [0.40, 0.50, 0.98]], beams: 2.6, rise: 0, floor: 0, stands: [
    { kind: "school", each: 23, often: 0.8, high: [6, 9], dyes: [DARK], far: 0.70, drifts: 0.30 }, { kind: "school", each: 31, often: 0.75, high: [9, 14], dyes: [DARK], far: 0.45, drifts: 0.6 },
    { kind: "rowboat", each: 53, often: 0.8, high: [1.05, 1.2], dyes: [CREAM], hangs: true }, { kind: "buoy", each: 41, often: 0.75, high: [1.1, 1.25], dyes: [CREAM], hangs: true },
  ] },
  /** Deep in it a lone mountain rises into the last light, and mountains behind it: cobalt, and quite still. */
  bluedeep: { ...DAY, water: [[0.12, 0.36, 0.82], [0.03, 0.17, 0.56], [0.02, 0.07, 0.32]], light: [0.78, 0.90, 1.0], ground: [0.52, 0.64, 0.92], hills: [[0.34, 0.50, 0.98], [0.30, 0.70, 0.95], [0.46, 0.44, 0.96], [0.30, 0.62, 1.00]], weed: [[0.34, 0.60, 0.98], [0.40, 0.50, 0.98]], beams: 1.6, rise: 0, stands: [
    { kind: "peak", each: 17, often: 0.9, high: [6, 10], dyes: [DARK], far: 0.6 }, { kind: "school", each: 37, often: 0.7, high: [9, 13], dyes: [DARK], far: 0.45, drifts: 0.5 }, { kind: "peak", each: 21, often: 0.8, high: [3, 5], dyes: [DARK], far: 0.2 },
    { kind: "shellbed", each: 67, often: 1, high: [3.5, 3.5], dyes: [FROST], clears: 3.2, isBed: true },
    { kind: "fan", each: 11, often: 0.75, high: [3.0, 5.0], dyes: [[0.36, 0.62, 1.0], LILAC, [0.40, 0.86, 0.92]], sways: 0.03 },
    { kind: "tubes", each: 13, often: 0.7, high: [1.6, 3.0], dyes: [[0.40, 0.70, 1.0], LILAC], sways: 0.01 },
  ] },
  /** Night: only what glows by itself is seen, and what your own light falls on. */
  midnight: { ...DAY, water: [[0.13, 0.12, 0.36], [0.045, 0.035, 0.16], [0.014, 0.010, 0.060]], light: [0.40, 0.44, 0.74], ground: [0.22, 0.20, 0.44], hills: [[0.30, 0.24, 0.70], [0.20, 0.34, 0.70], [0.40, 0.20, 0.66], [0.20, 0.26, 0.60]], weed: [[0.20, 0.70, 0.90], [0.60, 0.40, 1.00]], sky: NIGHT, clouds: [[0.60, 0.62, 0.86], [0.20, 0.20, 0.42]], beams: 0.25, rise: 0.35, sparks: 1, stands: [
    { kind: "glowcap", each: 9, often: 0.9, high: [5, 9], dyes: [DARK], far: 0.55 }, { kind: "starfan", each: 8, often: 0.8, high: [3, 5], dyes: [DARK], far: 0.3 },
    { kind: "glowcap", each: 15, often: 0.85, high: [2.4, 4.6], dyes: [[0.44, 0.84, 1.0], VIOLET, [0.56, 0.60, 1.0]], shines: [{ x: -0.06, y: 0.72, wide: 0.75, high: 0.62, light: [0.10, 0.85, 0.80], much: 0.30 }, { x: 0.36, y: 0.46, wide: 0.36, high: 0.30, light: [0.45, 0.25, 1.0], much: 0.30 }] },
    { kind: "starfan", each: 10, often: 0.8, high: [1.4, 2.6], dyes: [LILAC, [0.40, 0.70, 1.0]], sways: 0.04, shines: [{ x: 0, y: 0.8, wide: 1.0, high: 0.6, light: [0.35, 0.45, 1.0], much: 0.22 }] },
    { kind: "streetlamp", each: 43, often: 0.8, high: [1.5, 1.7], dyes: [CREAM], shines: [{ x: 0.26, y: 0.62, wide: 0.75, high: 0.75, light: MOON, much: 0.42 }] },
    { kind: "car", each: 59, often: 0.8, high: [0.62, 0.70], dyes: [CREAM], shines: [{ x: 1.9, y: 0.42, wide: 1.6, high: 0.6, light: MOON, much: 0.40 }] },
  ] },
  /** Where the moon gets down to: silver light in broad beams, silver sand, and a basin in it with a ring of lights. */
  moonwell: { ...DAY, water: [[0.34, 0.46, 0.72], [0.13, 0.20, 0.44], [0.05, 0.08, 0.24]], light: [0.72, 0.82, 1.0], ground: [0.62, 0.68, 0.90], hills: [[0.30, 0.24, 0.70], [0.20, 0.34, 0.70], [0.40, 0.20, 0.66], [0.20, 0.26, 0.60]], weed: [[0.20, 0.70, 0.90], [0.60, 0.40, 1.00]], sky: NIGHT, clouds: [[0.60, 0.62, 0.86], [0.20, 0.20, 0.42]], beams: 3.0, rise: 0, sparks: 0.5, stands: [
    { kind: "glowcap", each: 10, often: 0.9, high: [7, 11], dyes: [DARK], far: 0.45 }, { kind: "arch", each: 23, often: 0.8, high: [7, 10], dyes: [DARK], far: 0.25 },
    { kind: "moonbed", each: 61, often: 1, high: [3.4, 3.4], dyes: [[0.56, 0.80, 1.0]], clears: 2.8, isBed: true, shines: [{ x: 0, y: 0.35, wide: 1.9, high: 0.8, light: MOON, much: 0.30 }, { x: -1.8, y: 0.85, wide: 0.6, high: 0.55, light: [0.10, 0.85, 0.80], much: 0.28 }, { x: 1.8, y: 0.85, wide: 0.6, high: 0.55, light: [0.10, 0.85, 0.80], much: 0.28 }] },
    { kind: "glowcap", each: 17, often: 0.8, high: [2.0, 4.0], dyes: [[0.56, 0.80, 1.0], LILAC], shines: [{ x: -0.06, y: 0.72, wide: 0.75, high: 0.62, light: [0.10, 0.85, 0.80], much: 0.24 }] },
    { kind: "starfan", each: 12, often: 0.7, high: [1.4, 2.4], dyes: [LILAC], sways: 0.04, shines: [{ x: 0, y: 0.8, wide: 1.0, high: 0.6, light: [0.35, 0.45, 1.0], much: 0.20 }] },
  ] },
  /** A wide morning in rose and gold: mountains in the distance, and currents one can see. */
  road: { ...DAY, water: [[0.80, 0.54, 0.62], [0.53, 0.41, 0.64], [0.22, 0.30, 0.58]], light: [1.0, 0.89, 0.82], ground: [0.90, 0.78, 0.76], hills: [[0.80, 0.60, 0.70], [0.88, 0.70, 0.66], [0.62, 0.58, 0.76], [0.90, 0.76, 0.70]], weed: [[0.66, 0.60, 0.76], [0.80, 0.62, 0.70]], beams: 0.9, rise: 0, stands: [
    { kind: "peak", each: 11, often: 0.95, high: [6, 11], dyes: [DARK], far: 0.68 }, { kind: "peak", each: 13, often: 0.9, high: [3, 6], dyes: [DARK], far: 0.3 },
    { kind: "yacht", each: 37, often: 0.8, high: [0.95, 1.1], dyes: [CREAM], hangs: true }, { kind: "bus", each: 47, often: 0.8, high: [0.72, 0.80], dyes: [CREAM], sinks: 0.12 },
    { kind: "fan", each: 17, often: 0.7, high: [1.6, 3.0], dyes: [LILAC, [0.46, 0.80, 0.92]], sways: 0.03 },
  ] },
  /** A strait between old mountains, where the light falls in from one side and it is deep and still: plum below, lilac above, and never flesh. */
  strait: { ...DAY, water: [[0.52, 0.45, 0.72], [0.25, 0.25, 0.53], [0.10, 0.12, 0.35]], light: [0.96, 0.90, 1.0], ground: [0.60, 0.58, 0.78], hills: [[0.80, 0.60, 0.70], [0.88, 0.70, 0.66], [0.62, 0.58, 0.76], [0.90, 0.76, 0.70]], weed: [[0.66, 0.60, 0.76], [0.80, 0.62, 0.70]], beams: 2.2, rise: 0, stands: [
    { kind: "cliff", each: 27, often: 0.9, high: [32, 36], dyes: [DARK], far: 0.55 }, { kind: "arch", each: 24, often: 0.9, high: [9, 13], dyes: [DARK], far: 0.35 }, { kind: "peak", each: 15, often: 0.9, high: [4, 7], dyes: [DARK], far: 0.15 },
    { kind: "lotus", each: 71, often: 1, high: [2.9, 2.9], dyes: [CREAM], clears: 4.2, isBed: true, shines: [{ x: 0, y: 1.9, wide: 1.5, high: 2.4, light: [0.95, 0.80, 1.0], much: 0.16 }, { x: 0, y: 0.7, wide: 2.6, high: 0.9, light: [0.60, 0.75, 1.0], much: 0.18 }] },
    { kind: "fan", each: 9, often: 0.75, high: [2.0, 4.0], dyes: [LILAC, [0.40, 0.76, 0.92], VIOLET], sways: 0.03 }, { kind: "tubes", each: 13, often: 0.6, high: [1.2, 2.4], dyes: [LILAC, [0.40, 0.76, 0.92]], sways: 0.01 },
  ] },
  /** Evening on the high sea: the sky burns, ships go home under it, and the last light falls in red gold beams into dark cobalt. */
  deep: { ...DAY, water: [[0.24, 0.27, 0.58], [0.10, 0.16, 0.47], [0.035, 0.05, 0.25]], light: [1.0, 0.70, 0.42], ground: [0.44, 0.40, 0.70], hills: [[0.36, 0.34, 0.76], [0.50, 0.36, 0.72], [0.30, 0.36, 0.80], [0.44, 0.40, 0.80]], weed: [[0.40, 0.44, 0.90], [0.60, 0.44, 0.80]], sky: DUSK, clouds: [[1.00, 0.78, 0.60], [0.66, 0.40, 0.60]], beams: 1.8, rise: 0, floor: 0, stands: [
    { kind: "ship", each: 19, often: 0.85, high: [2.2, 3.0], dyes: [DARK], far: 0.62, hangs: true, drifts: 0.12 }, { kind: "ship", each: 31, often: 0.8, high: [3.4, 4.4], dyes: [DARK], far: 0.25, hangs: true, drifts: 0.25 },
    { kind: "whale", each: 43, often: 0.7, high: [1.6, 2.4], dyes: [DARK], far: 0.70, drifts: 0.3, lifts: 9 },
  ] },
  /** Deep below, where a city has sunk: pale columns, far streets of them, and the wheel of a fair whose lamps still burn. */
  abyss: { ...DAY, water: [[0.50, 0.36, 0.50], [0.17, 0.21, 0.44], [0.055, 0.075, 0.23]], light: [1.0, 0.85, 0.72], ground: [0.56, 0.54, 0.74], hills: [[0.36, 0.34, 0.76], [0.50, 0.36, 0.72], [0.30, 0.36, 0.80], [0.44, 0.40, 0.80]], weed: [[0.40, 0.44, 0.90], [0.60, 0.44, 0.80]], sky: DUSK, clouds: [[1.00, 0.78, 0.60], [0.66, 0.40, 0.60]], beams: 2.4, rise: 0, sparks: 0.25, stands: [
    { kind: "columns", each: 11, often: 0.95, high: [8, 12], dyes: [DARK], far: 0.55 }, { kind: "wheel", each: 41, often: 0.9, high: [9, 11], dyes: [DARK], far: 0.35 }, { kind: "columns", each: 13, often: 0.8, high: [5, 7], dyes: [DARK], far: 0.18 },
    { kind: "templebed", each: 73, often: 1, high: [4.6, 4.6], dyes: [CREAM], clears: 2.8, isBed: true, shines: [{ x: 0, y: 0.05, wide: 2.0, high: 0.30, light: [0.75, 0.45, 1.0], much: 0.20 }] },
    { kind: "wheel", each: 47, often: 0.85, high: [3.4, 3.9], dyes: [CREAM], shines: [{ x: 0, y: 0.55, wide: 0.75, high: 0.75, light: [0.85, 0.45, 1.0], much: 0.26 }] },
    { kind: "columns", each: 17, often: 0.8, high: [2.4, 4.2], dyes: [CREAM] },
  ] },
  /** Between walls that go up out of sight, with dark mouths of caves in them: a strip of green light far above. */
  trench: { ...DAY, water: [[0.10, 0.45, 0.38], [0.02, 0.20, 0.20], [0.005, 0.045, 0.06]], light: [0.60, 1.0, 0.84], ground: [0.14, 0.28, 0.28], hills: [[0.10, 0.36, 0.34], [0.10, 0.30, 0.36], [0.14, 0.40, 0.34], [0.10, 0.26, 0.30]], weed: [[0.10, 0.70, 0.56], [0.20, 0.60, 0.70]], beams: 1.5, rise: 0, sparks: 0.6, stands: [
    { kind: "cliff", each: 21, often: 1, high: [24, 28], dyes: [DARK], far: 0.10 }, { kind: "cliff", each: 13, often: 0.9, high: [20, 26], dyes: [DARK], far: 0.62 },
    { kind: "wall", each: 34, often: 1, high: [18, 18], dyes: [[0.12, 0.46, 0.44]], sinks: 0, isEven: true },
    // In the upper cave of every third wall somebody lives.
    { kind: "littledoor", each: 102, often: 1, high: [1.15, 1.15], dyes: [CREAM], sinks: 0, lifts: 10.1, isEven: true, shines: [{ x: 0, y: 0.6, wide: 1.3, high: 1.1, light: HEARTH, much: 0.30 }] },
    { kind: "starfan", each: 12, often: 0.7, high: [1.4, 2.6], dyes: [[0.20, 0.70, 0.60]], sways: 0.04, shines: [{ x: 0, y: 0.8, wide: 1.0, high: 0.6, light: [0.15, 0.90, 0.60], much: 0.20 }] },
  ] },
  /** At its very bottom: black petrol, great crystals that shine violet and rose, and a stone that has opened. */
  cave: { ...DAY, water: [[0.10, 0.22, 0.34], [0.045, 0.085, 0.20], [0.03, 0.025, 0.10]], light: [0.66, 0.80, 1.0], ground: [0.24, 0.22, 0.42], hills: [[0.30, 0.24, 0.60], [0.20, 0.34, 0.60], [0.40, 0.20, 0.56], [0.20, 0.26, 0.50]], weed: [[0.10, 0.70, 0.56], [0.20, 0.60, 0.70]], beams: 0.5, rise: 0, sparks: 0.8, stands: [
    { kind: "cliff", each: 17, often: 1, high: [24, 28], dyes: [DARK], far: 0.40 }, { kind: "candy", each: 9, often: 0.9, high: [5, 9], dyes: [DARK], far: 0.20 },
    { kind: "geode", each: 68, often: 1, high: [4.4, 4.4], dyes: [LILAC], clears: 2.9, isEven: true, isBed: true, shines: [{ x: 0, y: 0.45, wide: 2.3, high: 0.9, light: [0.60, 0.25, 1.0], much: 0.36 }, { x: 0, y: 0.75, wide: 1.4, high: 0.5, light: [1.0, 0.35, 0.80], much: 0.18 }] },
    { kind: "wall", each: 34, often: 1, high: [18, 18], dyes: [[0.28, 0.28, 0.58]], sinks: 0, isEven: true },
    // In the lower cave of every third wall something is kept warm.
    { kind: "warmnest", each: 102, often: 1, high: [0.62, 0.62], dyes: [CREAM], sinks: 0, lifts: 2.9, isEven: true, shines: [{ x: 0, y: 0.9, wide: 3.2, high: 2.2, light: HEARTH, much: 0.42 }] },
    { kind: "candy", each: 10, often: 0.85, high: [2.0, 5.0], dyes: [LILAC, [1.0, 0.60, 0.90], [0.50, 0.80, 1.0]], shines: [{ x: 0, y: 0.35, wide: 0.75, high: 0.6, light: [0.60, 0.30, 1.0], much: 0.30 }] },
  ] },
  /** Storm over the last sea: slate, rain and lightning, a lighthouse no higher than you, and ships as small as toys. */
  storm: { ...DAY, water: [[0.52, 0.54, 0.65], [0.27, 0.26, 0.39], [0.12, 0.09, 0.19]], light: [0.94, 0.94, 1.0], ground: [0.36, 0.32, 0.42], hills: [[0.36, 0.30, 0.46], [0.42, 0.34, 0.44], [0.30, 0.30, 0.44], [0.44, 0.36, 0.50]], weed: [[0.40, 0.36, 0.56], [0.50, 0.36, 0.50]], sky: GLOOM, clouds: [[0.58, 0.58, 0.68], [0.20, 0.19, 0.30]], beams: 0.4, rise: 0, storm: 1, stands: [
    { kind: "columns", each: 17, often: 0.8, high: [9, 13], dyes: [DARK], far: 0.62 }, { kind: "school", each: 33, often: 0.8, high: [7, 10], dyes: [DARK], far: 0.55, drifts: 1.4 }, { kind: "peak", each: 11, often: 0.8, high: [6, 12], dyes: [DARK], far: 0.3 },
    { kind: "lighthouse", each: 47, often: 0.9, high: [1.25, 1.4], dyes: [CREAM], hangs: true, haze: 0.5, shines: [{ x: 0, y: 0.94, wide: 3.4, high: 0.9, light: MOON, much: 0.40 }] },
    { kind: "yacht", each: 19, often: 0.7, high: [0.26, 0.34], dyes: [CREAM], hangs: true }, { kind: "yacht", each: 29, often: 0.6, high: [0.40, 0.46], dyes: [CREAM], hangs: true },
    { kind: "fan", each: 9, often: 0.8, high: [2.0, 4.6], dyes: [[0.56, 0.44, 0.86], [0.40, 0.56, 0.84], [0.76, 0.44, 0.74]], sways: 0.09 }, { kind: "branch", each: 8, often: 0.6, high: [1.0, 2.0], dyes: [[0.40, 0.56, 0.84], [0.76, 0.44, 0.74]], sways: 0.03 },
    { kind: "columns", each: 23, often: 0.7, high: [1.0, 1.5], dyes: [CREAM] },
  ] },
  /** The eye of the storm: all at once it is still, one broad light falls down into wine dark water, and there lies what has moved it all. */
  eye: { ...DAY, water: [[0.56, 0.50, 0.66], [0.27, 0.15, 0.36], [0.11, 0.045, 0.16]], light: [1.0, 0.90, 0.88], ground: [0.42, 0.32, 0.48], hills: [[0.36, 0.30, 0.46], [0.42, 0.34, 0.44], [0.30, 0.30, 0.44], [0.44, 0.36, 0.50]], weed: [[0.40, 0.36, 0.56], [0.50, 0.36, 0.50]], sky: GLOOM, clouds: [[0.70, 0.66, 0.74], [0.26, 0.22, 0.36]], beams: 3.0, rise: 0, storm: 0.15, stands: [
    { kind: "peak", each: 13, often: 0.9, high: [9, 16], dyes: [DARK], far: 0.45 }, { kind: "hull", each: 27, often: 0.8, high: [1.4, 2.2], dyes: [DARK], far: 0.20 },
    { kind: "toybed", each: 79, often: 1, high: [3.9, 3.9], dyes: [CREAM], clears: 3.2, isBed: true, shines: [{ x: 0, y: 0.7, wide: 2.2, high: 1.6, light: [0.85, 0.70, 1.0], much: 0.20 }] },
    { kind: "columns", each: 19, often: 0.7, high: [1.0, 1.7], dyes: [CREAM] }, { kind: "bus", each: 37, often: 0.6, high: [0.16, 0.20], dyes: [CREAM] },
  ] },
  /** The evening after the storm, when all is won: a mild sky with a rainbow, rose light in clear turquoise, boats on their way home, and great shoals. */
  evening: { ...DAY, water: [[0.48, 0.78, 0.80], [0.22, 0.53, 0.70], [0.14, 0.26, 0.54]], light: [1.0, 0.91, 0.85], ground: [0.80, 0.76, 0.86], hills: [[0.66, 0.60, 0.86], [0.80, 0.62, 0.78], [0.54, 0.68, 0.86], [0.84, 0.72, 0.80]], weed: [[0.40, 0.72, 0.70], [0.80, 0.56, 0.72]], sky: [[1.00, 0.82, 0.64], [0.98, 0.68, 0.70], [0.52, 0.60, 0.86]], clouds: [[1.00, 0.90, 0.84], [0.78, 0.62, 0.80]], beams: 1.7, rise: 0, rainbow: 1, stands: [
    { kind: "school", each: 27, often: 0.8, high: [6, 9], dyes: [DARK], far: 0.70, drifts: 0.3 }, { kind: "peak", each: 13, often: 0.9, high: [5, 9], dyes: [DARK], far: 0.55 },
    { kind: "lighthouse", each: 47, often: 0.9, high: [1.25, 1.4], dyes: [CREAM], hangs: true, haze: 0.25, shines: [{ x: 0, y: 0.94, wide: 1.6, high: 0.8, light: MOON, much: 0.22 }] }, { kind: "yacht", each: 11, often: 0.85, high: [0.26, 0.40], dyes: [CREAM], hangs: true },
    { kind: "fan", each: 9, often: 0.75, high: [1.4, 3.2], dyes: [LILAC, [0.40, 0.76, 0.92], ROSE], sways: 0.03 }, { kind: "tubes", each: 14, often: 0.6, high: [1.0, 2.0], dyes: [LILAC, [0.40, 0.76, 0.92]], sways: 0.01 },
  ] },
};
