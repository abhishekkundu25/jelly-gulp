import { FORMS, lasts, type Creature, type GameEvent, type Truth } from "../contract.ts";
import { clamp, dice, mix, noseX, noseY, smooth } from "../core.ts";
import { EAT, FIT } from "../rules/numbers.ts";
import { follow, type Swing } from "./clock.ts";

/** What a face tells the shader (mouth.glsl): how far its mouth is open and how wide, how far its lips are pushed out, how it beams, how full its cheeks are, where it looks, how far its eyes are shut, narrow and wide. */
export interface Face { open: number; gape: number; pout: number; beam: number; cheeks: number; lookX: number; lookY: number; shut: number; happy: number; wide: number; /** Up to two bulges that run down inside: how far behind the nose, and how high. */ readonly bulges: Float32Array }
export const calm = (): Face => ({ open: 0, gape: 0.16, pout: 0, beam: 0, cheeks: 0, lookX: 0, lookY: 0, shut: 0, happy: 0, wide: 0, bulges: new Float32Array(4) });

/** Seconds from which on the mouth opens for what comes, and which it needs to open and to close. */
export const MOUTH = { sees: 0.26, opens: 0.15, closes: 0.15 } as const;
/**
 * One gulp is one small story: the meal is pulled long and sucked in, the lips `snap` shut behind it, a bulge runs down with it, and it `pops` in the belly.
 * In seconds. The more quickly one after the other, the quicker each is, down to `least` of that.
 */
export const GULP = { snap: 0.155, down: 0.23, each: 0.05, least: 0.66 } as const;
/** Half as wide the opening is at least and at most, in widths of its body. A shoal is so many, and so long after the last one it is over. */
const LEAST = 0.08, MOST = 0.24, FAR = 2.6, SHOAL = 5, OVER = 0.42;

/** Seconds after a great fish is in you: it melts, and then you go over into your next form for so long, and look at yourself. */
export const EVOLVES = { begins: 0.2, goes: 1.45, looks: 1.4 } as const;

/** So far at the most its mouth turns to what comes, in radians. */
const AIMS = 0.07;
/** So far gone over it begins to look at itself. And so much of growing up are the places, the rest is how wide you are. */
const ADMIRES = 0.7, STEPS = 0.5, /** Seconds. */ RISES = 1.3;

export interface Gulp { readonly event: Extract<GameEvent, { kind: "gulp" }>; /** As wide as it is, in widths of the body. */ readonly size: number; readonly snap: number; readonly pop: number; /** How it lay. */ readonly turn: number; /** Its nose is at the lips after such a part of the way to the snap. */ readonly meets: number; /** So many others are on their way in with it. */ readonly nth: number; age: number; /** The next one is at the lips already when it is in. */ isAmong: boolean; hasSnapped: boolean; hasPopped: boolean }

/** Your face, and the story of each gulp. All that it does is one small play around a meal, a fright or a joy. */
export class Mine {
  readonly face = calm();
  /** How near somebody small is to going in, 0 to 1. */
  readonly startled = new Map<number, number>();
  readonly gulps: Gulp[] = [];
  /** What has begun, snapped and popped in this step. */
  readonly begins: Gulp[] = []; readonly snaps: Gulp[] = []; readonly pops: Gulp[] = [];
  /** The true beats, for whoever makes sound or bubbles of them. */
  readonly beats: GameEvent[] = [];
  /** What you are. See `Bodies.self`. */
  readonly self = { form: 0, grown: 0, part: 0, rises: 0 };
  /** Seconds since it has begun to look at what it has become. */
  private seen = 9;
  /** How far its head nods, in radians: up for what comes, down as it swallows. */
  nods = 0;
  private readonly lay = new Map<number, number>();
  private readonly random = dice(23);
  /** Whether more is on its way in, softly. */
  private among = 0;
  /** Where its mouth turns to: up or down, as an angle from where it swims. */
  private aims = 0;
  private way = 0; private needs = LEAST; private joy = 0; private bliss = 9; private isFed = false; private blink = 9; private next = 2.4; private glance = 0; private fear = 0; private glad = 0;
  /** Since the last snap: seconds, how large that was, and which one of the row. And since the long happy gulp after a shoal. */
  private since = 9; private size = 0; private row = 0; private long = 9; private isShoal = false;
  private readonly gape: Swing = { at: LEAST, speed: 0 }; private readonly x: Swing = { at: 0, speed: 0 }; private readonly y: Swing = { at: 0, speed: 0 };

