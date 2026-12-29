import type { Scale, Sea } from "../contract.ts";
import { great } from "./great.ts";
import { FIRST } from "./first-lands.ts";

const SCALE: Scale = { start: 0.07, end: 0.20, grows: 3.3 };
/** Morning light through shallow water, then stones and shoals, then the deep. */
export const tidePool = (seed: number): Sea => ({
  id: "tide-pool", name: "Tide Pool", seed,
  // You are 1 wide when it begins, and almost 3 when the giant fits. What comes at a place is food there, or its one hunter, or somebody to look at.
  // A place ends where its hunter fits into you, and in the next one that comes as food, as large as it was (hands-on.ts).
  places: [
    {
      id: "meadow", from: 0, least: 0.9, tall: 16, fears: "puffer", shadow: "carp", rests: 40, once: 120, hunters: 1, calm: 0.55, feeds: 0.62,
      lives: [
        { kind: "bean", sizes: [0.48, 0.54], shoal: [6, 9], often: 4, flees: 0.15, habit: "drifts" },
        { kind: "shrimp", sizes: [0.67, 0.74], shoal: [4, 6], often: 6, flees: 0.6, habit: "hops" },
        { kind: "puffer", sizes: [1.30, 1.36], shoal: [1, 1], often: 1, hunts: true, habit: "lurks", eats: ["shrimp"], blows: 1.42, half: 0.8, later: { shoal: [2, 3] } },
      ],
      ground: { weed: 0.95, blades: 13, high: 0.72, near: 0.2, stones: 0.1, rocks: 0, pairs: 0, corals: 0 },
      look: {
        water: [[0.34, 0.76, 0.50], [0.15, 0.58, 0.42], [0.08, 0.42, 0.34]], beams: 1.7, light: [1.0, 0.96, 0.78], ground: [1.00, 0.90, 0.70],
        hills: [[0.50, 0.90, 0.60], [0.86, 0.88, 0.42], [0.42, 0.84, 0.70], [1.00, 0.72, 0.44]],
      },
    },
    {
      id: "reef", from: 1.65, least: 1.65, tall: 19, fears: "shark", shadow: "corsair", rests: 12, hunters: 2, calm: 0.55, feeds: 0.42,
      lives: [
        { kind: "gummy", sizes: [1.06, 1.16], shoal: [5, 8], often: 4, flees: 0.45, habit: "schools" },
        { kind: "eel", sizes: [1.27, 1.33], shoal: [1, 1], often: 1, half: 2.7, flees: 0.3, habit: "peeks" },
        { kind: "shark", sizes: [1.94, 2.02], shoal: [1, 1], often: 2, hunts: true, half: 1.45, habit: "patrols", eats: ["gummy", "puffer"], blows: 1.30, later: { shoal: [3, 4] } },
      ],
      ground: { weed: 0.45, blades: 6, high: 0.6, near: 0.1, stones: 0.75, rocks: 0.6, pairs: 0.85, corals: 0.5 },
      look: { hills: [[1.00, 0.40, 0.62], [0.72, 0.50, 1.00], [1.00, 0.62, 0.40], [0.36, 0.78, 1.00]], weed: [[1.00, 0.52, 0.60], [0.74, 0.52, 1.00]] },
    },
    {
      id: "blue", from: 2.45, least: 2.45, tall: 60, fears: "corsair", shadow: "carp", rests: 38, hunters: 1, calm: 0.55, feeds: 0.125,
      lives: [
        { kind: "silver", half: 2.0, sizes: [1.55, 1.66], shoal: [5, 7], often: 4, flees: 0.5, habit: "schools" },
        { kind: "parasol", sizes: [1.94, 2.02], shoal: [1, 1], often: 2, habit: "glides" },
        { kind: "corsair", sizes: [3.4, 3.6], shoal: [1, 1], often: 2, hunts: true, half: 1.65, habit: "patrols", eats: ["shark"] },
      ],
      ground: { weed: 0.12, blades: 4, high: 0.5, near: 0, stones: 0.12, rocks: 0.25, pairs: 0, corals: 0 },
      look: {
        water: [[0.16, 0.52, 0.82], [0.07, 0.39, 0.74], [0.04, 0.22, 0.52]], light: [0.90, 0.98, 1.0], ground: [0.80, 0.86, 0.94], beams: 2.4,
        hills: [[0.34, 0.50, 0.98], [0.30, 0.70, 0.95], [0.46, 0.44, 0.96], [0.30, 0.62, 1.00]],
      },
    },
  ],
  scale: SCALE,
  giant: { kind: "carp", name: "carp", way: "From behind", width: great(SCALE), half: 1.33 },
  look: {
    water: [[0.30, 0.74, 0.78], [0.12, 0.58, 0.68], [0.05, 0.40, 0.55]],
    ground: [1.00, 0.92, 0.78],
    light: [1.0, 1.0, 0.92],
    hills: [[1.00, 0.44, 0.68], [0.50, 0.90, 0.60], [0.60, 0.53, 1.00], [0.36, 0.78, 1.00]],
    sky: [[1.00, 0.95, 0.84], [0.66, 0.90, 0.94], [0.37, 0.72, 0.92]],
    clouds: [[1.00, 0.98, 0.94], [0.79, 0.86, 0.95]],
    fizz: 0, terraces: 0, beams: 1, stands: FIRST.tide.stands,
    weed: [[0.36, 0.84, 0.52], [0.62, 0.92, 0.28]],
    juices: [[1.0, 0.34, 0.42], [1.0, 0.66, 0.16], [1.0, 0.90, 0.24], [0.52, 0.88, 0.30], [0.36, 0.62, 1.0], [0.78, 0.45, 0.98]],
  },
});
