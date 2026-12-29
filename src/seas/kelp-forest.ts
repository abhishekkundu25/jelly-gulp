import type { Scale, Sea } from "../contract.ts";
import { great } from "./great.ts";
import { LANDS } from "./lands.ts";

const SCALE: Scale = { start: 0.09, end: 0.1674, grows: 1.95 };
/**
 * The edge of a wood of kelp, then its dark middle. Between the stems one is out of sight as long as one is calm, and so is whoever waits there. The lionfish,
 * the corsair and the carp are food here, the barracuda from its middle on, and seahorses stand about (hands-on.ts). Its own are the cloak, a leaf fish that
 * unfolds its fins, and the leopard. Rough: numbers not yet played.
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
        { kind: "leopard", sizes: [2.4, 2.5], shoal: [1, 1], often: 2, hunts: true, half: 1.6, thick: 0.29, habit: "patrols", eats: ["corsair", "lionfish", "cloak"] },
      ],
      ground: { weed: 0.3, blades: 6, high: 0.6, near: 0.1, stones: 0.3, rocks: 0.3, pairs: 0, corals: 0, groves: 1 },
      look: LANDS.kelpwood,
    },
  ],
  scale: SCALE,
  giant: { kind: "turtle", name: "turtle", way: "From behind", width: great(SCALE), half: 1.05 },
  look: LANDS.kelp,
});
