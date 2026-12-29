import type { Sea } from "../contract.ts";
import { coralGarden } from "./coral-garden.ts";
import { handsOn } from "./hands-on.ts";
import { kelpForest } from "./kelp-forest.ts";
import { LEVELS } from "./levels.ts";
import { tidePool } from "./tide-pool.ts";

/** By hand, in the order in which they come. No one comes round again before the last one is won. */
export const SEAS: readonly ((seed: number) => Sea)[] = [tidePool, coralGarden, kelpForest, ...LEVELS];
/** So many of them are finished. After the last one the run rests, and goes on as soon as there is more. */
export const OPEN = 6;

/** Each sea begins with whoever lived at the end of the one before. */
const all = new Map<string, Sea>();
/** The sea that comes as the so many-th of a run. */
export function seaOf(depth: number, seed: number): Sea {
  const name = `${depth} ${seed}`;
  let sea = all.get(name);
  if (!sea) all.set(name, (sea = handsOn(SEAS[depth % SEAS.length]!(seed + 7919 * depth), depth ? seaOf(depth - 1, seed) : null)));
  if (all.size > 40) all.clear();
  return sea;
}
