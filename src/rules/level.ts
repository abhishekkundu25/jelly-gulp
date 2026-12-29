import { clamp, ease } from "../core.ts";
import { hard, LEVEL } from "./numbers.ts";
import type { World } from "./world.ts";

/** How hard it is just now. It rises with your size and from sea to sea, and follows how you are doing: a little up for whatever goes well, down when it does not, never back to the beginning. */
export function createLevel(world: World) {
  /** What the hand adds, what it is on its way to, and the most that it has been hard in this run. */
  let now = 0, goal = 0, most = 0;
  return {
    get hand() { return goal; },
    begin(hand = 0): void { now = goal = hand, most = 0, world.much = 0; },
    /** Something went well or badly. */
    learns(by: number): void { goal = clamp(goal + by, LEVEL.least, LEVEL.most); },
    step(dt: number): void {
      const { truth: { depth, sea }, you } = world, base = hard(depth, you.full, sea.giant.width);
      goal = Math.min(LEVEL.most, goal + LEVEL.creeps * dt), now += (goal - now) * ease(dt, LEVEL.takes);
      world.much = clamp(base + now, Math.max(LEVEL.keeps * most, LEVEL.floor * depth), LEVEL.end), most = Math.max(most, world.much);
    },
  };
}
export type Level = ReturnType<typeof createLevel>;
