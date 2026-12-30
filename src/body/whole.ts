import { clamp, mix, smooth } from "../core.ts";
import type { Creature, Shape, Truth } from "../contract.ts";
import { FEEL, JOINTS, type Body, type Lead } from "./body.ts";
import { ALONG, AROUND, LIP } from "./skin.ts";

// Somebody swallowed whole, like a sock: one stretches over it from its tail to its nose, it keeps its body, is drawn inwards under the skin of whoever has it, and that one goes over to what it is by itself. It is fetched while one plays the first place.

/** Whoever was swallowed whole is so wide in your belly at most, and so long, in your widths. It bursts there into its colour after so many seconds. A great fish becomes light more slowly: from when, and within what time. */
const WHOLE = { wide: 0.46, long: 0.72, pops: 0.84, glows: 0.45, flows: 0.95 } as const;
/** Whoever is in you like that, for how long, and whether it is a great fish. */
export interface Taken { one: Creature; readonly body: Body; readonly lead: Lead; readonly row: number; age: number; readonly isGreat: boolean }

/** It is in `host` from now on. Nothing of it moves by that. */
export function goesInto(one: Body, host: Body): void {
  const from = new Float64Array(4 * JOINTS), w = host.width;
  for (let i = 0; i < JOINTS; i++) {
    const x = one.at[2 * i]!, y = one.at[2 * i + 1]!, z = one.deep[i]!;
    let s = 0, least = Infinity;
    for (let n = 0; n <= 60; n++) { const [px, py, pz] = host.place(n / 60), far = Math.hypot(px - x, py - y, pz - z); if (far < least) least = far, s = n / 60; }
    const [px, py, pz] = host.place(s), { ox, oy, oz, ax, ay, az } = host.frame(s), dx = (x - px) / w, dy = (y - py) / w, dz = (z - pz) / w;
    from.set([s, dx * ax + dy * ay + dz * az, dx * ox + dy * oy + dz * oz, dx * (ay * oz - az * oy) + dy * (az * ox - ax * oz) + dz * (ax * oy - ay * ox)], 4 * i);
  }
  one.drawn = { host, from, wide: [one.width / w, Math.min(WHOLE.wide, WHOLE.long / one.skin.long)], age: 0, part: 0 }, one.within = null, host.filled = one;
}

/** Along the spine of the one that it is in, nearer to its belly and shorter, its nose first and its tail last. */
export function sinks(one: Body, dt: number): void {
  const drawn = one.drawn!, { host, from, wide: [first, last] } = drawn, { lay } = one, { goes, later, middle, sooner } = FEEL.drawn;
  drawn.age += dt, drawn.part = smooth(0, 1, drawn.age / goes);
  const w = host.width, half = (0.5 * last * (1 - one.melts) * one.skin.long * w) / host.long, a = from[0]!, b = from[4 * (JOINTS - 1)]!;
  one.size.at = w * mix(first, last, drawn.part) * (1 - one.melts), one.size.speed = 0, one.stretch.at *= Math.exp(-dt / (0.4 * goes)), one.stretch.speed = 0;
  for (let i = 0; i < JOINTS; i++) {
    const part = smooth(0, 1, (drawn.age - (later * i) / (JOINTS - 1)) / (goes * mix(sooner, 1, smooth(0, 8, i)))), s = mix(from[4 * i]!, middle + half * (2 * ((from[4 * i]! - a) / (b - a || 1)) - 1), part), [x, y, z] = host.place(s), { ox, oy, oz, ax, ay, az } = host.frame(s), k = w * (1 - part), ahead = k * from[4 * i + 1]!, up = k * from[4 * i + 2]!, side = k * from[4 * i + 3]!;
    one.at[2 * i] = lay[3 * i] = x + ahead * ax + up * ox + side * (ay * oz - az * oy), one.at[2 * i + 1] = lay[3 * i + 1] = y + ahead * ay + up * oy + side * (az * ox - ax * oz), one.deep[i] = lay[3 * i + 2] = z + ahead * az + up * oz + side * (ax * oy - ay * ox);
    // It keeps the side that it showed: one that is flat would turn its edge to whoever looks.
  }
  // Under a skin it has no face, only its colour. And its fins lie down against it, those of its tail last.
  for (let i = 0; i < ALONG; i++) { const s = i / (ALONG - 1), want = 0.85 * (one.skin.isFlat ? 1 : smooth(0.45, 0.80, s)) * smooth(0, 0.6 * goes, drawn.age - 0.6 * goes * s); one.covers[i] = -1, one.folds[i] = Math.max(one.folds[i]!, want); }
}

