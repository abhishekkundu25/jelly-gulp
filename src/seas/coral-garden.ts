import type { Sea } from "../contract.ts";
import { LANDS } from "./lands.ts";
import { whole } from "./whole.ts";

/** Nothing but the corals of its look stands here (lands.ts). */
const BARE = { weed: 0, blades: 2, high: 0.5, near: 0, stones: 0, rocks: 0, pairs: 0, corals: 0 } as const;
/** Warm water at noon. The silver ones, the sharks, the corsair and the carp of the Tide Pool are here too, as large as they were (hands-on.ts). Its own are the stars and the crocodile. */
export const coralGarden = (seed: number): Sea => ({
  id: "coral-garden", name: "Coral Garden", seed,
  places: whole(60, [
    { kind: "star", sizes: [1.12, 1.24], shoal: [1, 3], often: 2, flees: 0.2, habit: "drifts" },
    { kind: "croc", sizes: [2.9, 3.1], shoal: [1, 1], often: 2, hunts: true, half: 2.3, habit: "patrols", eats: ["corsair", "star"] },
  ], "lochie", "croc").map((place) => ({ ...place, ground: BARE })),
  giant: { kind: "lochie", name: "lake monster", width: 5 },
  look: LANDS.coral,
});
