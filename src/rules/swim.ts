import type { Creature, Wish } from "../contract.ts";
import { clamp, ease, smooth, wrap } from "../core.ts";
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
  /**
   * When so much of its way goes to the other side it turns round, past whoever looks. That is one movement of so many seconds: once begun it goes through,
   * and the next one begins no sooner than `again` after it began.
   */
  sides: 0.26, through: 0.38, again: 0.62,
  /** Its nose goes up and down as softly, and never more quickly than so many radians a second. */
  tips: 0.09, tipsMost: 7,
} as const;

type Swims = { -readonly [K in "x" | "y" | "heading" | "pitch" | "roll" | "speed" | "bend" | "width"]: Creature[K] } & { vx: number; vy: number; /** To which side it looks or is turning, 1 or -1, and seconds since that began. */ side: number; turning: number };

/** How it lies: its nose goes towards `x`, `y`, and to the other side it turns in one soft movement. Without a way it hangs level. */
export function lies(one: Swims, x: number, y: number, dt: number, most = SWIM.tipsMost as number): void {
  const far = Math.hypot(x, y), before = one.pitch;
  one.turning += dt;
  if (far > 1e-6) {
    const side = Math.abs(x) > SWIM.sides * far ? Math.sign(x) : one.side;
    if (side !== one.side && one.turning > SWIM.again) (one.side = side), (one.turning = 0);
  }
  const to = far > 1e-6 ? Math.asin(clamp(y / far, -0.98, 0.98)) : 0;
  one.pitch += clamp((to - one.pitch) * ease(dt, far > 1e-6 ? SWIM.tips : SWIM.levels), -most * dt, most * dt);
  one.roll = -one.side * Math.cos(Math.PI * smooth(0, SWIM.through, one.turning));
  one.bend += ((one.side * (one.pitch - before)) / dt - one.bend) * ease(dt, 0.05);
}

/** Its head goes to where it swims, softly. What one sees of that is how it lies. */
export function turn(one: Swims, dt: number, round = SWIM.round as number, most = SWIM.most as number): void {
  const speed = Math.hypot(one.vx, one.vy), isMoving = speed > SWIM.level * one.width;
  if (isMoving) {
    const off = wrap(Math.atan2(one.vy, one.vx) - one.heading);
    one.heading = wrap(one.heading + clamp(off * ease(dt, round), -most * dt, most * dt));
  } else {
    // At rest it hangs level, looking to the side that it came from.
    const level = Math.cos(one.heading) >= 0 ? 0 : Math.PI;
    one.heading = wrap(one.heading + wrap(level - one.heading) * ease(dt, SWIM.levels));
  }
  one.speed = speed;
  lies(one, isMoving ? one.vx : 0, isMoving ? one.vy : 0, dt, Math.min(most, SWIM.tipsMost));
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