/** From as wide and long as it was over that one it goes over to what it is by itself. */
export function settles(one: Body, lead: Lead, dt: number): void {
  const { stretch } = one, settles = one.settles!, part = smooth(0, 1, (settles.age += dt) / FEEL.drawn.settles);
  one.size.at = mix(settles.was, lead.width, part), one.size.speed = 0;
  stretch.at = mix(settles.long, one.skin.long * lead.width, part) / (one.skin.long * one.size.at) - 1, stretch.speed = 0;
  if (part >= 1) one.settles = null;
}

/** Its nose is held between the lips of somebody. `midX` and `midY`: how far its middle is off where it is laid. */
export function pulls(one: Body, lead: Lead, midX: number, midY: number): void {
  const { lay } = one;
  // Somebody has its nose between the lips: that goes there, and what is behind it bends after.
  const { x, y, much } = one.pulled!, dx = much * (x - (lay[0]! + lead.x - midX)), dy = much * (y - (lay[1]! + lead.y - midY));
  for (let i = 0; i < JOINTS; i++) { const near = Math.max(0, 1 - i / 5) ** 2; lay[3 * i]! += dx * near, lay[3 * i + 1]! += dy * near; }
}

/** Its skin lies close around whom it has swallowed whole. */
export function around(one: Body): void {
  const { held, skin } = one, w = one.width;
  // Its skin lies close around what it has swallowed whole, wherever that is just now.
  const prey = one.filled!, { from, part } = prey.drawn!, a = mix(from[0]!, FEEL.drawn.middle, part), b = mix(from[4 * (JOINTS - 1)]!, FEEL.drawn.middle, part), half = (0.5 * prey.skin.long * prey.width * part) / one.long, first = a - half, last = b + half;
  for (let i = 0; i < ALONG; i++) {
    const there = (i / (ALONG - 1) - first) / (last - first || 1);
    // Around it there is only a thin wall, so that one sees it until it has melted.
    one.covers[i] = Math.max(one.covers[i]!, 0.80 * smooth(-0.12, 0.08, there) * smooth(1.12, 0.92, there) * (1 - 0.9 * smooth(0.2, 0.9, prey.glow)));
    if (there < 0 || there > 1) continue;
    const u = there * (ALONG - 1), n = Math.min(ALONG - 2, Math.floor(u)), t = u - n;
    for (let k = 0; k < AROUND; k++) { const j = AROUND * i + k; held[j] = Math.max(held[j]!, (mix(girth(prey, n, k, 1 - part), girth(prey, n + 1, k, 1 - part), t) * prey.width * 1.04) / w + 0.03 - skin.radius[j]!); }
  }
}

/** Where the back of a joint looks on its way to `t`, turned round its spine `a`. */
export function turnsBack(backs: Float64Array, k: number, ax: number, ay: number, az: number, tx: number, ty: number, tz: number, dt: number): readonly [number, number, number] {
  // Its back turns round its spine to where it belongs, from where that of the other one was, all of it the same way round. It never changes sides at once.
  const px = backs[k]!, py = backs[k + 1]!, pz = backs[k + 2]!, on = px * tx + py * ty + pz * tz, across = ax * (py * tz - pz * ty) + ay * (pz * tx - px * tz) + az * (px * ty - py * tx), angle = Math.atan2(across, on), turn = (angle < -2.6 ? angle + 2 * Math.PI : angle) * (1 - Math.exp(-dt / (0.32 * FEEL.drawn.settles)));
  const cos = Math.cos(turn), sin = Math.sin(turn), dot = (px * ax + py * ay + pz * az) * (1 - cos);
  return [px * cos + (ay * pz - az * py) * sin + ax * dot, py * cos + (az * px - ax * pz) * sin + ay * dot, pz * cos + (ax * py - ay * px) * sin + az * dot];
}

/** An arm of the kraken: its golden tip, for which your lips part as it comes near, which they hold, and at which they pull until it snaps off. It rolls that up as it winds up, reaches out, and lies there with only its tip curled when it has missed. */
export function tips(all: Iterable<{ readonly solved: { readonly id: number }; readonly body: Body }>, me: Body, { you, creatures, inside }: Truth): void {
  for (const { solved: { id }, body } of all) if (body.skin.rolls) {
    const one = creatures.find((other) => other.id === id), isNear = !!one && one.mood === "sleepy" && one.arms !== 0 && !inside && !you.sockOf, [tipX, tipY] = body.place(0), far = isNear ? Math.hypot(tipX - me.lipX, tipY - me.lipY) / you.width : 9, held = isNear ? one.held : 0, { looks } = me;
    body.pulled = held > 0 ? { x: me.lipX, y: me.lipY, much: smooth(0, 0.6, held) } : null;
    const parts = Math.max(smooth(1.5, 0.5, far), smooth(0, 0.25, held));
    if (parts > looks.open) looks.open = parts, looks.gape = mix(0.17, 0.10, smooth(0.6, 1, held));
    body.looks.open = one?.mood === "winds" ? smooth(0, 0.9, one.part) : one?.mood === "rushes" || one?.mood === "sleepy" ? 1 : 0.12, body.puffs = one?.mood === "winds" ? 0.3 + 0.7 * smooth(0, 0.7, one.part) : one?.mood === "rushes" || one?.mood === "sleepy" ? 0.16 * (1 - smooth(0, 0.6, one.held)) : 0.3;
  }
}

