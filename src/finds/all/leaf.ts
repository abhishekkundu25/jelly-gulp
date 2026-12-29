import { clamp, ease, smooth } from "../../core.ts";
import { Form, mixed, smooth as soft, type Dye, type Point } from "../../looks/form.ts";
import { groundAt, grovesIn } from "../../seas/ground.ts";
import { dances, far, glad, type Find, type Piece, type Play, type Where } from "../find.ts";

/** It hangs so high between the stems and is so large. You hide so near to it, for so many seconds until it looks, and so many until it trusts you. */
const LEAF = { hangs: 3.3, wide: 1.5, near: 6.5, hides: 0.6, looks: 0.5, trusts: 2.6, shuts: 0.6 } as const;
const MOSS: Dye = [120, 196, 72], LIME: Dye = [214, 240, 120], HONEY: Dye = [255, 214, 120], LIGHT = [0.80, 1.0, 0.50] as const, DYE = [0.62, 0.90, 0.34] as const;
/** Its body is a leaf with a rib in its middle, its nose the stalk. */
function body(): Form {
  const form = new Form(), half = (u: number): number => 0.50 * Math.sin(Math.PI * Math.min(1, 0.06 + 0.94 * u ** 0.85)) ** 0.9 * (1 + 0.05 * Math.sin(26 * u)), at = (u: number, k: number): Point => [0.72 - 1.55 * u, half(u) * k + 0.10 * Math.sin(2.6 * u), 0.10 * (1 - k * k)];
  form.skin(46, 24, (u, a) => { const [x, y] = at(u, Math.cos(a)); return [x, y, 0.17 * Math.sin(a) * Math.sin(Math.PI * Math.min(1, 0.05 + u)) ** 0.6]; }, () => 0.14, (u, a) => ({ dye: mixed(MOSS, LIME, soft(0.1, 1, Math.abs(Math.cos(a)))), share: 0.1, milk: 0.42, sugar: 0.2 * soft(0.7, 1, u) }));
  form.string((t) => { const [x, y] = at(0.02 + 0.94 * t, 0); return [x, y, 0.18]; }, 0.022, { dye: LIME, milk: 0.7 }, 26);
  for (let i = 0; i < 5; i++) for (const side of [-1, 1]) form.string((t) => { const u = 0.20 + 0.13 * i + 0.10 * t, [x, y] = at(u, side * 0.80 * t); return [x, y, 0.17 - 0.05 * t]; }, 0.012, { dye: LIME, milk: 0.7 }, 8);
  return form.string((t) => [0.70 + 0.30 * t, 0.02 + 0.10 * t * t, 0], 0.040, { dye: MOSS, milk: 0.6 }, 10);
}
/** What it hides as long as it plays the leaf: frills like small leaves on its back, its belly and its tail. */
function frills(): Form {
  const form = new Form(), leaf = (x: number, y: number, way: number, long: number): Form => form.petal([x, y, -0.04], { way, long, spread: 0.95, foot: 0.02, rays: 3, full: 1.7, wave: 0.02, paint: { dye: LIME }, rim: HONEY, rows: 16, steps: 7 });
  leaf(-0.78, 0.04, 2.5, 0.42), leaf(-0.80, 0.0, 3.6, 0.46), leaf(-0.82, 0.02, 3.1, 0.52);
  leaf(0.20, 0.42, 1.9, 0.44), leaf(-0.12, 0.48, 2.1, 0.50), leaf(-0.42, 0.38, 2.4, 0.40), leaf(0.10, -0.36, -1.9, 0.38), leaf(-0.28, -0.38, -2.2, 0.42);
  return form;
}
const eyes = (): Form => new Form().ball([0, 0, -0.04], [0.19, 0.15, 0.10], { dye: LIME, milk: 0.6 }, 10, 16).eye([-0.055, 0.02, 0.07], 0.085).eye([0.115, 0.025, 0.05], 0.078);
function dragon(x: number, y: number, wide: number, pitch: number, roll: number, open: number, time: number): Piece[] {
  // It hangs from its tail as a leaf does, and lifts its head as it wakes.
  const c = Math.cos(pitch), s = Math.sin(pitch), looks = smooth(0, 0.30, open), blinks = Math.sin(1.3 * time) > 0.985 ? 0.15 : 1, frilled = smooth(0.25, 0.9, open), eyeX = 0.36, eyeY = 0.13;
  return [
    ...(frilled > 0.02 ? [{ kind: "leaf-frills", x, y, width: wide * (0.55 + 0.45 * frilled) * (1 + 0.03 * Math.sin(5 * time)), pitch: pitch * roll, roll, isFirm: true, bend: 0.05, beat: 3 * time }] : []),
    { kind: "leaf-body", x, y, width: wide, pitch: pitch * roll, roll, isFirm: true, dye: DYE },
    ...(looks > 0.03 ? [{ kind: "leaf-eyes", x: x + wide * roll * (c * eyeX - s * eyeY), y: y + wide * (s * eyeX + c * eyeY), width: wide * looks * Math.max(0.3, blinks), pitch: 0.4 * pitch * roll, roll, isFirm: true }] : []),
  ];
}
function begins({ truth, side }: Where): Play | null {
  const from = truth.view.x + side * (0.5 * truth.view.wide + 1.5), to = from + side * 24, grove = grovesIn(truth, Math.min(from, to), Math.max(from, to)).filter(({ x }) => side * (x - from) > 0).sort((a, b) => side * (a.x - b.x))[0];
  if (!grove) return null;
  const home = { x: grove.x - side * 0.35 * grove.half, y: groundAt(grove.x) + LEAF.hangs };
  let { x, y } = home, open = 0, hides = 0, roll = -side, clock = 0;
  return {
    get x() { return x; }, get y() { return y; }, get part() { return open; },
    step(dt, truth, _, does, since) {
      const { you } = truth;
      clock += dt;
      if (since >= 0) { const [toX, toY] = dances(you, since, home.x > you.x ? 0.2 : 2.9, 1.1), k = ease(dt, 0.16), was = x; x += (toX - x) * k, y += (toY - y) * k; return void (roll += ((Math.sign(x - was) || roll) - roll) * ease(dt, 0.12)); }
      const isHidden = truth.shade > LEAF.hides && far(truth, x, y) < LEAF.near + 0.5 * you.width && !you.heldBy;
      hides = isHidden ? hides + dt : 0;
      if (hides > LEAF.looks) open = Math.min(1, open + dt / LEAF.trusts), does.calm(1.5), roll += ((you.x > x ? 1 : -1) - roll) * ease(dt, 0.5);
      else open = Math.max(0, open - dt / LEAF.shuts);
      if (Math.abs(roll) < 0.3) roll = you.x > x ? 0.3 : -0.3;
    },
    pieces(time, since) {
      const rests = 1 - smooth(0, 0.5, open), pitch = since < 0 ? -1.15 * rests + 0.10 * Math.sin(1.1 * clock) + 0.16 * Math.sin(2.7 * clock) * rests : 0.15 * Math.sin(5 * since);
      return dragon(x, y, LEAF.wide * glad(since), pitch, Math.sign(roll) || 1, since < 0 ? open : 1, time).map((one) => ({ ...one, isBefore: since >= 0 && y < truth.you.y }));
    },
    // From the corner of the eye: one leaf has a little more light than the others.
    shines: (time) => [{ x, y, size: 3.2, much: 0.22 + 0.10 * Math.sin(1.7 * time) + 0.35 * open, light: LIGHT }],
  };
}
const kind = (make: () => Form) => ({ make, tall: 1, shows: 0 });
export const find: Find = {
  kinds: { "leaf-body": kind(body), "leaf-frills": kind(frills), "leaf-eyes": kind(eyes) }, begins,
  sits: (time) => dragon(0.06, 0.02 + 0.02 * Math.sin(1.6 * time), 0.66, 0.08 * Math.sin(1.1 * time), 1, clamp(0.85 + 0.3 * Math.sin(0.6 * time)), time),
};
