import { parts } from "./parts.ts";
import { clamp, ease, mix, wrap } from "../core.ts";
import { chases, fear, fears, flight, flightSpeed, floats, go, hangs, hops, leads, looksRound, peeks } from "./habits.ts";
import { BUMP, CHAIN, HUNT, quick } from "./numbers.ts";
import { face, heavyOf, lies, turn, upright } from "./swim.ts";
import { fitTo, hereOf } from "./places.ts";
import { between, type Shoal, type Swimmer, type World } from "./world.ts";

/** Where the middles of the shoals go. */
export function wander(shoal: Shoal, tall: number, room: number, random: () => number, dt: number): void {
  if ((shoal.next -= dt) < 0) {
    // Mostly level, and off from the ground and the light.
    const side = Math.cos(shoal.heading) >= 0 ? 0 : Math.PI, low = shoal.y < Math.max(2.5 * room, shoal.low), high = shoal.y > Math.min(tall - 3 * room, shoal.high), up = low ? 0.5 : high ? -0.5 : 0.9 * (random() - 0.5);
    shoal.next = 1.5 + 2.5 * random(), shoal.toHeading = random() < 0.12 ? Math.PI - side : side ? Math.PI - up : up;
  }
  shoal.scare = Math.max(0, shoal.scare - dt), shoal.heading = wrap(shoal.heading + wrap(shoal.toHeading - shoal.heading) * ease(dt, 0.8));
  shoal.x += Math.cos(shoal.heading) * shoal.speed * dt, shoal.y = clamp(shoal.y + Math.sin(shoal.heading) * shoal.speed * dt, room, tall - room);
}

/** The way to where you are going to be when it gets there. */
function aim(one: Swimmer, you: World["you"]): number {
  const dx = you.x - one.x, dy = you.y - one.y, long = HUNT.leads * Math.min(0.6, Math.hypot(dx, dy) / (HUNT.rush * quick(one.width)));
  return Math.atan2(dy + you.vy * long, dx + you.vx * long);
}

