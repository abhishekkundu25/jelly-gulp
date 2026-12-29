import { clamp, ease, mix, wrap } from "../core.ts";
import { BUMP, HUNT, PACE } from "./numbers.ts";
import { SWIM, turn } from "./swim.ts";
import { between, fitOf, type Shoal, type Swimmer, type World } from "./world.ts";

/** Where the middles of the shoals go. */
export function wander(shoal: Shoal, tall: number, room: number, random: () => number, dt: number): void {
  if ((shoal.next -= dt) < 0) {
    // Mostly level, and off from the ground and the light.
    const side = Math.cos(shoal.heading) >= 0 ? 0 : Math.PI, low = shoal.y < 2.5 * room, high = shoal.y > tall - 3 * room, up = low ? 0.5 : high ? -0.5 : 0.9 * (random() - 0.5);
    shoal.next = 1.5 + 2.5 * random(), shoal.toHeading = random() < 0.12 ? Math.PI - side : side ? Math.PI - up : up;
  }
  shoal.heading = wrap(shoal.heading + wrap(shoal.toHeading - shoal.heading) * ease(dt, 0.8));
  shoal.x += Math.cos(shoal.heading) * shoal.speed * dt, shoal.y = clamp(shoal.y + Math.sin(shoal.heading) * shoal.speed * dt, room, tall - room);
}

/** Turns the head to a place, at most so quickly, and lets the body bend with it. */
function face(one: Swimmer, angle: number, most: number, dt: number, flips = true): void {
  if (flips && Math.cos(angle) * Math.cos(one.heading) < 0 && Math.abs(Math.cos(angle)) > SWIM.flips) one.heading = wrap(Math.PI - one.heading);
  const by = clamp(wrap(angle - one.heading) * ease(dt, 0.07), -most * dt, most * dt), side = Math.cos((one.heading = wrap(one.heading + by)));
  one.bend += (by / dt - one.bend) * ease(dt, 0.05), one.speed = Math.hypot(one.vx, one.vy);
  one.roll += ((Math.abs(side) < 0.18 ? Math.sign(one.roll) || 1 : Math.sign(side)) - one.roll) * ease(dt, SWIM.rolls);
}
const go = (one: Swimmer, x: number, y: number, takes: number, dt: number): void => { const part = ease(dt, takes); one.vx += (x - one.vx) * part, one.vy += (y - one.vy) * part; };

/** The way to where you are going to be when it gets there. */
function aim(one: Swimmer, you: World["you"]): number {
  const dx = you.x - one.x, dy = you.y - one.y, long = HUNT.leads * Math.min(0.6, Math.hypot(dx, dy) / (HUNT.rush * you.width));
  return Math.atan2(dy + you.vy * long, dx + you.vx * long);
}

