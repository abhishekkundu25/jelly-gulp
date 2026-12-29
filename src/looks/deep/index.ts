import type { Kind } from "../shapes.ts";
import { blue } from "./blue.ts";
import { kraken } from "./kraken.ts";
import { serpent } from "./serpent.ts";
import { ship } from "./ship.ts";
import { squid } from "./squid.ts";
import { submarine } from "./submarine.ts";

/** Everybody of the Great Deep. */
export const DEEP = {
  blue: { make: blue, tall: 0.48, shows: 0.26 }, ship: { make: ship, tall: 0.67, shows: 0.30 }, submarine: { make: submarine, tall: 0.68, shows: 0.34, heart: [0.3, -0.05, 0.2] },
  squid: { make: squid, tall: 0.50, shows: 0.30, heart: [0.55, 0, 0.12] }, serpent: { make: serpent, tall: 0.58, shows: 0.24, isWavy: true, heart: [0.35, -0.1, 0.12] }, kraken: { make: kraken, tall: 1.12, shows: 0.30, heart: [0.45, 0.02, 0.28] },
} satisfies Record<string, Kind>;
