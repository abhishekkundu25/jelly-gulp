import type { Wish } from "../contract.ts";
import { clamp, ease } from "../core.ts";
import { quick } from "./numbers.ts";
import { SWIM, turn } from "./swim.ts";

/** Out of the water like a dolphin. Lengths in your widths, seconds. */
export const LEAP = {
  /** How hard one falls. */
  falls: 25,
  /** Whoever comes up faster than this shoots out, by so much faster, but never faster than `most`. Slower ones stay below. */
  from: 3.4, more: 1.85, most: 13,
  /** So many seconds before that the view knows, and goes ahead to where one will be highest. */
  known: 0.5,
  /** One always goes on ahead, at least so fast, and the hand still draws one a little that way. */
  ahead: 2.6, steers: 0.7,
  /** So much of its speed is left when it falls back in. */
  dives: 0.62,
} as const;
type Leaps = Parameters<typeof turn>[0];

/** Whether it is out of the water. */
export const isOut = (one: { readonly y: number }, tall: number): boolean => one.y > tall;

/** How high whoever shoots up just now will come, or 0. */
export function peak(one: Leaps, tall: number): number {
  const { width: w, y, vy } = one;
  if (vy <= 0) return 0;
  if (y > tall) return y + vy ** 2 / (2 * LEAP.falls * w);
  return vy > LEAP.from * w && y + LEAP.known * vy > tall ? tall + Math.min(LEAP.more * vy, LEAP.most * w) ** 2 / (2 * LEAP.falls * w) : 0;
}
/** One step in the air instead of `swim`. Gives the speed with which it fell in, or 0 as long as it flies. */
export function fly(one: Leaps, wish: Wish | null, tall: number, dt: number): number {
  const { width: w, side } = one, toX = Math.max(LEAP.ahead * w, side * (wish?.x ?? 0) * SWIM.fast * quick(w)) * side;
  one.vx += (toX - one.vx) * ease(dt, LEAP.steers), one.vy -= LEAP.falls * w * dt;
  one.x += one.vx * dt, one.y += one.vy * dt, turn(one, dt);
  if (one.y > tall) return 0;
  const speed = -one.vy;
  one.vy *= LEAP.dives;
  return speed;
}

/** At the surface, after a step in the water: does it shoot out? Otherwise it stays just below. Gives its speed as it leaps, or 0. */
export function breaches(one: Leaps, tall: number): number {
  if (one.y <= tall) return 0;
  if (one.vy > LEAP.from * one.width) return (one.vy = clamp(one.vy * LEAP.more, 0, LEAP.most * one.width));
  one.y = tall, one.vy = Math.min(0, one.vy) * 0.8;
  return 0;
}
