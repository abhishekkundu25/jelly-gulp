import type { Bodies } from "../contract.ts";

/** Nobody is solved yet: all creatures bend by themselves. */
export function createBodies(): Bodies {
  return { solved: new Map(), rows: new Float32Array(0), floating: [], step() { /* Comes with the solver. */ } };
}
