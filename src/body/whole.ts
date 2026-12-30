import type { Creature } from "../contract.ts";
import { clamp, mix, smooth } from "../core.ts";
import { FEEL, JOINTS, type Body, type Lead } from "./body.ts";
import { ALONG, AROUND, LIP } from "./skin.ts";

// Whoever has been swallowed whole, like a sock: it lies in the other one just as it lay under the skin, and is drawn inwards until it has melted.

  /** It is drawn inwards within so many seconds, its tail so much later than its nose, to this place along the belly. Its head comes back in such a part of that time, and is laid close at once: a snout or a horn would stick out through your face. */
const DRAWN = { goes: 0.52, later: 0.12, middle: 0.40, sooner: 0.72, tucks: 0.62, within: 0.13 } as const;
/** So much smaller its head is just now. */
export const tucked = ({ age, part }: NonNullable<Body["drawn"]>): number => DRAWN.tucks * smooth(0, DRAWN.within, age) * (1 - part);
export interface Taken { one: Creature; readonly body: Body; readonly lead: Lead; readonly row: number; age: number; readonly isGreat: boolean }
/** Whoever was swallowed whole is so wide in your belly at most, and so long, in your widths. It bursts there into its colour after so many seconds. A great fish becomes light more slowly: from when, and within what time. */
const WHOLE = { wide: 0.46, long: 0.72, pops: 0.84, glows: 0.45, flows: 0.95 } as const;
/** It is in `host` from now on. Nothing of it moves by that. */
export function goesInto(body: Body, host: Body): void {
    const from = new Float64Array(4 * JOINTS), w = host.width;
    for (let i = 0; i < JOINTS; i++) {
      const x = body.at[2 * i]!, y = body.at[2 * i + 1]!, z = body.deep[i]!;
      let s = 0, least = Infinity;
      for (let n = 0; n <= 60; n++) { const [px, py, pz] = host.place(n / 60), far = Math.hypot(px - x, py - y, pz - z); if (far < least) least = far, s = n / 60; }
      const [px, py, pz] = host.place(s), { ox, oy, oz, ax, ay, az } = host.frame(s), dx = (x - px) / w, dy = (y - py) / w, dz = (z - pz) / w;
      from.set([s, dx * ax + dy * ay + dz * az, dx * ox + dy * oy + dz * oz, dx * (ay * oz - az * oy) + dy * (az * ox - ax * oz) + dz * (ax * oy - ay * ox)], 4 * i);
    }
    body.drawn = { host, from, wide: [body.width / w, Math.min(WHOLE.wide, WHOLE.long / body.skin.long)], age: 0, part: 0 }, body.within = null, host.filled = body;
  }
  /** Along the spine of the one that it is in, nearer to its belly and shorter, its nose first and its tail last. */
export function sinks(body: Body, dt: number): void {
    const drawn = body.drawn!, { host, from, wide: [first, last] } = drawn, { lay } = body, { goes, later, middle, sooner } = DRAWN;
    drawn.age += dt, drawn.part = smooth(0, 1, drawn.age / goes);
    const w = host.width, half = (0.5 * last * (1 - body.melts) * body.skin.long * w) / host.long, a = from[0]!, b = from[4 * (JOINTS - 1)]!;
    body.size.at = w * mix(first, last, drawn.part) * (1 - body.melts), body.size.speed = 0, body.stretch.at *= Math.exp(-dt / (0.4 * goes)), body.stretch.speed = 0;
    for (let i = 0; i < JOINTS; i++) {
      const part = smooth(0, 1, (drawn.age - (later * i) / (JOINTS - 1)) / (goes * mix(sooner, 1, smooth(0, 8, i)))), s = mix(from[4 * i]!, middle + half * (2 * ((from[4 * i]! - a) / (b - a || 1)) - 1), part), [x, y, z] = host.place(s), { ox, oy, oz, ax, ay, az } = host.frame(s), k = w * (1 - part), ahead = k * from[4 * i + 1]!, up = k * from[4 * i + 2]!, side = k * from[4 * i + 3]!;
      body.at[2 * i] = lay[3 * i] = x + ahead * ax + up * ox + side * (ay * oz - az * oy), body.at[2 * i + 1] = lay[3 * i + 1] = y + ahead * ay + up * oy + side * (az * ox - ax * oz), body.deep[i] = lay[3 * i + 2] = z + ahead * az + up * oz + side * (ax * oy - ay * ox);
      // It keeps the side that it showed: one that is flat would turn its edge to whoever looks.
    }
    // Under a skin it has no face, only its colour. And its fins lie down against it, those of its tail last.
    for (let i = 0; i < ALONG; i++) { const s = i / (ALONG - 1), want = 0.85 * (body.skin.isFlat ? 1 : smooth(0.45, 0.80, s)) * smooth(0, 0.6 * goes, drawn.age - 0.6 * goes * s); body.covers[i] = -1, body.folds[i] = Math.max(body.folds[i]!, want); }
  }

