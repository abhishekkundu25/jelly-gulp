import { carp } from "./carp.ts";
import { corsair } from "./corsair.ts";
import { croc } from "./croc.ts";
import { eel } from "./eel.ts";
import { lochie } from "./lochie.ts";
import { parasol } from "./parasol.ts";
import { shark } from "./shark.ts";
import { silver } from "./silver.ts";
import { star } from "./star.ts";
import { whale } from "./whale.ts";
import type { Kind } from "./shapes.ts";

/** Who comes in the first sea after its first place, and in the second one. It is loaded while one plays the first place. */
export const KINDS: Readonly<Record<string, Kind>> = {
  shark: { make: shark, tall: 0.66, shows: 0.34, heart: [0.40, -0.02, 0.24] },
  corsair: { make: corsair, tall: 0.60, shows: 0.34, heart: [0.36, -0.02, 0.20] },
  eel: { make: eel, tall: 0.36, shows: 0.30, isWavy: true },
  silver: { make: silver, tall: 0.48, shows: 0.24 },
  parasol: { make: parasol, tall: 1.34, shows: 0.30 },
  carp: { make: carp, tall: 0.75, shows: 0.24, keeps: 0.85, light: [0.62, 0.30, 0.04], heart: [0.34, 0, 0.26] },
  croc: { make: croc, tall: 0.42, shows: 0.34, heart: [0.02, 0, 0.17] },
  lochie: { make: lochie, tall: 0.52, shows: 0.24, heart: [-0.10, 0, 0.20] },
  star: { make: star, tall: 1.8, shows: 0.22 },
  whale: { make: whale, tall: 0.67, shows: 0.22, heart: [0.42, 0, 0.30] },
};