const flow: [number, number] = [0, 0];
/** Whose light one sees begin as they draw back. */
const LIT: ReadonlySet<string> = new Set(["barracuda", "ribbon", "angler"]);
/** What everybody but you and the giant does. */
export function think(world: World, one: Swimmer, dt: number): void {
  const { you, truth, truth: { view, inside } } = world, w = you.width, own = quick(one.width), dx = you.x - one.x, dy = you.y - one.y, far = Math.hypot(dx, dy) || 1e-6;
  one.age += dt, one.left -= dt, one.calm -= dt;
  if (one.isDrawn) return void (one.isDrawn = false);
  // One blows itself up for a rush, and also when you come near it and are as large already: it must never look like food before it is.
  const isBlown = one.mood === "rushes" || inside?.by === one.id || (one.hunts && one.habit !== "lures" && w > HUNT.shy * one.rests && far < HUNT.bristles + 0.5 * w && !inside), wide = one.rests * (isBlown ? one.blows : one.mood === "winds" ? mix(1, one.blows, Math.min(1, 1.4 * one.part)) : 1);
  if (one.width !== wide) one.width += (wide - one.width) * ease(dt, 0.16);
  if (one.blows > 1) one.blown = clamp((one.width / one.rests - 1) / (one.blows - 1));
  one.fit = fitTo(world, one.kind, one.width, one.fit), one.heavy = heavyOf(one.width, one.half);
  // What has pushed it, it takes up softly.
  const soon = ease(dt, 0.1 * one.heavy), shoveX = one.pushX * soon, shoveY = one.pushY * soon;
  one.vx += shoveX, one.vy += shoveY, one.pushX -= shoveX, one.pushY -= shoveY;
  const much = Math.min(1.25, world.much), isSeen = Math.abs(one.x - view.x) < 0.5 * view.wide + 0.2 * one.width && Math.abs(one.y - view.y) < 0.5 * view.tall + 0.2 * one.width, isHunter = one.hunts && (one.fit === "sock" || one.fit === "large") && (one.blows === 1 || one.rests * one.blows > HUNT.over * w);
  if (!isHunter && (one.mood === "hunts" || one.mood === "winds" || one.mood === "rushes")) one.mood = "swims", one.part = 0;
  one.shown = isSeen ? one.shown + dt : 0, one.isBehind = false;
  one.shock -= dt;
  // Nobody comes at you from where you cannot see them.
  if ((!isSeen || world.isHidden) && (one.mood === "winds" || one.mood === "rushes")) one.mood = "swims", one.part = 0, one.calm = 2.5;
  let mouth = 0, bites = -1;
  fears(world, one);
  if (inside?.by === one.id) {
    // With you in its belly it glides along, level and pleased.
    const side = Math.cos(one.heading) >= 0 ? 1 : -1;
    go(one, side * 1.6 * own, one.y < 1.5 * one.width ? 0.6 * own : one.y > truth.tall - 2.4 * one.width ? -1.6 * own : 0, 0.35, dt), face(one, side > 0 ? 0 : Math.PI, dt);
  } else if (one.mood === "flies") {
    // It turns over and over and slows down in the water.
    one.vx *= 1 - ease(dt, 0.55), one.vy *= 1 - ease(dt, 0.55), one.pitch += (9 / one.heavy) * one.left * (one.seed < 0.5 ? -1 : 1) * dt, one.speed = Math.hypot(one.vx, one.vy), one.part = clamp(1 - one.left / BUMP.long);
    if (one.left < 0) one.pitch = wrap(one.pitch), one.mood = "swims", one.shoal!.x = one.x - one.offX, one.shoal!.y = one.y - one.offY;
  } else if (one.mood === "sleepy") {
    go(one, 0, 0, 0.45, dt), one.speed = Math.hypot(one.vx, one.vy), lies(one, 0, 0, dt);
    if (one.left < 0) one.mood = "swims", one.calm = Math.max(one.calm, between(world.random, HUNT.calm) * (1 - HUNT.sooner * much) * hereOf(world).calm);
  } else if (one.mood === "winds") {
    // It looks for you softly, and in the last part it sets its way and keeps to it: from then on one can get out of that.
    if (one.part < HUNT.sets) one.aims = wrap(one.aims + wrap(aim(one, you) - one.aims) * ease(dt, HUNT.looks));
    else if (!one.isSet) (one.isSet = true), (one.aims = aim(one, you));
    const back = HUNT.back * own * (one.habit === "lures" ? parts.later!.DARK.lure.back : 1);
    face(one, one.aims, dt), go(one, -Math.cos(one.heading) * back, -Math.sin(one.heading) * back, 0.12, dt);
    one.part = clamp(1 - one.left / one.long), mouth = one.part;
    if (one.left < 0) one.mood = "rushes", one.left = HUNT.long, one.part = 0, one.rushes++;
  } else if (one.mood === "rushes") {
    const fast = (one.isSlow ? HUNT.slow.rush : HUNT.rush) * own;
    face(one, aim(one, you), dt, (mix(HUNT.bends[0], HUNT.bends[1], much) * HUNT.usual * (one.isBitten ? parts.later!.DARK.lure.bends : 1)) / one.heavy), go(one, Math.cos(one.heading) * fast, Math.sin(one.heading) * fast, 0.09, dt);
    one.part = clamp(1 - one.left / HUNT.long), mouth = 1;
    if (one.left < 0) one.mood = "sleepy", one.left = HUNT.tired, one.part = 0;
  } else if (one.habit === "lures" && isHunter) {
    parts.later!.lures(world, one, dt, !inside && !world.isHidden && world.rest <= 0 && one.calm < 0 && you.safe <= 0 && one.shown > HUNT.shown && !world.creatures.some(({ mood }) => mood === "winds" || mood === "rushes"));
    // It moves by itself there.
    mouth = 0;
  } else if (one.habit === "swarms") return;
  else if (one.habit === "floats") return floats(world, one, dt);
  else if (one.habit === "hangs") return hangs(one, dt);
  else if (one.home) peeks(world, one, dt);
  else if (one.eats.length && !one.isPast && (one.prey || one.habit === "lurks" || !(isHunter && !inside && world.rest <= 0 && one.calm < 0 && far < CHAIN.you)) && (bites = chases(world, one, dt)) >= 0) mouth = bites;
  else if (isHunter && !inside && !world.isHidden && world.rest <= 0 && one.calm < 0 && one.rushes < HUNT.rushes) {
    // It comes nearer, and only where one sees it does it draw back for a rush. One at a time.
    one.mood = "hunts";
    const meets = Math.max(0, ((one.vx - you.vx) * dx + (one.vy - you.vy) * dy) / far), near = (HUNT.near + 0.6 * one.width + HUNT.meets * Math.max(0, meets - 5 * quick(1))) * (0.9 + 0.2 * one.seed), isIn = one.shown > (one.isSlow ? HUNT.slow.shown : HUNT.shown) && Math.abs(one.x - view.x) < 0.48 * view.wide && Math.abs(one.y - view.y) < 0.44 * view.tall;
    go(one, (dx / far) * HUNT.comes * own, (dy / far) * HUNT.comes * own, 0.5, dt), turn(one, dt);
    if (far < near && isIn && !world.creatures.some(({ mood }) => mood === "winds" || mood === "rushes")) one.mood = "winds", one.aims = one.heading, one.isSet = false, one.left = one.long = one.isSlow ? HUNT.slow.winds : mix(HUNT.winds[0], HUNT.winds[1], much), world.told.push({ kind: "seen", id: one.id }), LIT.has(one.kind) && world.told.push({ kind: "light", of: one.kind, x: one.x });
  } else {
    one.mood = "swims";
    leads(world, one, dt);
    if (one.habit === "hops" && one.y < 9) return hops(world, one, dt), ends(world, one, w, dt, 0);
    const shoal = one.shoal!, off = 1 + 0.9 * clamp(shoal.scare), wave = 1.7 * one.age + 6.28 * one.seed, k = 1.6;
    let x = shoal.speed * Math.cos(shoal.heading) + clamp(k * (shoal.x + off * one.offX + 0.3 * one.width * Math.sin(0.7 * wave) - one.x), -3 * own, 3 * own), y = shoal.speed * Math.sin(shoal.heading) + clamp(k * (shoal.y + off * one.offY + 0.3 * one.width * Math.sin(wave) - one.y), -3 * own, 3 * own), takes = 0.5;
    if (one.habit === "glides") { const stroke = Math.max(0, Math.sin(1.9 * one.age + 6.28 * one.seed)) ** 3; x *= 0.45 + 1.9 * stroke, y = y * 0.4 + (1.7 * stroke - 0.5) * own, takes = 0.3; }
    if (one.shock > 0 || fear.much > 0) {
      // Away from a mouth that comes, but never quite quickly enough.
      const scared = one.shock > 0 ? 1 : fear.much, away = one.shock > 0 ? Math.atan2(0.5 * (one.y - you.y), one.x - you.x) : flight(one), fast = flightSpeed(one) * scared;
      x += Math.cos(away) * fast, y += Math.sin(away) * fast, takes = 0.16, one.mood = "flees", one.part = scared;
    }
    // Whoever is about as large as you steps aside a little.
    const close = one.fit === "even" ? clamp(1 - (far - 1.1 * w) / 1.1) : 0;
    if (close) x -= (dx / far) * 0.9 * own * close, y -= (dy / far) * 0.9 * own * close, takes = 0.25;
    go(one, x, y, takes, dt), looksRound(one, dt) || turn(one, dt);
  }
  ends(world, one, w, dt, mouth);
}
/** The last part of it, whatever it does. */
function ends(world: World, one: Swimmer, w: number, dt: number, mouth: number): void {
  if (one.mood === "swims") one.part = 0;
  if (one.stands) upright(one, one.stands, dt);
  one.mouth += (mouth - one.mouth) * ease(dt, 0.07);
  // The small ones are carried along by the giant, the larger the less.
  world.flow(one.x, one.y, flow);
  const light = 1 / (1 + one.width / w);
  if (world.truth.currents?.length) parts.later!.carry(one, world.truth.currents, dt, parts.later!.feels(one.width / w));
  one.x += (one.vx + flow[0] * light) * dt, one.y = clamp(one.y + (one.vy + flow[1] * light) * dt, 0.5 * one.width, world.truth.tall - 0.4 * one.width);
}
