import type { Creature, Floating } from "../contract.ts";
import { clamp, dice, mix, smooth } from "../core.ts";
import type { Body } from "./body.ts";

/** So many float at once, for so many seconds until they have melted, and so long each is on its way in. */
const MOST = 8, MELTS = 9, SINKS = 0.38;
/** What is eaten comes before the lips, goes in between them and is in the belly after so many seconds. */
const COMES = 0.16, GOES = [0.12, 0.44] as const;
/** So many seconds after it was swallowed a meal pops and is only juice. */
export const POPS = 0.54;
type Meal = { -readonly [K in keyof Floating]: Floating[K] };
/** `u` along the body and `v` up are where it is in the belly. */
type Own = Meal & { vx: number; vy: number; age: number; size: number; fromX: number; fromY: number; depth: number; flows: number; /** So wide it may be as long as it has its shape, and so many seconds it keeps that. */ most: number; stays: number; u: number; v: number; turning: number; /** Half as wide the lips are for it. */ gape: number };

/** What one has swallowed floats in one: it hangs back when one is flung about, bumps, turns, and melts. All in widths of the body, along it and up. */
/** A meal that has got in bursts there: where that is along the body and up, how large it is, and its colour. */
export interface Pop { readonly u: number; readonly v: number; readonly size: number; readonly colour: number }

export class Belly {
  readonly pops: Pop[] = [];
  readonly meals: Own[] = [];
  private readonly random = dice(41);
  private wasX = 0; private wasY = 0; private isNew = true; private pushX = 0; private pushY = 0;

  /** `long` is how long its shape is, in its widths. The giant `stays` as it is for so many seconds, and then becomes light. */
  take({ kind, colour, x, y, width }: Pick<Creature, "kind" | "colour" | "x" | "y" | "width">, by: Creature, long = 1.6, stays = 0, turn = 0, gape = 0.27): void {
    const { random, meals } = this;
    meals.push({ by: by.id, kind, colour, x, y, z: 0, width, turn, gape, melted: 0, round: 0, glow: 0, flows: -1, most: Math.min(0.46, 0.70 / long), stays, seed: random(), vx: 1.2, vy: random() - 0.5, age: 0, size: width / by.width, fromX: x - by.x, fromY: y - by.y, depth: 0.5 * (random() - 0.5), u: 0.45, v: 0, turning: 2 * (random() - 0.5) });
    // The oldest one melts quickly when there are too many.
    if (meals.length > MOST) for (const old of meals.slice(0, meals.length - MOST)) old.age = Math.max(old.age, MELTS - 0.4);
  }
  /** All that is in there becomes light and colour, within so many seconds. */
  private takes = 0.4;
  flow(takes: number): void { this.takes = takes; for (const one of this.meals) if (one.flows < 0 && one.age >= one.stays) one.flows = 0; }
  shrinks(by: number): void { for (const one of this.meals) one.fromX /= by, one.fromY /= by, one.x /= by, one.y /= by, one.width /= by; this.isNew = true; }

