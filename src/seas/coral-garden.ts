import type { Scale, Sea } from "../contract.ts";
import { great } from "./great.ts";
import { whole } from "./whole.ts";

const SCALE: Scale = { start: 0.07, end: 0.20, grows: 3.3 };
/** Warm water at noon. The silver ones, the sharks, the corsair and the carp of the Tide Pool are here too, as large as they were (hands-on.ts). Its own are the stars and the crocodile. */
export const coralGarden = (seed: number): Sea => ({
  id: "coral-garden", name: "Coral Garden", seed,
  places: whole(60, [
    { kind: "star", sizes: [1.12, 1.24], shoal: [1, 3], often: 2, flees: 0.2, habit: "drifts" },
    { kind: "croc", sizes: [2.9, 3.1], shoal: [1, 1], often: 2, hunts: true, half: 2.3, habit: "patrols", eats: ["corsair", "star"] },
  ], "lochie", "croc"),
  scale: SCALE,
  giant: { kind: "lochie", name: "lake monster", width: great(SCALE) },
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
