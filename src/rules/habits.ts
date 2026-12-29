import { clamp, ease } from "../core.ts";
import { coverNear, groundAt } from "../seas/ground.ts";
import { CHAIN, HOPS, PEEKS, quick, SCARE } from "./numbers.ts";
import { face, SWIM, turn } from "./swim.ts";
import { between, type Swimmer, type World } from "./world.ts";

export const go = (one: Swimmer, x: number, y: number, takes: number, dt: number): void => { const part = ease(dt, takes); one.vx += (x - one.vx) * part, one.vy += (y - one.vy) * part; };

/** Whoever it is afraid of just now: where that is and how much, 0 to 1. */
export const fear = { x: 0, y: 0, much: 0, isYou: false };
export function fears(world: World, one: Swimmer): number {
  const { you, truth: { inside } } = world;
  fear.much = 0;
  if (!one.flees) return 0;
  const at = (x: number, y: number, near: number, isYou: boolean): void => { const much = clamp(1 - (Math.hypot(x - one.x, y - one.y) - near) / 2.2); if (much > fear.much) fear.x = x, fear.y = y, fear.much = much, fear.isYou = isYou; };
  if (!inside && (one.fit === "food" || one.isPast)) at(you.x, you.y, 0.8 * you.width + (one.isPast ? SCARE.past : 0), true);
  for (const other of world.creatures) if (other.prey === one.id || (other.mood === "rushes" && other.width > 1.3 * one.width)) at(other.x, other.y, 0.6 * other.width + 0.5, false);
  return fear.much;
}

/** Goes for one of those that it eats. Gives how far its mouth is open, or -1 when it does not. It takes nobody who is close to you, and only now and then gets one. */
export function chases(world: World, one: Swimmer, dt: number): number {
  const { creatures, you, random } = world, own = quick(one.width);
  let prey = one.prey ? creatures.find(({ id, heldBy }) => id === one.prey && !heldBy) : undefined;
  if (!prey) {
    one.prey = 0;
    if ((one.meal -= dt) > 0 || !one.shown || (one.mood !== "swims" && !(one.mood === "hunts" && one.habit === "lurks"))) return -1;
    let least = CHAIN.sees as number, many = 0;
    for (const other of creatures) {
      if (other.heldBy || other.isBehind || other.habit === "hangs" || !one.eats.includes(other.kind)) continue;
      const far = Math.hypot(other.x - one.x, other.y - one.y);
      if (other.shown) many += other.fit === "food" ? 1 : CHAIN.many;
      if (far < least && Math.hypot(other.x - you.x, other.y - you.y) > CHAIN.off + you.width) least = far, prey = other;
    }
    if (!prey) return (one.meal = 0.7), -1;
    one.mood = "swims", one.prey = prey.id, one.left = CHAIN.long, one.isLucky = (many >= CHAIN.many || one.habit === "lurks") && random() < (one.habit === "lurks" ? 0.65 : CHAIN.lucky);
  }
  const mouth = (one.half > 1.2 ? 0.8 : 0.5) * one.width, side = Math.cos(one.heading) >= 0 ? 1 : -1, dx = prey.x - one.x - 0.6 * side * mouth, dy = prey.y - one.y, far = Math.hypot(dx, dy) || 1e-6, isClose = far < CHAIN.darts + 0.5 * one.width;
  const ends = (): number => ((one.prey = 0), (one.meal = between(random, CHAIN.again) * (one.habit === "lurks" ? 0.5 : 1)), -1);
  if (one.left < 0 || Math.hypot(prey.x - you.x, prey.y - you.y) < 0.6 * CHAIN.off) return ends();
  if (far < 0.35 * one.width + 0.3 * prey.width) {
    if (one.isLucky) prey.heldBy = one.id, prey.held = 0, one.calm = Math.max(one.calm, CHAIN.full), world.told.push({ kind: "takes", by: one.id, id: prey.id, x: prey.x, y: prey.y });
    // It slips away to the side.
    else prey.pushX += (dx / far) * 3 * own, prey.pushY += (Math.sign(dy) || 1) * 5 * own;
    return ends();
  }
  const fast = (isClose ? CHAIN.dart : CHAIN.comes) * own;
  go(one, (dx / far) * fast, (dy / far) * fast, isClose ? 0.16 : 0.5, dt), turn(one, dt);
  return isClose ? 0.9 : 0.15;
}

/** Along the ground in little leaps, and in quick ones into the weed when it startles. There it is still for a while. */
export function hops(world: World, one: Swimmer, dt: number): void {
  const { random } = world, own = quick(one.width), ground = groundAt(one.x) + 0.42 * one.width, much = fear.much, isDown = one.y <= ground + 0.03;
  if (much > 0.12 && one.hop > 0.3) one.hop = isDown ? 0 : 0.12, one.cover = null;
  if (isDown) {
    one.y = Math.max(one.y, ground), one.vx *= 1 - ease(dt, 0.09), one.vy = Math.max(0, one.vy);
    if ((one.hop -= dt) < 0) {
      let side = Math.sign(one.shoal!.x + one.offX - one.x) || 1, far = 1;
      if (much > 0.12) {
        const away = Math.sign(one.x - fear.x) || 1;
        one.cover ??= coverNear(world.truth, one.x + 3 * away, 5);
        side = one.cover !== null && Math.abs(one.cover - one.x) > 0.7 && Math.sign(one.cover - one.x) === away ? Math.sign(one.cover - one.x) : away, far = 2.1;
      }
      one.vx = side * HOPS.far * far * own * (0.8 + 0.4 * random()), one.vy = HOPS.high * (far > 1 ? 1.15 : 1) * own * (0.75 + 0.5 * random()), one.hop = far > 1 ? 0.1 : between(random, HOPS.rests);
    }
  } else one.vy = Math.max(-HOPS.sinks * own, one.vy - HOPS.falls * own * dt);
  const side = Math.abs(one.vx) > 0.4 ? Math.sign(one.vx) : one.side;
  face(one, Math.atan2(isDown ? 0 : 0.35 * one.vy, 2.2 * side * own), dt);
}

