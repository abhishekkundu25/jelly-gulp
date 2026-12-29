import type { Scale, Sea } from "../contract.ts";
import { great } from "./great.ts";

const SCALE: Scale = { start: 0.09, end: 0.1674, grows: 1.95 };
/**
 * The edge of a wood of kelp, then its dark middle. Between the stems one is out of sight as long as one is calm, and so is whoever waits there. The lionfish,
 * the corsair and the carp are food here, the barracuda from its middle on, and seahorses stand about (hands-on.ts). Its own are the cloak, a leaf fish that
 * unfolds its fins, and the leopard. Rough: numbers and stand-ins, not yet played.
 */
export const kelpForest = (seed: number): Sea => ({
  id: "kelp-forest", name: "Kelp Forest", seed,
  places: [
    {
      id: "edge", from: 0, least: 0.9, tall: 24, fears: "cloak", shadow: "turtle", rests: 24, hunters: 1, calm: 0.9, feeds: 0.5,
      lives: [
        { kind: "shrimp", sizes: [0.52, 0.58], shoal: [4, 6], often: 3, flees: 0.6, habit: "hops" },
        { kind: "cloak", sizes: [1.07, 1.12], shoal: [1, 1], often: 2, hunts: true, habit: "lurks", eats: ["shrimp"], blows: 1.5, half: 1.2, later: { shoal: [2, 3] } },
      ],
      ground: { weed: 0.5, blades: 6, high: 0.7, near: 0.1, stones: 0.4, rocks: 0.2, pairs: 0, corals: 0, groves: 0.7 },
    },
    {
      id: "middle", from: 1.35, least: 1.35, tall: 34, fears: "leopard", shadow: "turtle", rests: 50, hunters: 1, meets: 12, calm: 1.4, feeds: 0.62,
      lives: [
        { kind: "leopard", sizes: [2.4, 2.5], shoal: [1, 1], often: 2, hunts: true, half: 1.6, habit: "patrols", eats: ["corsair", "lionfish", "cloak"] },
      ],
      ground: { weed: 0.3, blades: 6, high: 0.6, near: 0.1, stones: 0.3, rocks: 0.3, pairs: 0, corals: 0, groves: 1 },
      look: { water: [[0.62, 0.62, 0.28], [0.26, 0.34, 0.14], [0.08, 0.15, 0.08]], beams: 2.6 },
    },
  ],
  scale: SCALE,
  giant: { kind: "turtle", name: "turtle", way: "From behind", width: great(SCALE), half: 1.05 },
  look: {
    water: [[0.90, 0.80, 0.40], [0.46, 0.52, 0.18], [0.14, 0.26, 0.12]],
    ground: [0.80, 0.70, 0.46],
    light: [1.0, 0.90, 0.58],
    hills: [[0.40, 0.56, 0.24], [0.56, 0.60, 0.24], [0.30, 0.50, 0.30], [0.60, 0.50, 0.22]],
    sky: [[1.00, 0.95, 0.84], [0.66, 0.90, 0.94], [0.37, 0.72, 0.92]],
    clouds: [[1.00, 0.98, 0.94], [0.79, 0.86, 0.95]],
    fizz: 0, terraces: 0, beams: 2,
    weed: [[0.46, 0.66, 0.18], [0.70, 0.62, 0.18]],
    juices: [[1.0, 0.34, 0.42], [1.0, 0.66, 0.16], [1.0, 0.90, 0.24], [0.52, 0.88, 0.30], [0.36, 0.62, 1.0], [0.78, 0.45, 0.98]],
  },
});