  /** `belly` is how far behind the nose that is, in widths. */
  step(dt: number, { you, creatures, inside, phase, since: pulls, depth, place, sea }: Truth, events: readonly GameEvent[], vx: number, vy: number, belly: number): void {
    const { face, gulps, begins, snaps, pops, beats, startled, lay, random } = this, w = you.width, cos = noseX(you), sin = noseY(you);
    let soonest = 9, half = 0, lookX = 0, lookY = 0, near = 0, danger = 0, aimX = 0, aimY = 0;
    startled.clear(), begins.length = snaps.length = pops.length = beats.length = 0;
    for (const one of creatures) {
      const dx = one.x - you.x, dy = one.y - you.y, far = Math.hypot(dx, dy) || 1e-6;
      if (one.mood === "winds" || one.mood === "rushes") {
        const much = smooth(9, 5, far / w - 0.5 * one.width / w);
        if (much > danger) danger = much, near = 1, lookX = dx / far, lookY = dy / far;
      }
      if (one.heldBy || (one.fit !== "food" && one.fit !== "sock") || far > 5 * w + one.width) continue;
      // Seconds until the rules give it to you: from the place that catches, over how fast the two come together.
      const isSock = one.fit === "sock", x = dx - (isSock ? one.width * noseX(one) : 0) - EAT.mouth * w * cos, y = dy - (isSock ? one.width * noseY(one) : 0) - EAT.mouth * w * sin, off = Math.hypot(x, y) || 1e-6, wide = isSock ? 0.62 : one.width / w, gap = off / w - EAT.reach - 0.5 * wide, closes = (vx * x + vy * y) / off / w, ahead = (x * cos + y * sin) / off, soon = gap <= 0.04 ? 0 : closes > 0.3 ? gap / closes : 9;
      if (ahead < 0.1 && gap > 0.05) continue;
      if (!isSock) lay.set(one.id, one.roll < 0 ? Math.PI - one.pitch : one.pitch), startled.set(one.id, smooth(0.55, 0.18, soon));
      if (soon < soonest) soonest = soon, half = 0.5 * wide, aimX = dx, aimY = dy;
      const much = smooth(FAR, 0.6, gap) * (1 - danger);
      if (much > near && !danger) near = much, lookX = dx / far, lookY = dy / far;
    }
    if (lay.size > 60) lay.clear();
    const aimsAt = (x: number, y: number): void => { this.aims = clamp(0.5 * you.roll * Math.atan2(y * cos - x * sin, Math.max(0.3 * w, x * cos + y * sin)), -AIMS, AIMS); };
    if (soonest < MOUTH.sees) aimsAt(aimX, aimY);
    for (const event of events) {
      if (event.kind === "gulp") {
        const nth = gulps.filter(({ hasSnapped }) => !hasSnapped).length + begins.length;
        aimsAt(event.x - you.x, event.y - you.y);
        const size = event.width / w, quick = Math.max(GULP.least, 1 - GULP.each * event.row), snap = Math.max(GULP.snap * quick * (0.9 + 0.25 * size), (1 - this.way) * MOUTH.opens);
        begins.push({ event, size, snap, pop: snap + GULP.down * quick * (0.8 + 0.5 * Math.min(size, 1)), turn: lay.get(event.id) ?? you.heading, meets: Math.min(0.75, 0.45 + 0.12 * nth), nth, age: 0, isAmong: false, hasSnapped: false, hasPopped: false });
      } else if (event.kind === "burst" && event.of !== "") this.joy = 2.2;
      else if (event.kind === "sock" && event.state === "done") this.joy = 1.6, this.isFed = phase !== "pulling";
    }
    gulps.push(...begins);
    const beatOf = ({ event: { row, colour, isFeast }, size }: Gulp) => ({ row, colour, isFeast, weight: clamp((size - 0.3) / 0.7) });
    for (const one of gulps) {
      one.age += dt;
      if (!one.hasSnapped && one.age >= one.snap) one.hasSnapped = true, snaps.push(one), (this.since = 0), (this.size = one.size), (this.row = one.event.row), (this.isFed ||= one.size > 0.75), (this.isShoal ||= one.event.row + 1 >= SHOAL);
      if (!one.hasPopped && one.age >= one.pop) one.hasPopped = true, pops.push(one), beats.push({ kind: "pop", ...beatOf(one) });
    }
    while (gulps[0]?.hasPopped) gulps.shift();
    this.since += dt, this.long += dt, this.joy = Math.max(0, this.joy - dt), this.bliss += dt;

    // Open as long as something comes or is on its way through, and it does not shut between the many of a shoal.
    const coming = gulps.filter(({ hasSnapped }) => !hasSnapped), isBusy = !!inside || phase === "pulling" || !!you.sockOf, goesOn = coming.length > 0 || soonest < (this.way > 0.3 ? 0.42 : MOUTH.sees), isWanted = !isBusy && (goesOn || this.since < 0.11);
    // The many of a shoal are one long mouthful: the lips give a little with each, shut once behind the last one, and that one wave runs down for all of them.
    for (const one of snaps) one.isAmong = goesOn, beats.push({ kind: "snap", ...beatOf(one), isAmong: goesOn });
    this.among += (Number(goesOn) - this.among) * (1 - Math.exp(-dt / 0.03));
    this.way = clamp(this.way + (isWanted ? dt / MOUTH.opens : -dt / (isBusy ? 0.1 : MOUTH.closes)));
    const most = Math.max(half * Number(soonest < 0.42), ...coming.map((one) => 0.5 * one.size));
    if (most > 0) this.needs = clamp(0.012 + 0.78 * most, LEAST, MOST);
    // The snap: the lips draw together behind it like a string that is pulled, a little too far, and are pushed out.
    const u = this.since, snaps_ = smooth(0, 0.065, u) * mix(1 - 0.16 * Math.sin(Math.PI * clamp((u - 0.065) / 0.10)), 0.24 * smooth(0.16, 0.07, u), this.among);
    follow(this.gape, this.needs, 3.6, dt);
    this.fear += (danger - this.fear) * (1 - Math.exp(-dt / 0.10)), this.glad += (Number(this.joy > 0) * (1 - danger) - this.glad) * (1 - Math.exp(-dt / 0.14));

    // After something great or a whole shoal, when the mouth is empty and nobody is after it, it swallows once more, long and happy, and closes its eyes.
    const isDone = !gulps.length && u > OVER && soonest > 0.4;
    if (danger > 0.1) this.isFed = this.isShoal = false;
    if (isDone && (this.isShoal || this.isFed)) {
      if (this.isShoal) this.long = 0, beats.push({ kind: "content", row: this.row });
      this.bliss = this.isShoal || this.bliss > 7 ? 0 : this.bliss, this.isFed = this.isShoal = false;
    }

    // You grow up within a sea, and after its great fish you become something new.
    const { self } = this, was = self.part, changes = phase === "pulling" && depth < FORMS ? pulls - EVOLVES.begins : -1;
    self.form = Math.min(FORMS, depth), self.part = clamp(changes / (EVOLVES.goes * lasts(depth + 1)));
    // Little by little with each meal, and a good step with each place.
    const { length } = sea.places, wide = clamp((you.width - 1) / (sea.giant.width / FIT.sock - 1)), grown = length > 1 ? mix(wide, place / (length - 1), STEPS) : wide;
    if (phase === "running") self.grown += (grown - self.grown) * (1 - Math.exp(-dt / 0.45));
    for (const { kind } of events) if (kind === "arrived" || kind === "start") self.grown = grown; else if (kind === "cross") this.joy = 1.6, self.rises = dt;
    if (self.rises && (self.rises += dt / RISES) >= 1) self.rises = 0;
    if (was < 1 && self.part === 1) beats.push({ kind: "evolved", form: self.form + 1 }), (this.joy = 1.6);
    if (was < ADMIRES && self.part >= ADMIRES) this.seen = 0; else this.seen += dt;
    const admires = smooth(0, 0.3, this.seen) * smooth(EVOLVES.looks, EVOLVES.looks - 0.3, this.seen) * (1 - danger);
    // Now and then it blinks, and looks about.
    this.blink += dt;
    if ((this.next -= dt) < 0) this.next = 2.2 + 3.6 * random(), this.blink = near > 0.2 ? 9 : 0, this.glance = random() < 0.5 ? 0 : 6.283 * random();
    const idles = Number(this.glance > 0) * smooth(5.0, 4.4, this.next) * (1 - near), k = Math.max(near, 0.75 * idles, admires), toX = admires > 0.02 ? -Math.sign(cos) : near > 0.02 ? lookX : Math.cos(this.glance), toY = admires > 0.02 ? -0.25 : near > 0.02 ? lookY : 0.6 * Math.sin(this.glance);
    follow(this.x, k * toX, 3.4, dt), follow(this.y, k * toY, 3.4, dt);

    // One round bulge runs with each meal from the cheeks to the belly, the last two of them.
    const down = gulps.filter(({ hasSnapped }) => hasSnapped).slice(-2), rowed = 1 + 0.09 * Math.min(this.row, 6);
    face.bulges.fill(0);
    down.forEach((one, i) => { const part = clamp((one.age - one.snap) / (one.pop - one.snap)); face.bulges[2 * i] = mix(0.30, belly, part ** 0.85), face.bulges[2 * i + 1] = (0.018 + 0.026 * Math.min(one.size, 1)) * (one.isAmong ? 0.4 : rowed) * smooth(0, 0.25, part) * smooth(1, 0.72, part); });
    if (this.long < 0.5 && down.length < 2) face.bulges[2] = mix(0.16, belly, (this.long / 0.5) ** 0.85), face.bulges[3] = 0.055 * smooth(0, 0.1, this.long) * smooth(0.5, 0.36, this.long);
    const open = smooth(0, 1, this.way), small = this.fear * (1 - open), swallows = down.length ? Math.sin(Math.PI * clamp((down.at(-1)!.age - down.at(-1)!.snap) / 0.2)) : 0;
    this.nods = (0.06 + this.aims) * open - 0.08 * swallows * Math.min(1, 0.35 + this.size) - 0.10 * Math.sin(Math.PI * clamp(this.long / 0.5));
    face.open = open + 0.85 * small, face.gape = mix(this.gape.at, 0.026, u < 0.4 ? snaps_ : 0) + (0.07 - this.gape.at) * small, face.beam = this.glad * (1 - open);
    face.pout = smooth(0, 0.06, u) * smooth(0.27, 0.10, u) * (1 - 0.7 * this.among), face.cheeks = Math.min(1.25, (0.55 + 0.6 * this.size) * rowed) * smooth(0, 0.05, u) * smooth(0.26, 0.10, u);
    face.lookX = this.x.at, face.lookY = this.y.at;
    face.shut = Math.max(smooth(0, 0.07, this.blink) * smooth(0.20, 0.10, this.blink), smooth(0, 0.20, this.bliss) * smooth(1.0, 0.72, this.bliss) * (1 - this.fear));
    face.happy = Math.max(smooth(0, 0.06, u) * smooth(0.55, 0.32, u), 0.7 * this.glad) * (1 - danger), face.wide = Math.max(this.fear, 0.35 * open);
  }
}

/** Everybody else: a mouth that opens as they wind up, and eyes that grow just before they go in. */
export function shows(face: Face, one: Creature, startled: number, throat: number): void {
  face.open = one.fit === "food" ? 0 : smooth(0, 1, one.mouth), face.gape = Math.min(0.25, 1.15 * throat), face.wide = startled;
}
