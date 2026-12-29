import type { Colour, SeaLook } from "../contract.ts";

/** What a look has when it says nothing else. All of it is told: a second place takes from the first one of its sea whatever it does not say itself. */
export const DAY: Pick<SeaLook, "sky" | "clouds" | "juices" | "fizz" | "terraces" | "beams" | "rise" | "sparks" | "storm" | "snow" | "aurora" | "floor" | "rainbow" | "stands"> = {
  rise: 1, sparks: 0, storm: 0, snow: 0, aurora: 0, floor: 1, rainbow: 0, stands: [],
  sky: [[1.00, 0.95, 0.84], [0.66, 0.90, 0.94], [0.37, 0.72, 0.92]], clouds: [[1.00, 0.98, 0.94], [0.79, 0.86, 0.95]], fizz: 0, terraces: 0, beams: 1,
  juices: [[1.0, 0.34, 0.42], [1.0, 0.66, 0.16], [1.0, 0.90, 0.24], [0.52, 0.88, 0.30], [0.36, 0.62, 1.0], [0.78, 0.45, 0.98]],
};
export type LandId = "tide" | "coral" | "reef" | "kelp" | "kelpwood" | "soda" | "well" | "ice" | "icecave" | "wreck" | "hold" | "blue" | "bluedeep" | "midnight" | "moonwell" | "road" | "strait" | "deep" | "abyss" | "trench" | "cave" | "storm" | "eye" | "evening";
const ROSE: Colour = [1.0, 0.44, 0.62];
/** How each of the twelve levels looks. No yellow stands anywhere near food: gold is what fits. No two neighbours are alike, neither in colour nor in how light they are nor in what one sees standing there. */
export const FIRST = {
  /** Morning over sea grass: green and gold. */
  tide: { ...DAY, water: [[0.34, 0.76, 0.50], [0.15, 0.58, 0.42], [0.08, 0.42, 0.34]], light: [1.0, 0.96, 0.78], ground: [1.00, 0.90, 0.68], hills: [[0.50, 0.90, 0.60], [0.86, 0.88, 0.42], [0.42, 0.84, 0.70], [1.00, 0.72, 0.44]], weed: [[0.36, 0.84, 0.42], [0.66, 0.92, 0.28]], rise: 0.55, stands: [{ kind: "snail", each: 23, often: 0.7, high: [0.9, 1.3], dyes: [ROSE] }, { kind: "clam", each: 37, often: 0.7, high: [1.0, 1.4], dyes: [ROSE] }] },
} satisfies Partial<Record<LandId, SeaLook>>;