/** Those that you have swallowed whole melt in your belly. `writes` puts one into the picture, `pops` lets a colour burst into your juice, and `gone` frees its place. */
export function melt(taken: Taken[], me: Body, dt: number, writes: (one: Taken) => void, pops: (colour: number) => void, gone: (one: Taken) => void): void {
  for (const its of [...taken]) {
    const { body, one, isGreat } = its;
    its.age += dt;
    // A great one lights up and becomes your light, any other bursts into its colour.
    const flows = isGreat ? smooth(WHOLE.glows, WHOLE.glows + WHOLE.flows, its.age) : smooth(0.7 * WHOLE.pops, WHOLE.pops, its.age), [x, y] = body.place(0.5);
    body.glow = Math.max(body.glow, 0.9 * flows), (body.melts = isGreat ? smooth(0.45, 1, flows) : 0.45 * flows), its.one = { ...one, x, y, width: body.width };
    if (flows < 1) { writes(its); continue; }
    if (isGreat) me.glow = Math.min(1, me.glow + 0.34);
    else me.glow = Math.min(1, me.glow + 0.40), pops(one.colour);
    taken.splice(taken.indexOf(its), 1), gone(its);
  }
}

/** Over another one like a sock: the mouth runs along that from its tail to its nose, and what is over it lies as it lies. What has not got there yet hangs on in line with that tail. */
export function pull(one: Body, dt: number): void {
  const { prey, part, from, start } = one.over!, { lay, tops } = one, full = prey.long * 1.06, long = mix(from, full, smooth(-0.15, 1.15, part)), rim = prey.long * mix(start, -0.03, part), link = long / (JOINTS - 1);
  one.stretch.at = long / (one.skin.long * one.width) - 1 - one.blown, one.stretch.speed = 0;
  const [endX, endY, endZ] = prey.place(1), [beforeX, beforeY, beforeZ] = prey.place(0.8), size = Math.hypot(endX - beforeX, endY - beforeY, endZ - beforeZ) || 1;
  for (let i = 0; i < JOINTS; i++) {
    const there = (rim + i * link) / prey.long, [x, y, z] = prey.place(there), out = (Math.max(0, there - 1) * prey.long) / size;
    const { ox, oy, oz } = prey.frame(there), up = rideAt(prey, there) * prey.width, soon = 1 - Math.exp(-dt / 0.08);
    lay[3 * i] = x + out * (endX - beforeX) + up * ox, lay[3 * i + 1] = y + out * (endY - beforeY) + up * oy, lay[3 * i + 2] = z + out * (endZ - beforeZ) + up * oz;
    tops[3 * i]! += (ox - tops[3 * i]!) * soon, tops[3 * i + 1]! += (oy - tops[3 * i + 1]!) * soon, tops[3 * i + 2]! += (oz - tops[3 * i + 2]!) * soon;
  }
}

/** Where the middle of a body is above its spine at each station, half as high and half as wide it is there, in its widths. The neck of a serpent rises, and its head lies wholly above that. */
interface Rides { readonly mid: Float32Array; readonly high: Float32Array; readonly wide: Float32Array }
const rides = new WeakMap<Body["skin"], Rides>();
function measures({ position, loose }: Shape, skin: Body["skin"]): Rides {
  const mid = new Float32Array(ALONG), high = new Float32Array(ALONG), wide = new Float32Array(ALONG), low = new Float32Array(ALONG).fill(9), top = new Float32Array(ALONG).fill(-9);
  if (loose) for (let i = 0; i < position.length / 3; i++) if (!loose[2 * i] && loose[2 * i + 1]! < 0.5) {
    const n = Math.round(((skin.nose - position[3 * i]!) / skin.long) * (ALONG - 1)), y = position[3 * i + 1]!;
    if (n >= 0 && n < ALONG) low[n] = Math.min(low[n]!, y), top[n] = Math.max(top[n]!, y), wide[n] = Math.max(wide[n]!, Math.abs(position[3 * i + 2]!));
  }
  // What lies about on its spine is left as it is.
  for (let i = 0; i < ALONG; i++) if (top[i]! > low[i]!) { const at = 0.5 * (low[i]! + top[i]!); (mid[i] = at * smooth(0.10, 0.22, Math.abs(at))), (high[i] = 0.5 * (top[i]! - low[i]!)); }
  return { mid, high, wide };
}
/** So far above its spine the middle of that body is, at a place from nose to tail. */
function rideAt(prey: Body, s: number): number { const its = rides.get(prey.skin); if (!its || s > 1) return 0; const u = clamp(s) * (ALONG - 1), a = Math.min(ALONG - 2, Math.floor(u)); return mix(its.mid[a]!, its.mid[a + 1]!, u - a); }
/** How far out its skin is there, seen from its own middle (`much` 1) or from its spine (0). */
function girth(prey: Body, i: number, k: number, much: number): number {
  const plain = prey.thick(i, k), its = rides.get(prey.skin), by = its ? much * smooth(0, 0.08, Math.abs(its.mid[i]!)) : 0;
  if (!by) return plain;
  const turn = (6.2832 * k) / AROUND, round = 1 / Math.hypot(Math.cos(turn) / Math.max(0.05, its!.high[i]!), Math.sin(turn) / Math.max(0.05, its!.wide[i]!));
  return mix(plain, round, by);
}

