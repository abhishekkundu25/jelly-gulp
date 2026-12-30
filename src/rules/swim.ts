import type { Creature, Wish } from "../contract.ts";
import { clamp, ease, smooth, wrap } from "../core.ts";
import { HALF, quick } from "./numbers.ts";

/** How you swim. Lengths in your own widths, seconds. */
export const SWIM = {
  /** Widths a second with a whole wish, and how much more a rush gives. */
  fast: 7.2, rush: 1.4,
  /** A flick of the hand may ask for so much more for a moment. */
  flick: 1.35,
  /** Seconds until it has taken up what is wished, longer when that goes against where it swims, and until it has glided out. */
  takes: 0.13, turns: 0.21, glides: 0.7,
  /** The head goes round to where it swims, at most so quickly. */
  round: 0.07, most: 13,
  /** Slower than this it levels out again. */
  level: 1.0, levels: 0.6,
  /**
   * When so much of its way goes to the other side it turns round, past whoever looks. That is one movement of so many seconds: once begun it goes through,
   * and the next one begins no sooner than `again` after it began.
   */
  sides: 0.26, through: 0.38, again: 0.62,
  /** Yours begins as you brake: it goes by where the hand has you so many seconds later. And the next one may begin as soon as the last is through. */
  leads: 0.15, yours: 0.40,
  /** Its nose goes up and down as softly, and never more quickly than so many radians a second. */
  tips: 0.09, tipsMost: 7,
} as const;

/**
 * The larger somebody is, the heavier: all turning takes so many times as long as for you when you are small. That is the one rule for everybody, nobody passes
 * numbers of their own. How large somebody is goes by how wide and how long it is. Nobody is as light as you, but you too get heavier as you grow.
 */
export const HEAVY = { /** As wide as this one is light, and so light at least. */ light: 0.6, least: 1.4, grows: 0.5, you: 0.42, /** So softly a heavy one begins and ends to tip its nose, for each time that it is heavier. */ softly: 0.06 } as const;
/** `half`: how far it reaches from its middle to its tail, in its widths. */
export const heavyOf = (width: number, half = HALF): number => Math.max(HEAVY.least, ((width / HEAVY.light) * Math.sqrt(half / HALF)) ** HEAVY.grows);

type Swims = { -readonly [K in "x" | "y" | "heading" | "pitch" | "roll" | "speed" | "bend" | "width"]: Creature[K] } & { vx: number; vy: number; /** To which side it looks or is turning, 1 or -1, and seconds since that began. */ side: number; turning: number; /** How heavy it is, see HEAVY, and how fast its nose goes up just now. */ heavy: number; tipping: number };

/** How it lies: its nose goes towards `x`, `y`, and to the other side it turns in one soft movement. Without a way it hangs level. */
export function lies(one: Swims, x: number, y: number, dt: number, soonX = x, soonY = y, again: number = SWIM.again): void {
  const far = Math.hypot(x, y), before = one.pitch, { heavy } = one;
  one.turning += dt;
  const soon = Math.hypot(soonX, soonY);
  if (soon > 1e-6) {
    const side = Math.abs(soonX) > SWIM.sides * soon ? Math.sign(soonX) : one.side;
    if (side !== one.side && one.turning > again * heavy) (one.side = side), (one.turning = 0);
  }
  const to = far > 1e-6 ? Math.asin(clamp(y / far, -0.98, 0.98)) : 0;
  const wanted = clamp(((to - one.pitch) * ease(dt, far > 1e-6 ? SWIM.tips * heavy : SWIM.levels)) / dt, -SWIM.tipsMost / heavy, SWIM.tipsMost / heavy);
  one.tipping += (wanted - one.tipping) * ease(dt, HEAVY.softly * (heavy - 1) + 1e-6), one.pitch += one.tipping * dt;
  one.roll = -one.side * Math.cos(Math.PI * smooth(0, SWIM.through * heavy, one.turning));
  one.bend += ((one.side * (one.pitch - before)) / dt - one.bend) * ease(dt, 0.16);
}

/** Its head goes to where it swims, softly. What one sees of that is how it lies. */
export function turn(one: Swims, dt: number, soon?: readonly [x: number, y: number]): void {
  const speed = Math.hypot(one.vx, one.vy), isMoving = speed > SWIM.level * quick(one.width), most = SWIM.most / one.heavy;
  if (isMoving) {
    const off = wrap(Math.atan2(one.vy, one.vx) - one.heading);
    one.heading = wrap(one.heading + clamp(off * ease(dt, SWIM.round * one.heavy), -most * dt, most * dt));
  } else {
    // At rest it hangs level, looking to the side that it came from.
    const level = Math.cos(one.heading) >= 0 ? 0 : Math.PI;
    one.heading = wrap(one.heading + wrap(level - one.heading) * ease(dt, SWIM.levels));
  }
  one.speed = speed;
  if (!soon) return lies(one, isMoving ? one.vx : 0, isMoving ? one.vy : 0, dt);
  const isGoing = Math.hypot(...soon) > SWIM.level * quick(one.width);
  lies(one, isMoving ? one.vx : 0, isMoving ? one.vy : 0, dt, isGoing ? soon[0] : 0, isGoing ? soon[1] : 0, SWIM.yours);
}

/** Turns the head to a way, wherever it swims to. */
export function face(one: Swims, angle: number, dt: number, most = SWIM.most / one.heavy): void {
  one.heading = wrap(one.heading + clamp(wrap(angle - one.heading) * ease(dt, SWIM.round * one.heavy), -most * dt, most * dt)), one.speed = Math.hypot(one.vx, one.vy);
  lies(one, Math.cos(one.heading), Math.sin(one.heading), dt);
}

/** Somebody who stands: it glides to any side with its nose up as far as `stands`, and only turns round. For whoever comes from below it points up. `looks`: the side that it turns to, when that is not the one it glides to. */
export function upright(one: Swims, stands: number, dt: number, looks = 0): void {
  const was = one.pitch, side = looks || (Math.abs(one.vx) > 0.3 ? Math.sign(one.vx) : one.side);
  one.turning -= dt, lies(one, side, 0, dt), one.pitch = was + (stands - was) * ease(dt, 0.4), one.tipping = one.bend = 0, one.heading = one.side > 0 ? one.pitch : Math.PI - one.pitch;
}

/** Moves you as somebody wishes. */
export function swim(you: Swims, wish: Wish | null, dt: number, faster = 1): void {
  const fast = SWIM.fast * quick(you.width) * faster;
  you.heavy = Math.max(1, you.width) ** HEAVY.you;
  let soonX = you.vx, soonY = you.vy;
  if (wish) {
    const far = Math.hypot(wish.x, wish.y), most = far > SWIM.flick ? (fast * SWIM.flick) / far : fast, toX = wish.x * most, toY = wish.y * most;
    const isAgainst = toX * you.vx + toY * you.vy < 0, part = ease(dt, (isAgainst ? SWIM.turns : SWIM.takes) * you.heavy);
    you.vx += (toX - you.vx) * part, you.vy += (toY - you.vy) * part;
    const later = Math.exp(-SWIM.leads / (isAgainst ? SWIM.turns : SWIM.takes));
    soonX = toX + (you.vx - toX) * later, soonY = toY + (you.vy - toY) * later;
  } else {
    const part = ease(dt, SWIM.glides);
    you.vx -= you.vx * part, you.vy -= you.vy * part;
  }
  you.x += you.vx * dt, you.y += you.vy * dt;
  turn(you, dt, [soonX, soonY]);
}
