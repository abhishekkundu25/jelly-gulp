import type { Rules, Wish } from "../src/contract.ts";

/** A hand of code: what it wishes now. It presses by itself. */
export type HandOf = (rules: Rules, dt: number) => Wish | null;

/** Swims to the nearest that fits. */
const middle = (): HandOf => ({ truth, press }) => {
  if (truth.phase === "waiting") press();
  const { you, creatures } = truth;
  let best: (typeof creatures)[number] | null = null, least = Infinity;
  for (const one of creatures) if (!one.heldBy && one.fit === "food") { const far = Math.hypot(one.x - you.x, one.y - you.y); if (far < least) (least = far), (best = one); }
  if (!best) return null;
  return { x: (best.x - you.x) / least, y: (best.y - you.y) / least };
};
export const HANDS: Readonly<Record<string, (seed: number) => HandOf>> = { middle };
