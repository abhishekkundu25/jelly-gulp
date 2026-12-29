import type { Scale, Sea } from "../contract.ts";
import { great } from "./great.ts";
import { whole } from "./whole.ts";

const SCALE: Scale = { start: 0.07, end: 0.20, grows: 3.3 };
/** Raspberry soda in the last light of the day. Bubbles rise in strings, and whoever leaps out of it sees a sky of candy floss. */
export const sodaSprings = (seed: number): Sea => ({
  id: "soda-springs", name: "Soda Springs", seed, springs: { apart: 17, jets: 0.45 },
  places: whole(115, [
    { kind: "pearl", sizes: [0.05, 1.6], shoal: [6, 9], often: 5, flees: 0.2 },
    { kind: "ring", sizes: [0.3, 4], shoal: [3, 6], often: 3, flees: 0.35 },
    { kind: "star", sizes: [0.4, 6], shoal: [2, 4], often: 2.5, flees: 0.3 },
    { kind: "bottle", sizes: [0.6, 12], shoal: [3, 5], often: 3, flees: 0.6 },
    { kind: "parasol", sizes: [0.6, 12], shoal: [1, 3], often: 2, flees: 0.4 },
    { kind: "croc", sizes: [1.2, 16], shoal: [1, 1], often: 1, hunts: true },
  ], "lochie", "croc"),
  scale: SCALE,
  giant: { kind: "lochie", name: "lake monster", way: "From behind", width: great(SCALE) },
  look: {
    water: [[1.00, 0.77, 0.64], [0.93, 0.50, 0.62], [0.48, 0.24, 0.57]],
    ground: [1.00, 0.94, 0.77],
    light: [1.00, 0.91, 0.78],
    hills: [[1.00, 0.62, 0.76], [1.00, 0.85, 0.63], [0.78, 0.61, 1.00], [1.00, 0.54, 0.61]],
    sky: [[1.00, 0.82, 0.54], [1.00, 0.62, 0.69], [0.49, 0.44, 0.82]],
    clouds: [[1.00, 0.90, 0.82], [0.78, 0.56, 0.82]],
    fizz: 1, terraces: 1, beams: 1,
    weed: [[0.73, 0.55, 1.00], [1.00, 0.50, 0.65]],
    juices: [[1.0, 0.26, 0.36], [1.0, 0.62, 0.14], [1.0, 0.92, 0.22], [0.50, 0.92, 0.32], [0.34, 0.68, 1.0], [0.70, 0.42, 1.0]],
  },
});
