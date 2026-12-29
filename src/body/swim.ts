import { clamp, wrap } from "./math.ts";

// How something swims that somebody steers: pure numbers, for the rules. All lengths count in widths of the one that swims.

export const SWIM = {
  /** Widths a second at full speed, and how soon it gets there and comes to rest, in seconds. */
  fast: 5.2, starts: 0.20, rests: 0.75,
  /** It turns like something on a spring: swings a second, and how much of that is lost. And never quicker than this, in radians a second. */
  turns: 2.1, damps: 1.0, quickest: 9,
  /** So long it drifts on sideways. */
  drifts: 0.26,
  /** A flick: when the wish grows by so much within a moment, it shoots off so many times as fast, and that dies down in so many seconds. */
  flick: 0.55, bursts: 1.0, dies: 0.38,
  /** A hand trembles: a wish this small is none, and this quick a change is smoothed, in seconds. */
  calm: 0.06, steadies: 0.05,
} as const;

export interface Swimmer {
  x: number; y: number; vx: number; vy: number;
  heading: number; turn: number;
  /** Half of the height of the body times two: its width. */
  width: number;
  /** What was wished, smoothed, and how much of a burst is left. */
  wishX: number; wishY: number; slowX: number; slowY: number; burst: number;
}
export const swimmer = (x: number, y: number, width: number, heading = 0): Swimmer => ({ x, y, vx: 0, vy: 0, heading, turn: 0, width, wishX: 0, wishY: 0, slowX: 0, slowY: 0, burst: 0 });

/** One step. `wish` is where to, as long as it is urgent: 0 to 1. */
export function swim(one: Swimmer, wishX: number, wishY: number, dt: number, quick = 1): void {
  const { width } = one, soon = 1 - Math.exp(-dt / SWIM.steadies), late = 1 - Math.exp(-dt / 0.22);
  one.wishX += (wishX - one.wishX) * soon, one.wishY += (wishY - one.wishY) * soon;
  one.slowX += (one.wishX - one.slowX) * late, one.slowY += (one.wishY - one.slowY) * late;
  const wants = Math.hypot(one.wishX, one.wishY), jumps = Math.hypot(one.wishX - one.slowX, one.wishY - one.slowY), isAwake = wants > SWIM.calm;
  if (jumps > SWIM.flick && wants > 0.5) one.burst = Math.max(one.burst, clamp((jumps - SWIM.flick) / 0.3));
  one.burst *= Math.exp(-dt / SWIM.dies);
  // Where it looks. Small wishes turn it softly, so a hand at rest does not make it nod.
  // When nobody wants anything it comes level again.
  const w = 2 * Math.PI * SWIM.turns, level = wrap((Math.cos(one.heading) < 0 ? Math.PI : 0) - one.heading), off = isAwake ? wrap(Math.atan2(one.wishY, one.wishX) - one.heading) : level, firm = isAwake ? clamp((wants - SWIM.calm) / 0.35) : 0.05;
  one.turn += (w * w * clamp(off, -1.9, 1.9) * firm - 2 * SWIM.damps * w * one.turn) * dt;
  one.turn = clamp(one.turn, -SWIM.quickest, SWIM.quickest), one.heading = wrap(one.heading + one.turn * dt);
  // It pushes itself along where it looks, and what it had sideways dies in the water.
  const cos = Math.cos(one.heading), sin = Math.sin(one.heading), along = one.vx * cos + one.vy * sin, aside = one.vy * cos - one.vx * sin;
  const facing = 0.25 + 0.75 * clamp(1.15 * Math.cos(off)), goal = isAwake ? wants * SWIM.fast * quick * width * (1 + SWIM.bursts * one.burst) * facing : 0;
  const next = along + (goal - along) * (1 - Math.exp(-dt / (goal > along ? SWIM.starts : SWIM.rests))), left = aside * Math.exp(-dt / SWIM.drifts);
  one.vx = next * cos - left * sin, one.vy = next * sin + left * cos;
  one.x += one.vx * dt, one.y += one.vy * dt;
}