const flow: [number, number] = [0, 0];
/** What everybody but you and the giant does. */
export function think(world: World, one: Swimmer, dt: number): void {
  const { you, truth: { view, inside, sea } } = world, w = you.width, dx = you.x - one.x, dy = you.y - one.y, far = Math.hypot(dx, dy) || 1e-6;
  one.age += dt, one.left -= dt, one.calm -= dt;
  if (one.isDrawn) return void (one.isDrawn = false);
  one.fit = fitOf(one.width / you.width, one.fit);
  const much = Math.min(1.25, world.much), isSeen = Math.abs(one.x - view.x) < 0.5 * view.wide + 0.2 * one.width && Math.abs(one.y - view.y) < 0.5 * view.tall + 0.2 * one.width, isHunter = one.hunts && (one.fit === "sock" || one.fit === "large");
  if (!isHunter && (one.mood === "hunts" || one.mood === "winds" || one.mood === "rushes")) one.mood = "swims", one.part = 0;
  one.shown = isSeen ? one.shown + dt : 0;
  // Nobody comes at you from where you cannot see them.
  if (!isSeen && (one.mood === "winds" || one.mood === "rushes")) one.mood = "swims", one.part = 0, one.calm = 2.5;
  let mouth = 0;
  if (inside?.by === one.id) {
    // With you in its belly it glides along, level and pleased.
    const side = Math.cos(one.heading) >= 0 ? 1 : -1;
    go(one, side * 1.6 * PACE * w, one.y < 1.5 * one.width ? 0.6 * PACE * w : one.y > sea.tall - 2.4 * one.width ? -1.6 * PACE * w : 0, 0.35, dt), face(one, side > 0 ? 0 : Math.PI, 2.2, dt);
  } else if (one.mood === "flies") {
    // It turns over and over and slows down in the water.
    one.vx *= 1 - ease(dt, 0.55), one.vy *= 1 - ease(dt, 0.55), one.heading = wrap(one.heading + 9 * one.left * (one.seed < 0.5 ? -1 : 1) * dt), one.speed = Math.hypot(one.vx, one.vy), one.part = clamp(1 - one.left / BUMP.long);
    if (one.left < 0) one.mood = "swims", one.shoal!.x = one.x - one.offX, one.shoal!.y = one.y - one.offY;
  } else if (one.mood === "sleepy") {
    go(one, 0, 0, 0.45, dt), one.speed = Math.hypot(one.vx, one.vy), one.bend *= 1 - ease(dt, 0.2);
    if (one.left < 0) one.mood = "swims", one.calm = Math.max(one.calm, between(world.random, HUNT.calm) * (1 - HUNT.sooner * much));
  } else if (one.mood === "winds") {
    face(one, aim(one, you), 6, dt), go(one, -Math.cos(one.heading) * HUNT.back * w, -Math.sin(one.heading) * HUNT.back * w, 0.12, dt);
    one.part = clamp(1 - one.left / one.long), mouth = one.part;
    if (one.left < 0) one.mood = "rushes", one.left = HUNT.long, one.part = 0, one.rushes++;
  } else if (one.mood === "rushes") {
    const fast = (one.isSlow ? HUNT.slow.rush : HUNT.rush) * w;
    face(one, aim(one, you), mix(HUNT.bends[0], HUNT.bends[1], much), dt, false), go(one, Math.cos(one.heading) * fast, Math.sin(one.heading) * fast, 0.09, dt);
    one.part = clamp(1 - one.left / HUNT.long), mouth = 1;
    if (one.left < 0) one.mood = "sleepy", one.left = HUNT.tired, one.part = 0;
  } else if (isHunter && !inside && world.rest <= 0 && one.calm < 0 && one.rushes < HUNT.rushes) {
    // It comes nearer, and only where one sees it does it draw back for a rush. One at a time.
    one.mood = "hunts";
    const meets = Math.max(0, ((one.vx - you.vx) * dx + (one.vy - you.vy) * dy) / far), near = (HUNT.near * w + 0.6 * one.width + HUNT.meets * Math.max(0, meets - 5 * PACE * w)) * (0.9 + 0.2 * one.seed), isIn = one.shown > (one.isSlow ? HUNT.slow.shown : HUNT.shown) && Math.abs(one.x - view.x) < 0.48 * view.wide && Math.abs(one.y - view.y) < 0.44 * view.tall;
    go(one, (dx / far) * HUNT.comes * w, (dy / far) * HUNT.comes * w, 0.5, dt), turn(one, dt, 0.2, 3);
    if (far < near && isIn && !world.creatures.some(({ mood }) => mood === "winds" || mood === "rushes")) one.mood = "winds", one.left = one.long = one.isSlow ? HUNT.slow.winds : mix(HUNT.winds[0], HUNT.winds[1], much), world.told.push({ kind: "seen", id: one.id });
  } else {
    one.mood = "swims";
    const shoal = one.shoal!, wave = 1.7 * one.age + 6.28 * one.seed, k = 1.6;
    let x = shoal.speed * Math.cos(shoal.heading) + clamp(k * (shoal.x + one.offX + 0.3 * w * Math.sin(0.7 * wave) - one.x), -3 * PACE * w, 3 * PACE * w), y = shoal.speed * Math.sin(shoal.heading) + clamp(k * (shoal.y + one.offY + 0.3 * w * Math.sin(wave) - one.y), -3 * PACE * w, 3 * PACE * w), takes = 0.5;
    if (one.fit === "food" && !inside && one.flees) {
      // Away from a mouth that comes, but never quite quickly enough.
      const scared = clamp(1 - (far - 0.8 * w) / (2.2 * w)) * one.flees;
      if (scared > 0) x += (-dx / far) * scared * 0.7 * SWIM.fast * w, y += (-dy / far) * scared * 0.7 * SWIM.fast * w, takes = 0.16, one.mood = "flees", one.part = scared;
    }
    // Whoever is about as large as you steps aside a little.
    const close = one.fit === "even" ? clamp(1 - (far - 1.1 * w) / (1.1 * w)) : 0;
    if (close) x -= (dx / far) * 0.9 * PACE * close * w, y -= (dy / far) * 0.9 * PACE * close * w, takes = 0.25;
    go(one, x, y, takes, dt), turn(one, dt, 0.16, 7);
  }
  if (one.mood === "swims") one.part = 0;
  one.mouth += (mouth - one.mouth) * ease(dt, 0.07);
  // The small ones are carried along by the giant, the larger the less.
  world.flow(one.x, one.y, flow);
  const light = 1 / (1 + one.width / w);
  one.x += (one.vx + flow[0] * light) * dt, one.y = clamp(one.y + (one.vy + flow[1] * light) * dt, 0.5 * one.width, sea.tall - 0.4 * one.width);
}
