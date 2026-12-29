import type { Creature, Wish } from "../contract.ts";
import { clamp, ease, wrap } from "../core.ts";
import { PACE } from "./numbers.ts";

/** How you swim. Lengths in your own widths, seconds. */
export const SWIM = {
  /** Widths a second with a whole wish, and how much more a rush gives. */
  fast: 7.2 * PACE, rush: 1.4,
  /** A flick of the hand may ask for so much more for a moment. */
  flick: 1.35,
  /** Seconds until it has taken up what is wished, longer when that goes against where it swims, and until it has glided out. */
  takes: 0.13, turns: 0.21, glides: 0.7,
  /** The head goes round to where it swims, at most so quickly. */
  round: 0.07, most: 13,
  /** Slower than this it levels out again. */
  level: 1.0 * PACE, levels: 0.6,
  /** When so much of its way goes to the other side it turns round, and what one sees of that takes about so many seconds. */
  flips: 0.26, rolls: 0.10,
} as const;

type Swims = { -readonly [K in "x" | "y" | "heading" | "roll" | "speed" | "bend" | "width"]: Creature[K] } & { vx: number; vy: number };

/** Its head goes to where it swims, its body bends into the turn, and its back stays up. */
export function turn(one: Swims, dt: number, round = SWIM.round as number, most = SWIM.most as number): void {
  const speed = Math.hypot(one.vx, one.vy);
  // To the other side it flips round sideways, at once, and never goes over its head.
  if (speed > SWIM.level * one.width && one.vx * Math.cos(one.heading) < 0 && Math.abs(one.vx) > SWIM.flips * speed) one.heading = wrap(Math.PI - one.heading);
  const before = one.heading;
  if (speed > SWIM.level * one.width) {
    const off = wrap(Math.atan2(one.vy, one.vx) - one.heading);
    one.heading = wrap(one.heading + clamp(off * ease(dt, round), -most * dt, most * dt));
  } else {
    // At rest it hangs level, looking to the side that it came from.
    const level = Math.cos(one.heading) >= 0 ? 0 : Math.PI;
    one.heading = wrap(one.heading + wrap(level - one.heading) * ease(dt, SWIM.levels));
  }
  one.speed = speed;
  one.bend += (wrap(one.heading - before) / dt - one.bend) * ease(dt, 0.05);
  const side = Math.cos(one.heading), up = Math.abs(side) < 0.18 ? Math.sign(one.roll) || 1 : Math.sign(side);
  one.roll += (up - one.roll) * ease(dt, SWIM.rolls);
}

/** Moves you as somebody wishes. */
export function swim(you: Swims, wish: Wish | null, dt: number, faster = 1): void {
  const fast = SWIM.fast * you.width * faster;
  if (wish) {
    const far = Math.hypot(wish.x, wish.y), most = far > SWIM.flick ? (fast * SWIM.flick) / far : fast, toX = wish.x * most, toY = wish.y * most;
    const isAgainst = toX * you.vx + toY * you.vy < 0, part = ease(dt, isAgainst ? SWIM.turns : SWIM.takes);
    you.vx += (toX - you.vx) * part, you.vy += (toY - you.vy) * part;
  } else {
    const part = ease(dt, SWIM.glides);
    you.vx -= you.vx * part, you.vy -= you.vy * part;
  }
  you.x += you.vx * dt, you.y += you.vy * dt;
  turn(you, dt);
}
