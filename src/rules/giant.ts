import { clamp, ease } from "../core.ts";
import type { Truth } from "../contract.ts";
import { groundAt, lookIn } from "../seas/ground.ts";
import { bedOf, solidsIn } from "../seas/stands.ts";
import { hereOf } from "./places.ts";
import { FIT, GIANT, HALF, quick } from "./numbers.ts";
import { face, heavyOf, turn, upright } from "./swim.ts";
import { between, type Swimmer, type World } from "./world.ts";

/** The one that is always larger: its shadow, the water that it moves, itself. And again after a while, until it fits. */
export function createGiant(world: World) {
  let next = GIANT.first as number, side = 1, lane = 0, body: Swimmer | null = null, isReady = false, /** Where it rests, and how far it has moved aside. */ bed = 0, aside = 0, /** Beaten, it sinks to its bed first. */ sinks = false;
  const { truth } = world;
  const say = (state: Truth["giant"]["state"]): void => { truth.giant = { id: body?.id ?? 0, state, since: 0, side, of: hereOf(world).shadow, ...(state === "rests" && { bed }) }, world.told.push({ kind: "giant", state }); };
  const born = (x: number, y: number): Swimmer => { const { giant: { kind, width, half = HALF, stands = 0 } } = truth.sea; return world.make({ kind, x, y, width, half, stands, pitch: stands, heading: side > 0 ? 0 : Math.PI, roll: side, fit: isReady ? "sock" : "large", colour: 4 }); };
  /** From there on away from you the first place without a roof near it. */
  const freeFrom = (x: number): number => { for (let i = 0; i < 12 && solidsIn(truth, x - 9, x + 9).some((one) => Math.abs(one.x - x) < one.long + GIANT.free); i++) x += 3 * side; return x; };
  /** Where it lies down: a sea may have beds that everybody sees (`Stand.isBed`), then at the next one out of sight, else anywhere. */
  const bedFrom = (x: number): number => { const at = bedOf(lookIn(truth.sea, truth.sea.places.length - 1), x, side)?.x; return at === undefined ? freeFrom(x) : roomBehind(at); };
  /** What still stands there from the place before may reach to its tail: then it lies a little farther on beside its bed, so that you get behind it. */
  const roomBehind = (x: number): number => {
    const { width, half = HALF, stands } = truth.sea.giant, long = half * width + GIANT.room * world.you.width, y = lies(x), solid = stands ? [] : solidsIn(truth, x - 24, x + 24).filter(({ under, thick }) => under < y + width && under + thick > y - 0.5 * width);
    let more = 0;
    while (more < 9 && solid.some((one) => { const off = side * (one.x - x) - more; return off < one.long && off > -long - one.long; })) more += 0.5;
    return x + side * (more < 9 ? more : 0);
  };
  /** Its bed is on the ground just out of sight, where you swim to. Whoever is there already glides down to it. */
  function rest(): void {
    const { you } = world, { view } = truth, large = truth.sea.giant.width;
    side = you.vx > 0.5 ? 1 : you.vx < -0.5 ? -1 : world.random() < 0.5 ? 1 : -1, bed = bedFrom(view.x + side * (0.5 * view.wide + GIANT.off * large)), aside = 0;
    if (body && (Math.abs(body.x - view.x) > 0.5 * view.wide + 1.4 * large || Math.abs(body.y - view.y) > 0.5 * view.tall + large)) world.creatures.splice(world.creatures.indexOf(body), 1), body = null;
    if (!body) world.creatures.push((body = born(bed, lies(bed))));
    say("rests");
  }
  /** One that stands floats so high that you get at its tail from below. */
  const lies = (x: number): number => { const { width, half = HALF, stands } = truth.sea.giant; return groundAt(x) + (stands ? half * width + GIANT.below * world.you.width : GIANT.over * width); };
  function rests(dt: number): void {
    const { you } = world, { view } = truth, one = body!, large = one.width, dx = one.x - you.x, dy = one.y - you.y, far = Math.hypot(dx, dy), isSeen = Math.abs(one.x - view.x) < 0.5 * view.wide + 1.5 * large && Math.abs(one.y - view.y) < 0.5 * view.tall + large;
    // Nobody disturbs you there.
    if (far < GIANT.calm) world.rest = Math.max(world.rest, 1);
    if (!isSeen) {
      // Its tail lies to where you come from, and you never have to go far.
      side = Math.sign(dx) || 1;
      if (Math.abs(dx) > GIANT.most) return void (one.x = bed = bedFrom(view.x + side * (0.5 * view.wide + GIANT.off * large)), one.y = lies(bed), truth.giant = { ...truth.giant, bed, side });
    }
    // Close to its face it moves aside a little, and back again.
    const ahead = one.stands ? -dy : -side * dx, isAhead = ahead > 0 && far < 0.8 * large + 0.6 * you.width;
    aside += ((isAhead ? 1 : 0) - aside) * ease(dt, 0.7), one.age += dt;
    const toX = bed - side * 0.35 * large * aside, toY = lies(bed) + 0.35 * large * aside * (dy < 0 ? -0.3 : 1) + 0.05 * Math.sin(1.1 * one.age), wayX = toX - one.x, wayY = toY - one.y, way = Math.hypot(wayX, wayY) || 1e-6, fast = Math.min(GIANT.settles, 1.1 * way);
    one.vx += ((wayX / way) * fast - one.vx) * ease(dt, 0.6), one.vy += ((wayY / way) * fast - one.vy) * ease(dt, 0.6), one.x += one.vx * dt, one.y = clamp(one.y + one.vy * dt, 0.45 * large, truth.tall - 0.45 * large), one.heavy = heavyOf(large, one.half);
    // On its way it looks where it goes, and at rest to its side.
    // One that stands turns to the side that you show when you have been drawn to its tail (tail.ts): straight up from below nobody can change theirs.
    // (`upright` goes with `turn`, which counts the time of a turn. Here it goes alone.)
    if (one.stands) one.turning += dt, upright(one, one.stands, dt, world.isDrawn ? you.side : 0), one.speed = 0.5;
    else if (way > 1.5 * large) { const up = clamp(Math.asin(clamp(one.vy / (Math.hypot(one.vx, one.vy) || 1), -1, 1)), -GIANT.tips, GIANT.tips); face(one, wayX >= 0 ? up : Math.PI - up, dt); }
    else one.vx *= 1 - ease(dt, 2), face(one, side > 0 ? 0 : Math.PI, dt), one.speed = 0.5;
  }
  return {
    get body() { return body; },
    get isReady() { return isReady; },
    /** Where it swims to, 1 right or -1 left. */
    get side() { return side; },
    begin(): void { next = truth.depth ? GIANT.first + 6 : GIANT.first, body = null, isReady = sinks = false, truth.giant = { id: 0, state: "far", since: 0, side, of: truth.sea.giant.kind }; },
    /** The fight is over: from now on it is a great fish like any other, and goes to its bed. */
    takes(one: Swimmer): void { body = one, isReady = sinks = true, side = Math.cos(one.heading) < 0 ? -1 : 1, world.told.push({ kind: "ready" }); },
    /** One has come to its own place: soon it comes. */
    comes(): void { next = Math.min(next, GIANT.first); },
    step(dt: number): void {
      const { you, creatures, random } = world, { giant, sea, view } = truth, large = sea.giant.width;
      truth.giant = { ...giant, since: giant.since + dt };
      if (!isReady && you.full * FIT.sock >= large) {
        if (world.leads("sea")) isReady = true, truth.waits = 0, world.told.push({ kind: "ready" });
        else if (truth.place === sea.places.length - 1) truth.waits += dt;
      }
      if (sinks && giant.state === "rests" && body && Math.hypot(body.x - bed, body.y - lies(bed)) < GIANT.sunk * large) sinks = false;
      if (body) body.fit = isReady && !sinks ? "sock" : "large", isReady && (body.width += (large - body.width) * ease(dt, 0.8));
      if (isReady && giant.state !== "rests" && truth.place === sea.places.length - 1 && world.knows(sea.giant.kind)) return rest();
      if (giant.state === "rests") { if (body && you.sockOf !== body.id) rests(dt); }
      else if (giant.state === "far") {
        if ((next -= dt) > 0) return;
        side = you.vx > 0.5 ? 1 : you.vx < -0.5 ? -1 : random() < 0.5 ? 1 : -1;
        // Over you, or below when there is no room.
        say("shadow");
      } else if (giant.state === "shadow") { 
        // Before its own place only its shadow passes, or that of the next one to be feared.
        const isHere = truth.place === sea.places.length - 1;
        if (giant.since > (isHere ? GIANT.shadow : GIANT.passes)) isHere ? say("current") : ((next = between(random, GIANT.between)), say("far"));
      }
      else if (giant.state === "current") {
        if (giant.since < GIANT.current || !world.knows(sea.giant.kind)) return;
        const off = (0.5 * large + GIANT.beside + 0.5 * you.width), above = you.y + off, below = you.y - off;
        lane = above < truth.tall - 0.5 * large ? above : below > 0.55 * large ? below : clamp(above, 0.55 * large, truth.tall - 0.45 * large);
        body = born(view.x - side * (0.5 * view.wide + 1.35 * large), lane);
        creatures.push(body), say("body");
      } else if (body && you.sockOf !== body.id) {
        // Beyond the edge behind you it hurries until one sees it again, whatever way you swim meanwhile. What one sees of it is always calm.
        const behind = clamp((-side * (body.x - view.x) - 0.5 * view.wide - 1.1 * large) / 3), off = body.y - view.y, beyond = Math.max(0, Math.abs(off) - 0.5 * view.tall);
        const speed = (view.wide + 2.6 * large) / GIANT.crosses + behind * (Math.max(0, side * you.vx) + 5);
        body.age += dt, body.vx += (side * speed - body.vx) * ease(dt, 0.6), body.vy += (0.3 * Math.sin(0.9 * body.age) - Math.sign(off) * 3 * clamp(beyond / 2) - body.vy) * ease(dt, 0.6);
        body.x += body.vx * dt, body.y = clamp(body.y + body.vy * dt, 0.52 * large, truth.tall - 0.45 * large), (body.heavy = heavyOf(large)), turn(body, dt), body.stands && upright(body, body.stands, dt);
        // It has passed, or somebody has swum so far ahead that it would never come: then it comes again soon.
        const ahead = side * (body.x - view.x), isLeft = ahead < -(1.1 * view.wide + 1.6 * large) || Math.abs(body.y - view.y) > 1.2 * view.tall + 1.5 * large;
        if (isLeft || ahead > 0.5 * view.wide + 1.5 * large) {
          creatures.splice(creatures.indexOf(body), 1), body = null, next = (isLeft ? 0.4 : 1) * between(random, GIANT.between), say("far");
        }
      }
    },
    /** How it moves the water at a place, in units a second. */
    push(x: number, y: number, out: [number, number]): void {
      out[0] = out[1] = 0;
      const { giant: { state, since } } = truth;
      if (state === "current") out[0] = side * 1.5 * quick(1) * clamp(since / 1.2);
      else if (state === "body" && body && !isReady) {
        const dx = x - body.x, dy = y - body.y, near = clamp(1.6 - Math.hypot(dx / (1.3 * body.width), dy / (0.8 * body.width)));
        out[0] = side * (0.6 + 2.2 * near) * quick(1), out[1] = Math.sign(dy) * 2.4 * quick(1) * near;
      }
    },
  };
}