/** Its skin lies close around what it has swallowed whole, wherever that is just now. */
export function fills(body: Body, prey: Body): void {
      const { held, skin } = body, w = body.width, { from, part } = prey.drawn!, a = mix(from[0]!, DRAWN.middle, part), b = mix(from[4 * (JOINTS - 1)]!, DRAWN.middle, part), half = (0.5 * prey.skin.long * prey.width * part) / body.long, first = a - half, last = b + half;
      for (let i = 0; i < ALONG; i++) {
        const there = (i / (ALONG - 1) - first) / (last - first || 1);
        // Around it there is only a thin wall, so that one sees it until it has melted.
        body.covers[i] = Math.max(body.covers[i]!, 0.80 * smooth(-0.12, 0.08, there) * smooth(1.12, 0.92, there) * (1 - 0.9 * smooth(0.2, 0.9, prey.glow)));
        if (there < 0 || there > 1) continue;
        const u = there * (ALONG - 1), n = Math.min(ALONG - 2, Math.floor(u)), t = u - n;
        for (let k = 0; k < AROUND; k++) { const j = AROUND * i + k; held[j] = Math.max(held[j]!, (mix(prey.thick(n, k), prey.thick(n + 1, k), t) * prey.width * 1.04) / w + 0.03 - skin.radius[j]!); }
      }
    }

/** Its back turns round its spine to where it belongs, from where that of the other one was, all of it the same way round. It never changes sides at once. */
export function turnsBack(backs: Float64Array, i: number, [ax, ay, az]: Three, [tx, ty, tz]: Three, dt: number): Three {
  const px = backs[i]!, py = backs[i + 1]!, pz = backs[i + 2]!, on = px * tx + py * ty + pz * tz, across = ax * (py * tz - pz * ty) + ay * (pz * tx - px * tz) + az * (px * ty - py * tx), angle = Math.atan2(across, on);
  const turn = (angle < -2.6 ? angle + 2 * Math.PI : angle) * (1 - Math.exp(-dt / (0.32 * FEEL.drawn.settles))), cos = Math.cos(turn), sin = Math.sin(turn), dot = (px * ax + py * ay + pz * az) * (1 - cos);
  return [px * cos + (ay * pz - az * py) * sin + ax * dot, py * cos + (az * px - ax * pz) * sin + ay * dot, pz * cos + (ax * py - ay * px) * sin + az * dot];
}
type Three = readonly [number, number, number];

/** A great one lights up and becomes your light, any other bursts into its colour. */
export function melts(taken: readonly Taken[], you: Body, dt: number, writes: (its: Taken) => void, gone: (its: Taken) => void): void {
  for (const its of [...taken]) {
    const { body, one, isGreat } = its;
    its.age += dt;
    const flows = isGreat ? smooth(WHOLE.glows, WHOLE.glows + WHOLE.flows, its.age) : smooth(0.7 * WHOLE.pops, WHOLE.pops, its.age), [x, y] = body.place(0.5);
    body.glow = Math.max(body.glow, 0.9 * flows), (body.melts = isGreat ? smooth(0.45, 1, flows) : 0.45 * flows), (its.one = { ...one, x, y, width: body.width });
    if (flows < 1) writes(its);
    else (you.glow = Math.min(1, you.glow + (isGreat ? 0.34 : 0.40))), gone(its);
  }
}

