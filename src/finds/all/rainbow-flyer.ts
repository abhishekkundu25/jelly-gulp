import { clamp, ease } from "../../core.ts";
import { type Dye, mixed } from "../../looks/form.ts";
import { kind as flyer } from "../../looks/flyer.ts";
import { quick } from "../../rules/numbers.ts";
import { dances, glad, repaint, type Find, type Piece, type Play, type Where } from "../find.ts";

/** How large it is, how high it leaps, for how long, and how long it stays below between two leaps; how fast it goes, and how near one gets hold of it in the air. */
const FLYER = { wide: 0.62, high: [1.9, 0.75], leaps: 1.45, below: 0.75, fast: 4.4, beside: [0.78, 1.15], stays: 55 } as const;
const BOW: readonly Dye[] = [[255, 72, 110], [255, 150, 50], [255, 226, 80], [90, 220, 120], [70, 160, 255], [170, 100, 255]], LIGHT = [1.0, 0.92, 0.98] as const;
const bowAt = (t: number): Dye => { const at = clamp(t, 0, 0.999) * (BOW.length - 1), i = Math.floor(at); return mixed(BOW[i]!, BOW[i + 1]!, at - i); };
/** One of the flying fish, from its nose to its tail in all colours. */
function rainbow() {
  const form = flyer.make(), { colour, position, place } = form;
  return repaint(form, () => { for (let i = 0; i < colour.length / 4; i++) {
    const what = place[4 * i + 1]!;
    if (what > 2.5) continue;
    // Along its body from the nose on, and out along its wings.
    const dye = bowAt(what > 0.75 ? 0.05 + 0.95 * clamp(Math.hypot(position[3 * i + 1]!, position[3 * i + 2]!) * 1.15) : 0.5 - 0.5 * position[3 * i]!);
    for (let k = 0; k < 3; k++) colour[4 * i + k] = dye[k]!;
    colour[4 * i + 3] = 0;
    if (what < 0.5) place[4 * i + 2] = 0.72;
  } });
}
function begins({ truth, side }: Where): Play {
  let x = truth.view.x + side * (0.5 * truth.view.wide + 1), y = truth.tall - 0.9, goes = -side, turn = -0.2, part = 0, clock = 0, roll = goes, pitch = 0;
  /** It leaves a bow of all colours behind it in the air. */
  const trail: { x: number; y: number; age: number; n: number }[] = [];
  let left = 0, n = 0;
  return {
    get x() { return x; }, get y() { return y; }, get part() { return part; }, get isGone() { return clock > FLYER.stays && y < truth.tall; },
    step(dt, truth, _, does, since) {
      const { you, tall, view } = truth, own = quick(you.width), high = FLYER.high[0] + FLYER.high[1] * you.width, wasY = y;
      for (const one of trail) one.age += dt;
      while (trail.length && trail[0]!.age > 1.1) trail.shift();
      if (since >= 0) { const [toX, toY] = dances(you, since, goes > 0 ? 0.3 : 2.8, 1.4 * goes), k = ease(dt, 0.13), was = x; x += (toX - x) * k, y += (toY - y) * k, pitch *= 1 - k; return void (Math.abs(x - was) > 0.01 && (roll += (Math.sign(x - was) - roll) * ease(dt, 0.08))); }
      clock += dt, turn += dt;
      // Whoever leaps close to it is not left alone up there.
      if (turn < 0 && you.y > tall && you.vy > 0 && Math.abs(x - you.x) < 2.2 + you.width) turn = 0;
      if (turn > FLYER.leaps) { turn = -FLYER.below; if ((x - you.x) * goes > 1.6) goes = -goes; }
      // It plays around you, to and fro. Below it is as quick as all of them, and slips past whoever comes near. Only in the air it goes one calm bow.
      const p = turn / FLYER.leaps, isOut = turn > 0;
      x += goes * FLYER.fast * own * (isOut ? 0.62 : 0.8) * dt, y = isOut ? tall + high * 4 * p * (1 - p) : tall - 0.9 * Math.sin((Math.PI * -turn) / FLYER.below);
      pitch += (clamp(Math.atan2((y - wasY) / dt, FLYER.fast * own * 0.7), -0.8, 0.8) - pitch) * ease(dt, 0.08), roll += (goes - roll) * ease(dt, 0.08);
      if (Math.abs(x - you.x) < 0.45 * view.wide) you.y > tall - 6 && does.looks(tall + high + 0.3);
      if (isOut && (left -= dt) < 0) left = 0.045, trail.push({ x: x - 0.4 * goes, y, age: 0, n: n++ });
      if (isOut && you.y > tall && Math.hypot(you.x - x, you.y - y) < FLYER.beside[0] * you.width + FLYER.beside[1] && !you.heldBy) part = 1;
    },
    pieces(time, since): Piece[] {
      const all: Piece[] = trail.map(({ x, y, age, n }) => ({ kind: "sprinkle", x, y: y + 0.12 * Math.sin(n), width: 0.17 * (1 - age / 1.1), isFirm: true, dye: bowAt((n % 6) / 5).map((v) => v / 255) as unknown as readonly [number, number, number] }));
      return [...all, { kind: "rainbow-flyer", x, y, width: FLYER.wide * 1.25 * glad(since, 0.4), pitch, roll, beat: 9 * time, isBefore: since >= 0 && y < truth.you.y }];
    },
    shines: (time, since) => (y > truth.tall && since < 0 ? [] : [{ x, y, size: 2.6, much: 0.45 + 0.1 * Math.sin(4 * time), light: LIGHT }]),
  };
}
export const find: Find = {
  kinds: { "rainbow-flyer": { ...flyer, make: rainbow } }, begins,
  sits: (time) => [{ kind: "rainbow-flyer", x: 0.02, y: 0.05 * Math.sin(1.7 * time) - 0.05, width: 0.50, beat: 6 * time, pitch: 0.12 * Math.sin(1.7 * time + 1) }],
};