/** Its head looks out from behind the stones where it is at home. When somebody comes it draws back, and after a while it looks again. */
export function peeks(world: World, one: Swimmer, dt: number): void {
  const { you } = world, home = one.home!, outX = home.x + home.side * PEEKS.out * one.width, far = Math.hypot(outX + home.side * 1.5 - you.x, home.y - you.y), own = quick(one.width);
  if (far < PEEKS.near + 0.5 * you.width) one.hop = PEEKS.waits;
  one.hop -= dt;
  const isIn = one.hop > 0, toX = isIn ? home.x - home.side * 0.4 * one.width : outX + 0.12 * Math.sin(1.3 * one.age), by = isIn ? 0.13 : 0.9;
  go(one, clamp((toX - one.x) * 5, -7 * own, 7 * own), clamp((home.y + 0.1 * Math.sin(1.1 * one.age) - one.y) * 5, -4 * own, 4 * own), by, dt);
  const up = clamp((you.y - one.y) / Math.max(3, Math.abs(you.x - one.x)), -0.3, 0.3);
  face(one, home.side > 0 ? up : Math.PI - up, dt), one.isBehind = true;
}

/** At the surface, its keel in the water. It rocks, and goes its way slowly. */
export function floats(world: World, one: Swimmer, dt: number): void {
  const side = Math.cos(one.heading) >= 0 ? 1 : -1, y = world.truth.tall + 0.06 * Math.sin(1.1 * one.age + 6 * one.seed) - 0.02 * one.width;
  one.vx += (side * 0.9 * quick(one.width) - one.vx) * ease(dt, 0.8), one.vy = (y - one.y) * 3, one.x += one.vx * dt, one.y += one.vy * dt;
  const rocks = 0.08 * Math.sin(1.3 * one.age + 6 * one.seed);
  face(one, side > 0 ? rocks : Math.PI - rocks, dt), one.mood = "swims", one.part = 0;
}
/** In the air over a spring, on a bubble. */
export function hangs(one: Swimmer, dt: number): void {
  const home = one.home!;
  one.vx = one.vy = 0, one.x = home.x + 0.08 * Math.sin(1.7 * one.age + 6 * one.seed), one.y = home.y + 0.12 * Math.sin(2.1 * one.age + 9 * one.seed), one.speed = 0.3, one.mood = "swims";
  face(one, home.side > 0 ? 0 : Math.PI, dt);
}

/** Where a shoal goes besides wandering: along its way and back, or off when somebody has startled it. */
export function leads(world: World, one: Swimmer, dt: number): void {
  const shoal = one.shoal!, { you, truth: { view, tall } } = world;
  if (one.habit === "patrols") {
    const side = Math.cos(shoal.toHeading) >= 0 ? 1 : -1, isPast = side * (one.x - view.x) > 0.36 * view.wide, toY = clamp(you.y + 4.5 * Math.sin(6.28 * one.seed + 0.13 * one.age), 1.4 * one.width, tall - 2 * one.width), up = clamp(0.14 * (toY - shoal.y), -0.3, 0.3);
    // Along the picture and back again, and after a while it goes on.
    const goes = isPast && one.age < 40 ? -side : side;
    shoal.next = 9, shoal.toHeading = goes > 0 ? up : Math.PI - up;
  } else if (one.habit === "drifts") {
    // The water carries a cloud into the picture, and there it hangs.
    const own = quick(one.width);
    shoal.speed += ((one.shown ? 0.28 : 2) * own - shoal.speed) * ease(dt, 0.9);
    if (!one.shown && Math.abs(one.x - world.truth.view.x) > 0.5 * world.truth.view.wide) shoal.toHeading = one.x > world.truth.view.x ? Math.PI : 0, shoal.next = 1.5;
  } else if (one.habit === "schools" && fear.much > 0.3) {
    if (shoal.scare < 0.6) { const up = clamp(0.4 * (one.y - fear.y), -0.6, 0.6); shoal.toHeading = one.x > fear.x ? up : Math.PI - up; }
    shoal.scare = 1.5, shoal.next = 1.8;
  }
}

/** For a moment it looks round at you, before it makes off or is eaten. */
export function looksRound(one: Swimmer, dt: number): boolean {
  if (fear.much > 0.55 && fear.isYou && !one.hasLooked) one.hasLooked = true, one.looks = SCARE.looks;
  if (fear.much < 0.05) one.hasLooked = false;
  if ((one.looks -= dt) < 0) return false;
  face(one, Math.atan2(fear.y - one.y, fear.x - one.x), dt);
  return true;
}
/** Off, away from whom it fears. */
export function flight(one: Swimmer): number { return Math.atan2(one.y - fear.y, one.x - fear.x); }
export const flightSpeed = (one: Swimmer): number => 0.7 * SWIM.fast * quick(one.width) * one.flees;