/** The golden tip of an arm: your lips part as it comes near, hold it, and pull at it until it snaps off. */
export function nips(you: Body, arm: Body, one: Creature | undefined, isFree: boolean, width: number): void {
  const isNear = isFree && one?.mood === "sleepy" && one.arms !== 0, [x, y] = arm.place(0), far = isNear ? Math.hypot(x - you.lipX, y - you.lipY) / width : 9, held = isNear ? one.held : 0, { looks } = you;
  arm.pulled = held > 0 ? { x: you.lipX, y: you.lipY, much: smooth(0, 0.6, held) } : null;
  const parts = Math.max(smooth(1.5, 0.5, far), smooth(0, 0.25, held));
  if (parts > looks.open) (looks.open = parts), (looks.gape = mix(0.17, 0.10, smooth(0.6, 1, held)));
}

/** How often a second one comes to lie along somebody whom it is pulled over. */
const PULLS = 1.6;
/** It begins to stretch over another one, from where its lips are now. */
export function begins(body: Body, prey: Body, /** So far along the other one its body goes: one that has lost its arms is shorter than its spine. */ ends = 1): void {
  let start = ends, least = Infinity;
  for (let s = 0.55; s <= ends + 1e-4; s += 0.03) { const [x, y] = prey.place(s), far = Math.hypot(x - body.at[0]!, y - body.at[1]!); if (far < least) least = far, start = s; }
  body.over = { prey, part: 0, from: body.long, start }, body.isHeld = true;
}

/** Over another one like a sock: the mouth runs along that from its tail to its nose, and what is over it lies as it lies. What has not got there yet hangs on in line with that tail. */
export function pulls(body: Body, dt: number): void {
  const { prey, part, from, start } = body.over!, { lay, tops } = body, full = prey.long * 1.06, long = mix(from, full, smooth(-0.15, 1.15, part)), rim = prey.long * mix(start, -0.03, part), link = long / (JOINTS - 1);
  body.stretch.at = long / (body.skin.long * body.width) - 1 - body.blown, body.stretch.speed = 0;
  const [endX, endY, endZ] = prey.place(1), [beforeX, beforeY, beforeZ] = prey.place(0.8), size = Math.hypot(endX - beforeX, endY - beforeY, endZ - beforeZ) || 1;
  for (let i = 0; i < JOINTS; i++) {
    const there = (rim + i * link) / prey.long, [x, y, z] = prey.place(there), out = (Math.max(0, there - 1) * prey.long) / size;
    lay[3 * i] = x + out * (endX - beforeX), lay[3 * i + 1] = y + out * (endY - beforeY), lay[3 * i + 2] = z + out * (endZ - beforeZ);
    const { ox, oy, oz } = prey.frame(there), soon = 1 - Math.exp(-dt / 0.08);
    tops[3 * i]! += (ox - tops[3 * i]!) * soon, tops[3 * i + 1]! += (oy - tops[3 * i + 1]!) * soon, tops[3 * i + 2]! += (oz - tops[3 * i + 2]!) * soon;
  }
  body.lies(PULLS, dt);
}