/** It begins to stretch over another one, from where its lips are now. */
export function begins(one: Body, prey: Body, isBare: boolean, shape: Shape): void {
  if (!rides.has(prey.skin)) rides.set(prey.skin, measures(shape, prey.skin));
  // The kraken without its arms is shorter than its spine.
  const ends = isBare ? 0.60 : 1;
  let start = ends, least = Infinity;
  for (let s = 0.55; s <= ends + 1e-4; s += 0.03) { const [x, y] = prey.place(s), far = Math.hypot(x - one.at[0]!, y - one.at[1]!); if (far < least) least = far, start = s; }
  one.over = { prey, part: 0, from: one.long, start }, one.isHeld = true;
}

/** Its skin over somebody: it lies close on that one, its lips are an elastic ring, and that one is laid together before them. */
export function over(one: Body): void {
  const { held, skin } = one, w = one.width;
  const { prey, part, start } = one.over!, rim = prey.long * mix(start, -0.03, part), long = one.long, pw = prey.width;
  for (let i = 0; i < ALONG; i++) {
    const there = (rim + (i / (ALONG - 1)) * long) / prey.long;
    if (there > 1.02) break;
    one.covers[i]! += (smooth(1.0, 0.90, there) - one.covers[i]!) * 0.25;
    const u = clamp(there) * (ALONG - 1), a = Math.min(ALONG - 2, Math.floor(u)), t = u - a;
    for (let k = 0; k < AROUND; k++) held[AROUND * i + k] = (mix(girth(prey, a, k, 1), girth(prey, a + 1, k, 1), t) * pw * 1.05 + 0.045 * w) / w - skin.radius[AROUND * i + k]!;
  }
  // Its lip is an elastic ring: round and even, and always close around what it has reached.
  const u = clamp(rim / prey.long + 0.03) * (ALONG - 1), a = Math.min(ALONG - 2, Math.floor(u));
  let ring = 0;
  for (let k = 0; k < AROUND; k++) ring = Math.max(ring, mix(girth(prey, a, k, 1), girth(prey, a + 1, k, 1), u - a));
  const wide = Math.max(0.13, (ring * pw * 1.02) / w) - LIP, soon = 0.09;
  for (let j = 0; j < 4 * AROUND; j++) one.out[j]! += (wide - one.out[j]!) * soon, one.speed[j] = 0, held[j] = -9;
  // What it has reached of the other one is laid together, just before the rim gets there.
  // And nobody sees a face through the veil: where that has got to, the other one is only colour.
  for (let i = 0; i < ALONG; i++) prey.covers[i] = -Math.max(-prey.covers[i]!, smooth(rim - 0.24 * pw, rim - 0.06 * pw, (i / (ALONG - 1)) * prey.long));
  for (let i = 0; i < ALONG; i++) { const s = i / (ALONG - 1), want = (prey.skin.isFlat ? 0.72 : 0.80 * smooth(0.74, 0.86, s)) * smooth(rim - 0.35 * pw, rim + 0.05 * pw, s * prey.long); prey.folds[i]! += (want - prey.folds[i]!) * 0.22; }
}

/** It has pulled itself over the other one, and is going to be that large. Nothing moves by that: from as wide and as long as it is just now it goes over to what it is by itself. */
export function takesOver(one: Body, lead: Lead): void {
  one.settles = { age: 0, long: one.long, was: one.width }, one.over = null, one.closes = 1, one.pushX = one.pushY = 0, one.stands(lead), one.isHeld = true;
  for (let j = 0; j < one.speed.length; j++) one.speed[j]! *= 0.15;
}
