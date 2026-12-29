import type { Scale, Sea } from "../contract.ts";
import { great } from "./great.ts";

const SCALE: Scale = { start: 0.09, end: 0.1674, grows: 1.95 };
/**
 * A lagoon, then an old reef. The silver ones, the sharks, the parasols, the corsair and the carp of the Tide Pool are here too, as large as they were (hands-on.ts).
 * Its own are the lionfish, that spreads its fins when it hunts, the barracuda, and the stars.
 */
export const coralGarden = (seed: number): Sea => ({
  id: "coral-garden", name: "Coral Garden", seed,
  places: [
    {
      id: "lagoon", from: 0, least: 0.9, tall: 14, fears: "lionfish", shadow: "seahorse", rests: 40, hunters: 1, calm: 0.9, feeds: 0.47,
      lives: [
        { kind: "star", sizes: [0.62, 0.68], shoal: [2, 4], often: 2, flees: 0.2, habit: "drifts" },
        { kind: "lionfish", sizes: [1.07, 1.12], shoal: [1, 1], often: 2, hunts: true, habit: "lurks", eats: ["silver"], blows: 1.5, half: 0.85, later: { shoal: [2, 3] } },
      ],
      ground: { weed: 0.6, blades: 6, high: 0.5, near: 0.1, stones: 0.5, rocks: 0.3, pairs: 0, corals: 0.9, tables: 0.9, room: 1.45 },
    },
    {
      id: "old reef", from: 1.35, least: 1.35, tall: 34, fears: "barracuda", shadow: "seahorse", rests: 75, hunters: 1, meets: 20, calm: 2, feeds: 0.62,
      lives: [
        { kind: "barracuda", sizes: [2.4, 2.5], shoal: [1, 1], often: 2, hunts: true, half: 1.6, habit: "patrols", eats: ["corsair", "lionfish", "shark"] },
      ],
      ground: { weed: 0.4, blades: 6, high: 0.8, near: 0.1, stones: 0.7, rocks: 0.6, pairs: 0.5, corals: 0.7, tables: 1, room: 1.7 },
      look: { water: [[0.98, 0.80, 0.80], [0.86, 0.46, 0.60], [0.42, 0.20, 0.48]] },
    },
  ],
  scale: SCALE,
  giant: { kind: "seahorse", name: "seahorse", way: "From below", width: great(SCALE), half: 0.95, stands: 1.36 },
  look: {
    water: [[1.0, 0.86, 0.80], [0.98, 0.60, 0.62], [0.62, 0.30, 0.55]],
    ground: [1.0, 0.80, 0.72],
    light: [1.0, 0.97, 0.86],
    hills: [[1.00, 0.54, 0.42], [1.00, 0.70, 0.48], [1.00, 0.50, 0.68], [0.77, 0.55, 1.00]],
    sky: [[1.00, 0.95, 0.84], [0.66, 0.90, 0.94], [0.37, 0.72, 0.92]],
    clouds: [[1.00, 0.98, 0.94], [0.79, 0.86, 0.95]],
    fizz: 0, terraces: 0, beams: 1,
    weed: [[1.00, 0.60, 0.42], [1.00, 0.50, 0.66]],
    juices: [[1.0, 0.34, 0.42], [1.0, 0.66, 0.16], [1.0, 0.90, 0.24], [0.52, 0.88, 0.30], [0.36, 0.62, 1.0], [0.78, 0.45, 0.98]],
  },
});
