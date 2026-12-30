import type { Creature, Floating } from "../contract.ts";
import { clamp, dice, mix, smooth, wrap } from "../core.ts";
import type { Body } from "./body.ts";
import type { Gulp } from "./face.ts";

/** So many are on their way in or float at once. The lips are so far before the middle of the head, in widths. */
const MOST = 8, LIPS = 0.42;
type Meal = { -readonly [K in keyof Floating]: Floating[K] };
/** `u` along the body and `v` up are where it is in the belly. */
type Own = Meal & { vx: number; vy: number; age: number; size: number; fromX: number; fromY: number; /** So wide it may be as long as it has its shape. */ most: number; u: number; v: number; /** Which way round the head it goes, 1 or -1, and how far that is at first: 0 is before the lips, 1 behind the head. */ side: number; late: number; /** The story of how it is eaten. */ readonly gulp: Gulp; readonly long: number };

/** A meal that has got in bursts there: where that is along the body and up, how large it is, and its colour. */
export interface Pop { readonly u: number; readonly v: number; readonly size: number; readonly colour: number }

/** What one has swallowed floats in one until it bursts: it hangs back when one is flung about, and bumps. All in widths of the body, along it and up. */
export class Belly {
  readonly pops: Pop[] = [];
  readonly meals: Own[] = [];
  private readonly random = dice(41);
  private wasX = 0; private wasY = 0; private isNew = true; private pushX = 0; private pushY = 0;

  /** `long` is how long its shape is, in its widths. */
  take(gulp: Gulp, by: Creature, long: number): void {
    const { random, meals } = this, { event: { of: kind, colour, x, y, width }, turn } = gulp;
    meals.push({ by: by.id, kind, colour, x, y, width, turn, gulp, long, pull: [0, 0], round: 0, most: Math.min(0.46, 0.70 / long), seed: random(), vx: 1.2, vy: random() - 0.5, age: 0, size: width / by.width, fromX: x - by.x, fromY: y - by.y, u: 0.45, v: 0, side: 0, late: 0 });
    // The oldest one bursts when there are too many.
    for (const old of meals.slice(0, -MOST)) old.age = old.gulp.pop;
  }
  shrinks(by: number): void { for (const one of this.meals) one.fromX /= by, one.fromY /= by, one.x /= by, one.y /= by, one.width /= by; this.isNew = true; }

