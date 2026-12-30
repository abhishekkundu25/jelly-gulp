import type { Creature, Floating } from "../contract.ts";
import { clamp, dice, mix, smooth, wrap } from "../core.ts";
import type { Body } from "./body.ts";
import type { Gulp } from "./face.ts";

/** So many float at once, for so many seconds until they have melted, and so long each is on its way in. */
const MOST = 8, MELTS = 9, SINKS = 0.38, /** The lips are so far before the middle of the head, in widths. */ LIPS = 0.42;
type Meal = { -readonly [K in keyof Floating]: Floating[K] };
/** `u` along the body and `v` up are where it is in the belly. */
type Own = Meal & { vx: number; vy: number; age: number; size: number; fromX: number; fromY: number; depth: number; flows: number; /** So wide it may be as long as it has its shape, and so many seconds it keeps that. */ most: number; stays: number; u: number; v: number; turning: number; /** The story of how it is eaten, if it is not somebody over whom you were pulled. */ gulp: Gulp | null; /** How long its shape is, in its widths. */ long: number };

/** What one has swallowed floats in one: it hangs back when one is flung about, bumps, turns, and melts. All in widths of the body, along it and up. */
/** A meal that has got in bursts there: where that is along the body and up, how large it is, and its colour. */
export interface Pop { readonly u: number; readonly v: number; readonly size: number; readonly colour: number }

export class Belly {
  readonly pops: Pop[] = [];
  readonly meals: Own[] = [];
  private readonly random = dice(41);
  private wasX = 0; private wasY = 0; private isNew = true; private pushX = 0; private pushY = 0;

  /** `long` is how long its shape is, in its widths. The giant `stays` as it is for so many seconds, and then becomes light. */
  take({ kind, colour, x, y, width }: Pick<Creature, "kind" | "colour" | "x" | "y" | "width">, by: Creature, long = 1.6, stays = 0, gulp: Gulp | null = null): void {
    const { random, meals } = this;
    meals.push({ by: by.id, kind, colour, x, y, z: 0, width, turn: gulp?.turn ?? 0, gulp, long, pull: [0, 0], melted: 0, round: 0, glow: 0, flows: -1, most: Math.min(0.46, 0.70 / long), stays, seed: random(), vx: 1.2, vy: random() - 0.5, age: 0, size: width / by.width, fromX: x - by.x, fromY: y - by.y, depth: 0.5 * (random() - 0.5), u: 0.45, v: 0, turning: 2 * (random() - 0.5) });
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
      if (one.gulp ? t >= one.gulp.pop : !one.stays && t >= 0.84) { this.pops.push({ u: one.u, v: one.v, size: one.size, colour: one.colour }), (body.glow = Math.min(1, body.glow + (0.16 + 0.28 * Math.min(one.size, 1)) * (1 + 0.10 * Math.min(6, one.gulp?.event.row ?? 0)))), meals.splice(i, 1); continue; }
      one.melted = one.stays ? 0 : smooth(1.2, MELTS, t), one.round = one.stays ? 0 : one.gulp ? 0.9 * smooth(0.75 * one.gulp.snap, one.gulp.pop, t) : smooth(0.04, 0.45, t);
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
      const most = mix(one.most, 0.46, one.round);
      if (one.gulp) this.goes(one, one.gulp, body, by, inX, inY);
      else one.x = mix(by.x + one.fromX, inX, part), one.y = mix(by.y + one.fromY, inY, part), one.width = w * Math.min(one.size, most) * (1 - 0.62 * one.melted) * mix(Math.max(1, one.size / most), 1, part) * (1 - smooth(0.35, 1, one.flows));
      one.z = w * one.depth * 0.3 * part;
      // The giant lies in there and rocks, all others turn over.
      if (one.stays) one.turn = Math.atan2(ay, ax) + 0.16 * Math.sin(1.7 * t);
      else if (!one.gulp) one.turn += (place.turning + 1.4 * one.vx) * dt * up;
    }
  }
  /**
   * Never through the skin, nor over the face. Its nose and its tail each run round the outside of the head to the lips, the nose ahead, so that it turns there by itself and is
   * pulled long like a noodle. At the snap all of it is in the mouth, short and thick. Then it goes down with the bulge.
   */
  private goes(one: Own, { snap, pop, turn, meets }: Gulp, body: Body, by: Creature, inX: number, inY: number): void {
    const w = body.width, [lipX, lipY, wayX, wayY] = body.mouthAt(), pulls = clamp(one.age / snap), down = clamp((one.age - snap) / (pop - snap)), headX = lipX + LIPS * w * wayX, headY = lipY + LIPS * w * wayY, front = Math.atan2(-wayY, -wayX);
    const nose = smooth(0, meets, pulls), tail = smooth(0.1, 1, pulls) ** 0.8, high = mix(one.size, Math.min(one.size, one.most * 1.3), nose), deep = (0.10 + 0.32 * Math.min(high, 0.5)) * smooth(meets, 1, pulls);
    const end = (part: number, goes: number, into: number): readonly [number, number] => {
      const x = by.x + one.fromX + part * w * one.size * one.long * Math.cos(turn) - headX, y = by.y + one.fromY + part * w * one.size * one.long * Math.sin(turn) - headY, off = wrap(Math.atan2(y, x) - front) * (1 - goes), far = Math.hypot(x, y) / w;
      // The head is thicker beside its lips than before them.
      const least = LIPS + (0.10 + 0.5 * high) * smooth(0, 0.6, Math.abs(off)), r = w * mix(far, Math.max(least, mix(far, LIPS, goes)), smooth(0, 0.3, goes));
      return [headX + r * Math.cos(front + off) + into * w * wayX, headY + r * Math.sin(front + off) + into * w * wayY];
    };
    const [noseX, noseY] = end(0.5, nose, deep), [tailX, tailY] = end(-0.5, tail, -0.02), is = Math.hypot(noseX - tailX, noseY - tailY) / w;
    // Where the two ends pass each other one looks at it from before, and there it has no way.
    one.turn += wrap(Math.atan2(noseY - tailY, noseX - tailX) - one.turn) * (pulls < 1 ? Math.min(1, 4 * is) : 0), one.isOut = pulls < 0.7 * meets;
    const thick = Math.min(high * Math.min(1.15, Math.sqrt((one.size * one.long) / Math.max(0.12, is))), mix(high, 0.38, nose)), settles = smooth(0, 0.45, down), x = 0.5 * (noseX + tailX), y = 0.5 * (noseY + tailY);
    // It keeps its volume, as far as the opening lets it.
    one.width = w * mix(thick, Math.min(one.size, 0.40), settles), one.x = mix(x, inX, down ** 0.85), one.y = mix(y, inY, down ** 0.85);
    const much = mix(Math.max(0.12, is) / (thick * one.long), 1, settles);
    one.pull = [much * Math.cos(one.turn), much * Math.sin(one.turn)];
  }
}
