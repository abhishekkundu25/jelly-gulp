import type { Sea } from "../contract.ts";
import { handsOn } from "./hands-on.ts";
import { SOLIDS } from "./solids.ts";
import { tidePool } from "./tide-pool.ts";

/** By hand, in the order in which they come. No one comes round again before the last one is won. The first is there at once, all others and what comes after the end with `loadSeas`. */
export const SEAS: ((seed: number) => Sea)[] = [tidePool];
/** So many there are when all have come. */
export const ALL = 12;
let rest: typeof import("./later.ts") | null = null;
export async function loadSeas(): Promise<void> { const all = await import("./later.ts"); if (!rest) (rest = all), Object.assign(SOLIDS, all.BARS), SEAS.push(all.coralGarden, all.kelpForest, ...all.LEVELS); }
/** After the last level: an evening with nobody who hunts. */
export const evening = (seed: number): Sea => rest!.evening(seed);
/** So many of them are finished. After the last one the run rests, and goes on as soon as there is more. */
export const OPEN = 12;

/** Each sea begins with whoever lived at the end of the one before. */
const all = new Map<string, Sea>();
/** The sea that comes as the so many-th of a run. */
export function seaOf(depth: number, seed: number): Sea {
  const name = `${depth} ${seed}`;
  let sea = all.get(name);
  if (!sea) all.set(name, (sea = handsOn(depth < ALL ? SEAS[depth]!(seed + 7919 * depth) : /* All but the first and the last come round again after that. */ rest!.roundOf(SEAS.slice(1, -1), depth - ALL, seed), depth && depth !== ALL ? seaOf(depth - 1, seed) : null)));
  if (all.size > 40) all.clear();
  return sea;
}