  step(body: Body, by: Creature, dt: number): void {
    const { meals } = this, w = body.width, [mx, my] = body.place(0.40), { ox, oy, ax, ay } = body.frame(0.40);
    // How it is flung about, along the body and across.
    const vx = this.isNew ? 0 : (mx - this.wasX) / dt, vy = this.isNew ? 0 : (my - this.wasY) / dt, soon = 1 - Math.exp(-dt / 0.06), aX = clamp((vx - this.pushX) / (dt * w), -50, 50) * soon, aY = clamp((vy - this.pushY) / (dt * w), -50, 50) * soon;
    this.pushX += (vx - this.pushX) * soon, this.pushY += (vy - this.pushY) * soon, this.wasX = mx, this.wasY = my, this.isNew = false;
    const back = -(aX * ax + aY * ay), down = -(aX * ox + aY * oy);
    for (let i = meals.length - 1; i >= 0; i--) {
      const one = meals[i]!, t = (one.age += dt);
      if (t >= one.gulp.pop) { this.pops.push({ u: one.u, v: one.v, size: one.size, colour: one.colour }), (body.glow = Math.min(1, body.glow + (0.16 + 0.28 * Math.min(one.size, 1)) * (1 + 0.10 * Math.min(6, one.gulp.event.row)))), meals.splice(i, 1); continue; }
      // One of many is a plain sweet as soon as it is through the lips, or there would be a heap of faces.
      one.round = 0.9 * smooth((one.gulp.nth ? 0.5 * one.gulp.meets : 0.75) * one.gulp.snap, one.gulp.pop, t);
      const is = one.width / w, place = one;
      // Each drifts about, sinks back to the middle, and none lies on another.
      one.vx += (0.55 * back - 3.0 * place.u + 0.8 * Math.sin(1.1 * t + 6 * one.seed)) * dt, one.vy += (0.55 * down - 4.5 * place.v + 0.7 * Math.cos(0.9 * t + 9 * one.seed)) * dt;
      for (const other of meals) if (other !== one) { const dx = place.u - other.u, dy = place.v - other.v, near = Math.hypot(dx, dy) || 0.01, least = 0.46 * (is + other.width / w); if (near < least) one.vx += (dx / near) * (least - near) * 60 * dt, one.vy += (dy / near) * (least - near) * 60 * dt; }
      const quiet = Math.exp(-2.6 * dt);
      one.vx *= quiet, one.vy *= quiet, place.u += one.vx * dt, place.v += one.vy * dt;
      // The wall of the belly.
      const roomU = Math.max(0.06, 0.50 - 0.4 * is), roomV = Math.max(0.05, 0.36 - 0.45 * is), out = Math.hypot(place.u / roomU, place.v / roomV);
      if (out > 1) place.u /= out, place.v /= out;
      this.goes(one, body, by, mx + w * (place.u * ax + place.v * ox + 1.6 * body.lags[0].at), my + w * (place.u * ay + place.v * oy + 1.6 * body.lags[1].at));
    }
  }
  /**
   * Never through the skin, nor over the face. Its nose and its tail each run round the outside of the head to the lips, the nose ahead, so that it turns there by itself and is
   * pulled long like a noodle. At the snap all of it is in the mouth, short and thick. Then it goes down with the bulge.
   */
  private goes(one: Own, body: Body, by: Creature, inX: number, inY: number): void {
    const { snap, pop, turn, meets, nth } = one.gulp, w = body.width, [lipX, lipY, wayX, wayY] = body.mouthAt(), pulls = clamp(one.age / snap), down = clamp((one.age - snap) / (pop - snap)), headX = lipX + LIPS * w * wayX, headY = lipY + LIPS * w * wayY, front = Math.atan2(-wayY, -wayX);
    if (!one.side) { const off = wrap(Math.atan2(by.y + one.fromY - headY, by.x + one.fromX - headX) - front); one.side = off < 0 ? -1 : 1, one.late = smooth(0.8, 2.4, Math.abs(off)); }
    // Whoever comes from behind the head has the longest way, and sets out at once. The tails of many go in one after the other.
    const nose = mix(smooth(0, meets, pulls), clamp(pulls / meets) ** 0.75, one.late), tail = mix(smooth(0.1, 1, pulls), pulls, one.late) ** (0.8 + 0.45 * Math.min(nth, 3)), high = mix(one.size, Math.min(one.size, one.most * 1.3), nose), deep = (0.10 + 0.32 * Math.min(high, 0.5)) * smooth(meets, 1, pulls);
    const end = (part: number, goes: number, into: number): readonly [number, number] => {
      const x = by.x + one.fromX + part * w * one.size * one.long * Math.cos(turn) - headX, y = by.y + one.fromY + part * w * one.size * one.long * Math.sin(turn) - headY, away = wrap(Math.atan2(y, x) - front), off = (Math.abs(away) > 1.6 && away * one.side < 0 ? away + 2 * Math.PI * one.side : away) * (1 - goes), far = Math.hypot(x, y) / w;
      // The head is thicker beside its lips than before them. Whoever is behind it already stays there, and does not come out again on its way.
      const least = LIPS + (0.10 + 0.5 * high) * smooth(0, 0.6, Math.abs(off)), r = w * mix(far, Math.max(Math.min(least, far), mix(far, LIPS, goes)), smooth(0, 0.3, goes));
      return [headX + r * Math.cos(front + off) + into * w * wayX, headY + r * Math.sin(front + off) + into * w * wayY];
    };
    const [noseX, noseY] = end(0.5, nose, deep), [tailX, tailY] = end(-0.5, tail, -0.02), is = Math.hypot(noseX - tailX, noseY - tailY) / w;
    // Where the two ends pass each other one looks at it from before, and there it has no way.
    one.turn += wrap(Math.atan2(noseY - tailY, noseX - tailX) - one.turn) * (pulls < 1 ? Math.min(1, 4 * is) : 0), one.isOut = pulls < mix(0.9 * meets, 0.95, one.late);
    // As it turns one sees it shorter, but never as a needle.
    const seen = Math.max(0.55 * one.size * one.long * (1 - pulls), 0.12, is), thick = Math.min(high * Math.min(1.15, Math.sqrt((one.size * one.long) / seen)), mix(high, 0.38, nose)), settles = smooth(0, 0.45, down), x = 0.5 * (noseX + tailX), y = 0.5 * (noseY + tailY);
    // It keeps its volume, as far as the opening lets it.
    one.width = w * mix(thick, Math.min(one.size, 0.40, one.most), settles), one.x = mix(x, inX, down ** 0.85), one.y = mix(y, inY, down ** 0.85);
    const much = mix(seen / (thick * one.long), 1, settles);
    one.pull = [much * Math.cos(one.turn), much * Math.sin(one.turn)];
  }
}
