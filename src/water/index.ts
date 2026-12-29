import type { Colour, Creature, GameEvent, Truth, Water } from "../contract.ts";
import { clamp, dice, ease } from "../core.ts";

/** So many clouds of juice, drops of it and bubbles there may be at once. */
export const MOST = { clouds: 260, drops: 110, bubbles: 90 } as const;
/** Numbers of each: where, how fast, how large, how old, how long it lives, its colour, and one of its own. */
const X = 0, Y = 1, VX = 2, VY = 3, SIZE = 4, AGE = 5, LIFE = 6, RED = 7, OWN = 10;
export const EACH = 11;

export interface Floats { readonly data: Float32Array; count: number }
export interface Clouds extends Water {
  /** What is drawn, `EACH` numbers for one. */
  readonly clouds: Floats;
  readonly drops: Floats;
  readonly bubbles: Floats;
}

/** Juice that billows, drops of it, bubbles, and how the water moves around all that swims. */
export function createWater(): Clouds {
  const random = dice(97), of = (most: number): Floats => ({ data: new Float32Array(EACH * most), count: 0 }), clouds = of(MOST.clouds), drops = of(MOST.drops), bubbles = of(MOST.bubbles);
  /** Water that was pushed away from somewhere, and somebody that drags it along. */
  const pushes: { x: number; y: number; strong: number; wide: number; age: number }[] = [], swimmers: { x: number; y: number; vx: number; vy: number; width: number }[] = [];
  let time = 0, trail = 0, unit = 1;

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
    clouds, drops, bubbles, flow, weeds: [], tumbles: new Map(),
    step(dt, truth, events) {
      const { you } = truth;
      if (events.some(({ kind }) => kind === "arrived")) {
        const by = unit / you.width;
        for (const { data, count } of [clouds, drops, bubbles]) for (let i = 0; i < count; i++) for (const k of [X, Y, VX, VY, SIZE]) data[EACH * i + k]! /= by;
        pushes.length = 0;
      }
      time += dt, unit = you.width;
      for (const event of events) happens(event, truth);
      swimmers.length = 0;
      for (const one of [you, ...truth.creatures]) if (!one.heldBy && one.width > 0.6 * you.width && swimmers.length < 8) swimmers.push({ x: one.x, y: one.y, vx: one.speed * Math.cos(one.heading), vy: one.speed * Math.sin(one.heading), width: one.width });
      for (const push of pushes) push.age += dt;
      while (pushes[0] && pushes[0].age > 1.6) pushes.shift();
      // A few small ones behind whoever swims fast.
      trail += dt * clamp(you.speed / you.width - 4.5, 0, 6) * (you.rush > 0 ? 3.5 : 0.8);
      for (; trail > 1; trail--) bubble(you.x - 0.9 * you.width * Math.cos(you.heading), you.y - 0.9 * you.width * Math.sin(you.heading), you.width * (0.02 + 0.045 * random()));
      move(clouds, dt, 0.16, 0.05), move(drops, dt, 0.24, -0.25), move(bubbles, dt, 0.20, 1.3);
    },
  };
}
export const AT = { X, Y, SIZE, AGE, LIFE, RED, OWN } as const;
