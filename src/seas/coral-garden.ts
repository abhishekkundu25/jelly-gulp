import type { Scale, Sea } from "../contract.ts";
import { great } from "./great.ts";
import { LANDS } from "./lands.ts";

/** Nothing but what the looks of its places name stands here: corals, and roofs with room for the small below them (lands.ts, solids.ts). */
const BARE = { weed: 0, blades: 2, high: 0.5, near: 0, stones: 0, rocks: 0, pairs: 0, corals: 0 } as const;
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
      ground: BARE,
    },
    {
      id: "old reef", from: 1.35, least: 1.35, tall: 34, fears: "barracuda", shadow: "seahorse", rests: 75, hunters: 1, meets: 20, calm: 2, feeds: 0.62,
      lives: [
        { kind: "barracuda", sizes: [2.4, 2.5], shoal: [1, 1], often: 2, hunts: true, half: 1.6, thick: 0.26, habit: "patrols", eats: ["corsair", "lionfish", "shark"] },
      ],
      ground: BARE,
      look: LANDS.reef,
    },
  ],
  scale: SCALE,
  giant: { kind: "seahorse", name: "seahorse", way: "From below", width: great(SCALE), half: 0.95, stands: 1.36 },
  look: LANDS.coral,
});
