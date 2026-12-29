import type { Water } from "../contract.ts";

/** Water that stands still. */
export function createWater(): Water {
  return { flow(_x, _y, out) { out[0] = out[1] = 0; }, step() { /* Comes with the clouds of juice. */ } };
}