/** While it is over somebody its skin lies on that one, and its lip is an elastic ring. */
export function covers(body: Body): void {
  const { held, skin } = body, w = body.width;
  const { prey, part, start } = body.over!, rim = prey.long * mix(start, -0.03, part), long = body.long, pw = prey.width;
  for (let i = 0; i < ALONG; i++) {
    const there = (rim + (i / (ALONG - 1)) * long) / prey.long;
    if (there > 1.02) break;
    body.covers[i]! += (smooth(1.0, 0.90, there) - body.covers[i]!) * 0.25;
    const u = clamp(there) * (ALONG - 1), a = Math.min(ALONG - 2, Math.floor(u)), t = u - a;
    for (let k = 0; k < AROUND; k++) held[AROUND * i + k] = (mix(prey.thick(a, k), prey.thick(a + 1, k), t) * pw * 1.05 + 0.045 * w) / w - skin.radius[AROUND * i + k]!;
  }
  // Its lip is an elastic ring: round and even, and always close around what it has reached.
  const u = clamp(rim / prey.long + 0.03) * (ALONG - 1), a = Math.min(ALONG - 2, Math.floor(u));
  let ring = 0;
  for (let k = 0; k < AROUND; k++) ring = Math.max(ring, mix(prey.thick(a, k), prey.thick(a + 1, k), u - a));
  const wide = Math.max(0.13, (ring * pw * 1.02) / w) - LIP, soon = 0.09;
  for (let j = 0; j < 4 * AROUND; j++) body.out[j]! += (wide - body.out[j]!) * soon, body.speed[j] = 0, held[j] = -9;
  // What it has reached of the other one is laid together, just before the rim gets there.
  // And nobody sees a face through the veil: where that has got to, the other one is only colour.
  for (let i = 0; i < ALONG; i++) prey.covers[i] = -Math.max(-prey.covers[i]!, smooth(rim - 0.24 * pw, rim - 0.06 * pw, (i / (ALONG - 1)) * prey.long));
  for (let i = 0; i < ALONG; i++) { const s = i / (ALONG - 1), want = (prey.skin.isFlat ? 0.72 : 0.80 * smooth(0.74, 0.86, s)) * smooth(rim - 0.35 * pw, rim + 0.05 * pw, s * prey.long); prey.folds[i]! += (want - prey.folds[i]!) * 0.22; }
}

/** It has pulled itself over the other one, and is going to be that large. Nothing moves by that: from as wide and as long as it is just now it goes over to what it is by itself. */
export function takesOver(body: Body, lead: Lead): void {
  body.settles = { age: 0, long: body.long, was: body.width }, body.over = null, body.closes = 1, body.pushX = body.pushY = 0, body.stands(lead), body.isHeld = true;
  for (let j = 0; j < body.speed.length; j++) body.speed[j]! *= 0.15;
}


/** It goes over from as wide and as long as it was over somebody to what it is by itself. */
export function settles(body: Body, width: number, dt: number): void {
  const { stretch } = body, its = body.settles!, part = smooth(0, 1, (its.age += dt) / FEEL.drawn.settles);
  body.size.at = mix(its.was, width, part), body.size.speed = 0;
  stretch.at = mix(its.long, body.skin.long * width, part) / (body.skin.long * body.size.at) - 1, stretch.speed = 0;
  if (part >= 1) body.settles = null;
}
/** Somebody has its nose between the lips: that goes there, and what is behind it bends after. All of it still has to be moved by `offX` and `offY`. */
export function bends({ pulled, lay }: Body, offX: number, offY: number): void {
  const { x, y, much } = pulled!, dx = much * (x - (lay[0]! + offX)), dy = much * (y - (lay[1]! + offY));
  for (let i = 0; i < 5; i++) { const near = (1 - i / 5) ** 2; lay[3 * i]! += dx * near, lay[3 * i + 1]! += dy * near; }
}
/** Its skin tears all over and flies apart, first where it was pushed last: at a place along it, and that way round. */
export function bursts(body: Body, s: number, turn: number): void {
  body.bursts = 0, body.within = null;
  for (let j = 0; j < body.speed.length; j++) {
    const along = ((Math.floor(j / AROUND) / (ALONG - 1) - s) * body.skin.long) / 0.45, off = Math.abs((j % AROUND) - (turn / 6.2832) * AROUND) % AROUND, aside = Math.min(off, AROUND - off) / 2.4;
    body.speed[j] = FEEL.strain.flies * (0.7 + 0.6 * Math.abs(Math.sin(12.9 * j))) * (0.45 + 1.7 * Math.exp(-along * along - aside * aside));
  }
}
