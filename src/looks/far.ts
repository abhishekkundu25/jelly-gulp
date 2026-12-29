import { bottle } from "./bottle.ts";
import { manta } from "./manta.ts";
import { narwhal } from "./narwhal.ts";
import { pearl } from "./pearl.ts";
import { ring } from "./ring.ts";
import { seahorse } from "./seahorse.ts";
import { sunfish } from "./sunfish.ts";
import { turtle } from "./turtle.ts";
import type { Kind } from "./shapes.ts";

/** Who comes later than that. It is loaded with the second sea. */
export const KINDS: Readonly<Record<string, Kind>> = {
  pearl: { make: pearl, tall: 2.0, shows: 0.30 },
  ring: { make: ring, tall: 1.96, shows: 0.34 },
  bottle: { make: bottle, tall: 0.92, shows: 0.34, heart: [0.35, 0, 0.32] },
  manta: { make: manta, tall: 1.05, shows: 0.16, keeps: 0.60, light: [0.10, 0.22, 0.55], heart: [0.36, 0, 0.14] },
  sunfish: { make: sunfish, tall: 1.20, shows: 0.26, keeps: 0.85, light: [0.42, 0.36, 0.22], heart: [0.30, 0, 0.30] },
  seahorse: { make: seahorse, tall: 1.05, shows: 0.24, stands: 1.36, keeps: 0.85, light: [0.60, 0.16, 0.24], heart: [0.12, -0.05, 0.16] },
  turtle: { make: turtle, tall: 0.95, shows: 0.26, keeps: 0.85, light: [0.36, 0.42, 0.10], heart: [-0.08, 0.10, 0.26] },
  narwhal: { make: narwhal, tall: 0.60, shows: 0.26, keeps: 0.85, light: [0.16, 0.30, 0.46], heart: [0.40, 0, 0.18] },
};
