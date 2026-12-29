import type { Creature, GameEvent, Truth } from "../contract.ts";
import { clamp, dice, noseX, noseY, smooth } from "../core.ts";
import { EAT } from "../rules/numbers.ts";
import { follow, type Swing } from "./clock.ts";

/** What a face tells the shader (mouth.glsl): how far its mouth is open and how wide, how it beams, how full its cheeks are, where it looks, how far its eyes are shut, narrow and wide. */
export interface Face { open: number; gape: number; beam: number; cheeks: number; lookX: number; lookY: number; shut: number; happy: number; wide: number }
export const calm = (): Face => ({ open: 0, gape: 0.16, beam: 0, cheeks: 0, lookX: 0, lookY: 0, shut: 0, happy: 0, wide: 0 });

/** Seconds from which on the mouth opens for what comes, which it needs to open and to close, and until a meal that is had is in between the lips. */
export const MOUTH = { sees: 0.26, opens: 0.17, closes: 0.25, passes: 0.17 } as const;
/** Half as wide a ring of lips is at least and at most, in widths of its body. */
const LEAST = 0.13, MOST = 0.25, FAR = 2.6;

/** Your face. All that it does is one small play around a meal, a fright or a joy. */
export class Mine {
  readonly face = calm();
  /** How near somebody small is to going in, 0 to 1. */
  readonly startled = new Map<number, number>();
  /** How those lay who were before your mouth just now. */
  readonly lay = new Map<number, number>();
  /** Whoever has just gone through your lips, since the last step: half as wide, and which colour. */
  readonly passed: { readonly half: number; readonly colour: number; readonly isGreat: boolean }[] = [];
  private readonly coming: { in: number; half: number; colour: number; isGreat: boolean }[] = [];
  private readonly random = dice(23);
  private way = 0; private needs = LEAST; private joy = 0; private bliss = 9; private isFed = false; private blink = 9; private next = 2.4; private glance = 0; private fear = 0; private glad = 0; private full = 9;
  private readonly gape: Swing = { at: LEAST, speed: 0 }; private readonly x: Swing = { at: 0, speed: 0 }; private readonly y: Swing = { at: 0, speed: 0 };

  step(dt: number, { you, creatures, inside, phase, time }: Truth, events: readonly GameEvent[], vx: number, vy: number): void {
    const { face, coming, passed, startled, lay, random } = this, w = you.width, cos = noseX(you), sin = noseY(you);
    let soonest = 9, half = 0, lookX = 0, lookY = 0, near = 0, danger = 0;
    startled.clear();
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
      if (soon < soonest) soonest = soon, half = 0.5 * wide;
      const much = smooth(FAR, 0.6, gap) * (1 - danger);
      if (much > near && !danger) near = much, lookX = dx / far, lookY = dy / far;
    }
    if (lay.size > 60) lay.clear();
    for (const event of events) {
      if (event.kind === "gulp") coming.push({ in: Math.max(MOUTH.passes, (1 - this.way) * MOUTH.opens), half: (0.5 * event.width) / w, colour: event.colour, isGreat: event.isFeast || event.width > 0.7 * w });
      else if (event.kind === "burst" && event.of !== "") this.joy = 2.2;
      else if (event.kind === "sock" && event.state === "done") this.joy = 1.6, this.isFed = true;
    }
    passed.length = 0;
    for (let i = coming.length - 1; i >= 0; i--) if ((coming[i]!.in -= dt) <= 0) passed.push(...coming.splice(i, 1));
    if (passed.length) this.full = 0;
    // After something great it closes its eyes once, when its mouth is empty and nobody is after it.
    this.isFed = (this.isFed || passed.some(({ isGreat }) => isGreat)) && danger < 0.1;
    if (this.isFed && this.way < 0.2 && !coming.length) this.isFed = false, this.bliss = this.bliss > 7 ? 0 : this.bliss;

    // Open as long as something comes or is on its way through, and it does not shut between the many of a shoal.
    const isBusy = !!inside || phase === "pulling" || !!you.sockOf, isWanted = !isBusy && (coming.length > 0 || soonest < (this.way > 0.3 ? 0.42 : MOUTH.sees) || this.full < 0.05);
    this.way = clamp(this.way + (isWanted ? dt / MOUTH.opens : -dt / (isBusy ? 0.1 : MOUTH.closes)));
    const most = Math.max(half * Number(soonest < 0.42), ...coming.map((one) => one.half));
    if (most > 0) this.needs = clamp(0.045 + 0.80 * most, LEAST, MOST);
    follow(this.gape, this.needs * (1 + 0.10 * Math.sin(17 * time) * Number(coming.length > 1)), 3.2, dt);
    this.fear += (danger - this.fear) * (1 - Math.exp(-dt / 0.10)), this.joy = Math.max(0, this.joy - dt), this.full += dt, this.bliss += dt;
    this.glad += (Number(this.joy > 0) * (1 - danger) - this.glad) * (1 - Math.exp(-dt / 0.14));

    // Now and then it blinks, and looks about.
    this.blink += dt;
    if ((this.next -= dt) < 0) this.next = 2.2 + 3.6 * random(), this.blink = near > 0.2 ? 9 : 0, this.glance = random() < 0.5 ? 0 : 6.283 * random();
    const idles = Number(this.glance > 0) * smooth(5.0, 4.4, this.next) * (1 - near), k = Math.max(near, 0.75 * idles), toX = near > 0.02 ? lookX : Math.cos(this.glance), toY = near > 0.02 ? lookY : 0.6 * Math.sin(this.glance);
    follow(this.x, k * toX, 3.4, dt), follow(this.y, k * toY, 3.4, dt);

    const open = smooth(0, 1, this.way), small = this.fear * (1 - open);
    face.open = open + 0.40 * small, face.gape = this.gape.at + (0.085 - this.gape.at) * small, face.beam = this.glad * (1 - open);
    face.cheeks = smooth(0, 0.07, this.full) * smooth(0.55, 0.12, this.full);
    face.lookX = this.x.at, face.lookY = this.y.at;
    face.shut = Math.max(smooth(0, 0.07, this.blink) * smooth(0.20, 0.10, this.blink), smooth(0, 0.24, this.bliss) * smooth(0.85, 0.55, this.bliss) * (1 - this.fear));
    face.happy = Math.max(smooth(0.02, 0.10, this.full) * smooth(0.62, 0.36, this.full), 0.7 * this.glad) * (1 - danger), face.wide = Math.max(this.fear, 0.35 * open);
  }
}

/** Everybody else: a mouth that opens as they wind up, and eyes that grow just before they go in. */
export function shows(face: Face, one: Creature, startled: number): void {
  face.open = one.fit === "food" ? 0 : smooth(0, 1, one.mouth), face.gape = 0.25, face.wide = startled;
}
