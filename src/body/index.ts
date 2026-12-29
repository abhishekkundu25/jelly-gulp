import type { Bodies } from "../contract.ts";

/** Nobody is solved yet: all creatures bend by themselves. */
export function createBodies(): Bodies {
  return { solved: new Map(), step() { /* Comes with the solver. */ } };
}
