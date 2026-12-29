import { gummy } from "./gummy.ts";
import { bottle } from "./bottle.ts";
import { carp } from "./carp.ts";
import { corsair } from "./corsair.ts";
import { eel } from "./eel.ts";
import { lochie } from "./lochie.ts";
import { parasol } from "./parasol.ts";
import { pearl } from "./pearl.ts";
import { ring } from "./ring.ts";
import { shark } from "./shark.ts";
import { silver } from "./silver.ts";
import { star } from "./star.ts";
import { whale } from "./whale.ts";
import type { Kind } from "./shapes.ts";

/** Whoever one meets in the first two levels, but not in the first place: they are fetched together right after the start. */
export const POOL = {
  gummy: { make: gummy, tall: 0.94, shows: 0.30, heart: [0.36, 0, 0.30] },
  shark: { make: shark, tall: 0.66, shows: 0.34, heart: [0.40, -0.02, 0.24] },
  whale: { make: whale, tall: 0.67, shows: 0.22, heart: [0.42, 0, 0.30] },
  corsair: { make: corsair, tall: 0.60, shows: 0.34, heart: [0.36, -0.02, 0.20] },
  eel: { make: eel, tall: 0.36, shows: 0.30, isWavy: true },
  pearl: { make: pearl, tall: 2.0, shows: 0.30 },
  ring: { make: ring, tall: 1.96, shows: 0.34 },
  bottle: { make: bottle, tall: 0.92, shows: 0.34, heart: [0.35, 0, 0.32] },
  parasol: { make: parasol, tall: 1.34, shows: 0.30 },
  star: { make: star, tall: 1.8, shows: 0.22 },
  lochie: { make: lochie, tall: 0.52, shows: 0.24, heart: [-0.10, 0, 0.20] },
  carp: { make: carp, tall: 0.75, shows: 0.24, keeps: 0.85, light: [0.62, 0.30, 0.04], heart: [0.34, 0, 0.26] },
  silver: { make: silver, tall: 0.48, shows: 0.24 },
} satisfies Record<string, Kind>;
