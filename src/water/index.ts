import type { Colour, Creature, GameEvent, Truth, Water } from "../contract.ts";
import { clamp, dice, ease } from "../core.ts";
import { createWeeds, groundAt } from "./weed.ts";

const FOAM: Colour = [0.86, 0.97, 1.0], SAND: Colour = [1.0, 0.90, 0.72], SPECK: Colour = [0.95, 1.0, 0.92];
/** So many clouds of juice, drops of it and bubbles there may be at once. */
export const MOST = { clouds: 260, drops: 110, bubbles: 110, grains: 170, rings: 26 } as const;
/** Numbers of each: where, how fast, how large, how old, how long it lives, its colour, and one of its own. */
const X = 0, Y = 1, VX = 2, VY = 3, SIZE = 4, AGE = 5, LIFE = 6, RED = 7, OWN = 10;
export const EACH = 11;

export interface Floats { readonly data: Float32Array; count: number }
export interface Clouds extends Water {
  /** What is drawn, `EACH` numbers for one. */
  readonly clouds: Floats;
  readonly drops: Floats;
  readonly bubbles: Floats;
  /** Sand and specks that show how the water moves, and the ripples behind whoever swims. */
  readonly grains: Floats;
  readonly rings: Floats;
}

/** Juice that billows, drops of it, bubbles, and how the water moves around all that swims. */
export function createWater(): Clouds {
  const random = dice(97), of = (most: number): Floats => ({ data: new Float32Array(EACH * most), count: 0 }), clouds = of(MOST.clouds), drops = of(MOST.drops), bubbles = of(MOST.bubbles), grains = of(MOST.grains), rings = of(MOST.rings);
  /** Water that was pushed away from somewhere, and somebody that drags it along. */
  const pushes: { x: number; y: number; strong: number; wide: number; age: number }[] = [], swimmers: { x: number; y: number; vx: number; vy: number; width: number }[] = [];
  let time = 0, trail = 0, unit = 1, wake = 0, side = 1, was = 0, flicked = 9, specks = 0;
  /** The giant, as the water feels it: how strong it draws before one sees it, and where it is. */
  const draw = { much: 0, side: 1 }, large = { x: 0, y: 0, vx: 0, width: 0 };

  function add(to: Floats, x: number, y: number, vx: number, vy: number, size: number, life: number, [r, g, b]: Colour): void {
    const { data, count } = to;
    // The oldest one goes when there is no room.
    let at = count;
    if (count * EACH >= data.length) { let oldest = -1; at = 0; for (let i = 0; i < count; i++) { const old = data[EACH * i + AGE]! / data[EACH * i + LIFE]!; if (old > oldest) (oldest = old), (at = i); } } else to.count++;
    data.set([x, y, vx, vy, size, 0, life, r, g, b, random()], EACH * at);
  }
  const cloud = (x: number, y: number, vx: number, vy: number, size: number, life: number, dye: Colour): void => add(clouds, x, y, vx, vy, size, life, dye);
  const drop = (x: number, y: number, vx: number, vy: number, size: number, life: number, dye: Colour): void => add(drops, x, y, vx, vy, size, life, dye);
  const bubble = (x: number, y: number, size: number): void => add(bubbles, x + size * (random() - 0.5), y, (random() - 0.5) * unit, random() * unit, size, 3 + 3 * random(), [1, 1, 1]);

  function flow(x: number, y: number, out: [number, number]): void {
    // Slow, large turns that never end.
    const a = 0.31 / unit, b = 0.53 / unit, slow = 0.10 * unit;
    let u = slow * (Math.sin(b * y + 0.31 * time) + 0.6 * Math.cos(a * x - 1.7 * a * y + 0.2 * time)), v = slow * (Math.sin(b * x - 0.27 * time) + 0.6 * Math.cos(1.6 * a * x + a * y - 0.23 * time));
    // Before the giant comes the whole sea goes its way, and around it the water is drawn along, most of all in its wake.
    if (draw.much > 0.01) u += draw.side * draw.much * unit * (4.4 + 1.6 * Math.sin(0.5 * x / unit + 2.1 * time)), v += draw.much * unit * 1.5 * Math.sin(0.62 * x / unit - 3.1 * time + 0.4 * y / unit);
    if (large.width) {
      const dx = ((x - large.x) * Math.sign(large.vx || 1)) / large.width, dy = (y - large.y) / large.width, behind = dx < 0 ? Math.exp(0.42 * dx) : Math.exp(-1.6 * dx * dx), much = behind * Math.exp(-1.5 * dy * dy);
      if (much > 0.01) u += 0.85 * large.vx * much, v += Math.abs(large.vx) * 0.55 * much * (dx > -0.4 ? 1.4 * dy : Math.sin(4.2 * dx + 5 * time) * 0.8);
    }
    for (const push of pushes) {
      const dx = x - push.x, dy = y - push.y, far = Math.hypot(dx, dy) || 1e-6, near = far / push.wide, much = (push.strong * near * Math.exp(-0.5 * near * near) * Math.exp(-push.age / 0.35)) / far;
      u += dx * much, v += dy * much;
    }
    for (const one of swimmers) {
      const dx = (x - one.x) / one.width, dy = (y - one.y) / one.width, much = 0.55 * Math.exp(-(dx * dx + dy * dy) / 0.8);
      if (much > 0.01) u += one.vx * much, v += one.vy * much;
    }
    out[0] = u, out[1] = v;
  }

  /** Somebody has burst: all its juice rolls out as a ring of clouds, and drops fly through that. */
  function burst(x: number, y: number, width: number, dye: Colour, much = 1): void {
    pushes.push({ x, y, strong: 9 * width * much, wide: 0.9 * width, age: 0 });
    for (let i = 0, count = Math.round(70 * much); i < count; i++) {
      const way = 2.39996 * i, out = Math.sqrt((i + 0.5) / count), fast = width * (0.8 + 3.8 * out * (0.6 + 0.8 * random()));
      cloud(x + 0.5 * width * out * Math.cos(way), y + 0.42 * width * out * Math.sin(way), fast * Math.cos(way), fast * Math.sin(way), width * (0.24 + 0.22 * random()), 0.9 + 1.3 * random(), dye);
    }
    for (let i = 0, count = Math.round(46 * much); i < count; i++) {
      const way = 6.2832 * random(), fast = width * (3 + 7 * random());
      drop(x + 0.3 * width * Math.cos(way), y + 0.3 * width * Math.sin(way), fast * Math.cos(way), fast * Math.sin(way), width * (0.03 + 0.085 * random() ** 2), 0.9 + 1.3 * random(), dye);
    }
    for (let i = 0; i < 14 * much; i++) bubble(x + 0.6 * width * (random() - 0.5), y + 0.5 * width * (random() - 0.5), width * (0.03 + 0.07 * random()));
  }
  const nose = (one: Creature): readonly [number, number] => [one.x + 0.65 * one.width * Math.cos(one.heading), one.y + 0.65 * one.width * Math.sin(one.heading)];

  /** A small puff behind you as you shoot off. */
  function puff({ x, y, heading, width }: Creature): void {
    const cos = Math.cos(heading), sin = Math.sin(heading), tx = x - 0.95 * width * cos, ty = y - 0.95 * width * sin;
    pushes.push({ x: tx, y: ty, strong: 3.2 * width, wide: 0.45 * width, age: 0 });
    for (let i = 0; i < 9; i++) { const a = 1.5 * (random() - 0.5), fast = width * (2.2 + 3.5 * random()), c = cos * Math.cos(a) - sin * Math.sin(a), s = sin * Math.cos(a) + cos * Math.sin(a); cloud(tx, ty, -c * fast, -s * fast, width * (0.10 + 0.10 * random()), 0.45 + 0.35 * random(), FOAM); }
    for (let i = 0; i < 4; i++) bubble(tx, ty, width * (0.03 + 0.05 * random()));
    ring(tx, ty, 0.42 * width, 0.7);
  }
  const ring = (x: number, y: number, size: number, life: number): void => add(rings, x, y, 0, 0, size, life, FOAM);
  const grain = (x: number, y: number, vx: number, vy: number, size: number, life: number, dye: Colour): void => add(grains, x, y, vx, vy, size, life, dye);

  function happens(event: GameEvent, { you, creatures, inside, sea: { look: { juices } } }: Truth): void {
    if (event.kind === "gulp") {
      const [x, y] = nose(you), dye = juices[event.colour]!;
      for (let i = 0; i < 4; i++) cloud(x, y, you.speed * Math.cos(you.heading) + event.width * (random() - 0.5) * 3, you.speed * Math.sin(you.heading) + event.width * (random() - 0.5) * 3, event.width * 0.22, 0.5 + 0.4 * random(), dye);
      if (random() < 0.6) bubble(x, y, you.width * (0.04 + 0.05 * random()));
    } else if (event.kind === "burst") burst(event.x, event.y, event.width, juices[event.colour]!);
    else if (event.kind === "press") {
      // A little of its juice is pressed out through the cracks.
      const one = inside && creatures.find(({ id }) => id === inside.by);
      if (one) for (let i = 0; i < 2 + 7 * event.part ** 2; i++) { const way = 6.2832 * random(); drop(one.x + 0.5 * one.width * Math.cos(way), one.y + 0.5 * one.width * Math.sin(way), 2.6 * one.width * Math.cos(way), 2.6 * one.width * Math.sin(way), one.width * (0.02 + 0.03 * random()), 0.7 + 0.5 * random(), juices[one.colour]!); }
    } else if (event.kind === "sock" && event.state === "done") {
      const [x, y] = nose(you);
      pushes.push({ x, y, strong: 2.5 * you.width, wide: 0.6 * you.width, age: 0 });
      for (let i = 0; i < 6; i++) bubble(x, y, you.width * (0.03 + 0.06 * random()));
    } else if (event.kind === "spat" || event.kind === "bump") for (let i = 0; i < 5; i++) bubble(you.x, you.y, you.width * (0.03 + 0.05 * random()));
    else if (event.kind === "rush") pushes.push({ x: you.x, y: you.y, strong: 3 * you.width, wide: you.width, age: 0 });
  }
  // ---- What the current does to small ones, and to weed
  const weed = createWeeds(flow), tumbles = new Map<number, number>(), spins = new Map<number, number>();
  function tumble({ creatures, you }: Truth, dt: number): void {
    const isCalm = draw.much < 0.05 && !large.width;
    if (isCalm && !tumbles.size) return;
    for (const one of creatures) {
      if (one.heldBy || one.fit !== "food") continue;
      flow(one.x, one.y, speeds);
      const strong = clamp((Math.hypot(...speeds) / you.width - 1.6) / 3), was = tumbles.get(one.id) ?? 0;
      if (!strong && !was) continue;
      let spin = spins.get(one.id) ?? 0;
      // Over and over as long as it is strong, and then upright again, the short way.
      const upright = 6.2832 * Math.round(was / 6.2832);
      spin += (strong > 0.05 ? (Math.sign(speeds[0]) * -(5 + 6 * one.seed) * strong - spin) * 3 : 26 * (upright - was) - 6 * spin) * dt;
      const now = was + spin * dt;
      if (!strong && Math.abs(now - upright) < 0.02 && Math.abs(spin) < 0.1) tumbles.delete(one.id), spins.delete(one.id);
      else tumbles.set(one.id, now), spins.set(one.id, spin);
    }
    if (tumbles.size > 60) tumbles.clear(), spins.clear();
  }
  const speeds: [number, number] = [0, 0];
  function move(list: Floats, dt: number, follows: number, rises: number): void {
    const { data } = list, part = ease(dt, follows);
    for (let i = list.count - 1; i >= 0; i--) {
      const a = EACH * i;
      if ((data[a + AGE]! += dt) >= data[a + LIFE]!) { list.count--, data.copyWithin(a, EACH * list.count, EACH * (list.count + 1)); continue; }
      flow(data[a + X]!, data[a + Y]!, speeds);
      data[a + VX]! += (speeds[0] - data[a + VX]!) * part, data[a + VY]! += (speeds[1] + rises * unit - data[a + VY]!) * part;
      data[a + X]! += data[a + VX]! * dt, data[a + Y]! += data[a + VY]! * dt;
    }
  }

  return {
    clouds, drops, bubbles, flow, grains, rings, weeds: weed.shown, tumbles,
    step(dt, truth, events) {
      const { you } = truth;
      if (events.some(({ kind }) => kind === "arrived")) {
        const by = unit / you.width;
        for (const { data, count } of [clouds, drops, bubbles, grains, rings]) for (let i = 0; i < count; i++) for (const k of [X, Y, VX, VY, SIZE]) data[EACH * i + k]! /= by;
        pushes.length = 0;
      }
      time += dt, unit = you.width;
      for (const event of events) happens(event, truth);
      const { giant, view, creatures } = truth, body = creatures.find(({ id }) => id === giant.id && giant.id > 0);
      draw.side = giant.side, draw.much += ((giant.state === "current" ? 1 : 0) - draw.much) * ease(dt, giant.state === "current" ? 0.7 : 1.1);
      large.width = body && !body.heldBy ? body.width : 0;
      if (body) large.x = body.x, large.y = body.y, large.vx = body.speed * Math.cos(body.heading);
      // Behind you the water ripples, now to one side, now to the other. And a flick gives a puff.
      const fast = you.speed / you.width, cos = Math.cos(you.heading), sin = Math.sin(you.heading);
      flicked += dt;
      if (!you.heldBy && !you.sockOf && truth.phase === "running") {
        if (fast - was > 2.3 && fast > 4 && flicked > 0.7) flicked = 0, puff(you);
        for (wake += fast > 2 ? you.speed * dt : 0; wake > 0.62 * you.width; wake -= 0.62 * you.width) side = -side, ring(you.x - 1.05 * you.width * cos - side * 0.16 * you.width * sin, you.y - 1.05 * you.width * sin + side * 0.16 * you.width * cos, you.width * (0.13 + 0.016 * fast), 0.8);
      }
      was += (fast - was) * ease(dt, 0.12);
      // Specks everywhere, so that one sees the water move, and sand where it runs over the ground.
      for (specks += dt * 16; specks > 1; specks--) grain(view.x + view.wide * (1.1 * random() - 0.55), view.y + view.tall * (1.1 * random() - 0.55), 0, 0, view.tall * (0.0011 + 0.0018 * random()), 3 + 3 * random(), SPECK);
      const runs = draw.much + (large.width ? clamp(1.6 - (large.y - 0.5 * large.width) / large.width) * clamp(Math.abs(large.vx) / (2 * unit)) : 0);
      if (runs > 0.1 && view.y - 0.5 * view.tall < 3) for (let n = runs * dt * 60 * random() * 2.6; n > random(); n--) { const x = large.width ? large.x - 1.2 * large.width * (random() - 0.1) * Math.sign(large.vx || 1) : view.x + view.wide * (random() - 0.5); grain(x, groundAt(x), draw.side * unit * 2, unit * (0.8 + 2.4 * random()), unit * (0.025 + 0.045 * random()), 1 + 1.4 * random(), SAND); }
      if (draw.much > 0.3 && random() < dt * 22) bubble(view.x - draw.side * 0.55 * view.wide + view.wide * 0.6 * random() * draw.side, view.y + view.tall * (random() - 0.5), you.width * (0.04 + 0.08 * random()));
      swimmers.length = 0;
      for (const one of [you, ...truth.creatures]) if (!one.heldBy && one.width > 0.6 * you.width && swimmers.length < 8 && one.id !== giant.id) swimmers.push({ x: one.x, y: one.y, vx: one.speed * Math.cos(one.heading), vy: one.speed * Math.sin(one.heading), width: one.width });
      for (const push of pushes) push.age += dt;
      while (pushes[0] && pushes[0].age > 1.6) pushes.shift();
      // A few small ones behind whoever swims fast.
      trail += dt * clamp(you.speed / you.width - 4.5, 0, 6) * (you.rush > 0 ? 3.5 : 0.8);
      for (; trail > 1; trail--) bubble(you.x - 0.9 * you.width * Math.cos(you.heading), you.y - 0.9 * you.width * Math.sin(you.heading), you.width * (0.02 + 0.045 * random()));
      move(clouds, dt, 0.16, 0.05), move(drops, dt, 0.24, -0.25), move(bubbles, dt, 0.20, 1.3), move(grains, dt, 0.10, -0.10), move(rings, dt, 0.5, 0);
      weed.step(dt, truth, swimmers), tumble(truth, dt);
    },
  };
}
export const AT = { X, Y, SIZE, AGE, LIFE, RED, OWN } as const;
