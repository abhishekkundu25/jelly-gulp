import type { Sea } from "../contract.ts";
import { coralGarden } from "./coral-garden.ts";
import { tidePool } from "./tide-pool.ts";

/** By hand, in the order in which they come. */
export const SEAS: readonly ((seed: number) => Sea)[] = [tidePool, coralGarden];

/** The sea that comes as the so many-th of a run. */
export const seaOf = (depth: number, seed: number): Sea => SEAS[depth % SEAS.length]!(seed + 7919 * depth);