  step(body: Body, by: Creature, dt: number): void {
    const { meals } = this, w = body.width, [mx, my] = body.place(0.40), { ox, oy, ax, ay } = body.frame(0.40), up = ax < 0 ? -1 : 1;
    // How it is flung about, along the body and across.
    const vx = this.isNew ? 0 : (mx - this.wasX) / dt, vy = this.isNew ? 0 : (my - this.wasY) / dt, soon = 1 - Math.exp(-dt / 0.06), aX = clamp((vx - this.pushX) / (dt * w), -50, 50) * soon, aY = clamp((vy - this.pushY) / (dt * w), -50, 50) * soon;
    this.pushX += (vx - this.pushX) * soon, this.pushY += (vy - this.pushY) * soon, this.wasX = mx, this.wasY = my, this.isNew = false;
    const back = -(aX * ax + aY * ay), down = -(aX * ox + aY * oy);
    for (let i = meals.length - 1; i >= 0; i--) {
      const one = meals[i]!, t = (one.age += dt);
      if (t >= MELTS) { meals.splice(i, 1); continue; }
      if (one.stays && t >= one.stays && one.flows < 0) one.flows = 0, this.takes = 1.1;
      if (!one.stays && t >= POPS * (one.size > 0.6 ? 2 : 1)) { this.pops.push({ u: one.u, v: one.v, size: one.size, colour: one.colour }), (body.glow = Math.min(1, body.glow + 0.25)), meals.splice(i, 1); continue; }
      one.melted = one.stays ? 0 : smooth(1.2, MELTS, t), one.round = one.stays ? 0 : smooth(0.16, 0.5, t);
      // It lights up, runs to the middle and is only colour.
      if (one.flows >= 0) { one.flows += dt / this.takes; if (one.flows >= 1) { body.glow = Math.min(1, body.glow + 0.34), meals.splice(i, 1); continue; } one.glow = smooth(0, 0.4, one.flows); }
      const is = one.width / w, place = one;
      // Each drifts about, sinks back to the middle, and none lies on another.
      one.vx += (0.55 * back - 3.0 * (place.u - (one.stays ? 0.09 : 0)) + 0.8 * Math.sin(1.1 * t + 6 * one.seed)) * dt, one.vy += (0.55 * down - 4.5 * (place.v + (one.stays ? 0.09 : 0)) + 0.7 * Math.cos(0.9 * t + 9 * one.seed)) * dt;
      for (const other of meals) if (other !== one) { const dx = place.u - other.u, dy = place.v - other.v, near = Math.hypot(dx, dy) || 0.01, least = 0.46 * (is + other.width / w); if (near < least) one.vx += (dx / near) * (least - near) * 60 * dt, one.vy += (dy / near) * (least - near) * 60 * dt; }
      const quiet = Math.exp(-2.6 * dt);
      one.vx *= quiet, one.vy *= quiet, place.u += one.vx * dt, place.v += one.vy * dt;
      // The wall of the belly.
      const roomU = Math.max(0.06, 0.50 - 0.4 * is), roomV = Math.max(0.05, 0.36 - 0.45 * is), out = Math.hypot(place.u / roomU, place.v / roomV);
      if (out > 1) { place.u /= out, place.v /= out; const n = [place.u / roomU ** 2, place.v / roomV ** 2] as const, long = Math.hypot(...n) || 1, hits = (one.vx * n[0] + one.vy * n[1]) / long; if (hits > 0) one.vx -= (1.3 * hits * n[0]) / long, one.vy -= (1.3 * hits * n[1]) / long; }
      const part = smooth(0, SINKS, t), inX = mx + w * (place.u * ax + place.v * ox + 1.6 * body.lags[0].at), inY = my + w * (place.u * ay + place.v * oy + 1.6 * body.lags[1].at);
      if (one.stays) one.x = mix(by.x + one.fromX, inX, part), one.y = mix(by.y + one.fromY, inY, part);
      else {
        // Never through the skin: first before the lips, wherever it was, and then straight in between them.
        const [lipX, lipY, wayX, wayY] = body.mouthAt(), comes = smooth(0, COMES, t), goes = smooth(GOES[0], GOES[1], t), before = w * (0.10 + 0.5 * Math.min(one.size, 1.7 * one.gape)), x = mix(by.x + one.fromX, lipX - before * wayX, comes), y = mix(by.y + one.fromY, lipY - before * wayY, comes);
        one.x = mix(x, inX, goes), one.y = mix(y, inY, goes);
      }
      one.z = w * one.depth * 0.3 * part;
      const most = mix(one.most, 0.46, one.round);
      one.width = w * Math.min(one.size, most) * (1 - 0.62 * one.melted) * mix(Math.max(1, one.size / most), Math.min(1, one.stays ? 1 : (1.75 * one.gape) / Math.min(one.size, most)), one.stays ? part : smooth(0, COMES, t)) * (1 - smooth(0.35, 1, one.flows));
      // The giant lies in there and rocks, all others turn over.
      if (one.stays) one.turn = Math.atan2(ay, ax) + 0.16 * Math.sin(1.7 * t);
      else if (t > GOES[1]) one.turn += (place.turning + 1.4 * one.vx) * dt * up;
    }
  }
}
