import { clamp, ease } from "../../core.ts";
import { Form, type Paint, type Point } from "../../looks/form.ts";
import { groundAt, lookIn } from "../../seas/ground.ts";
import { bedOf } from "../../seas/stands.ts";
import { dances, far, glad, type Find, type Piece, type Play, type Where } from "../find.ts";

/** How high it is, how far beside the middle of the bed it has fallen, on the side from which you come: behind the kraken nobody would get to it, and how near you come and for how long until it is yours. */
const BEAR = { high: 1.0, beside: 7, near: 1.15, holds: 0.9 } as const;
const LIGHT = [1.0, 0.56, 0.56] as const, WARM = [0.5, 0.06, 0.05] as const, DYE = [1.0, 0.22, 0.30] as const;
const JELLY: Paint = { milk: 0.16 }, PALE: Paint = { dye: [255, 150, 160], milk: 0.45 };
/** A bear of fruit gum, as they lie in the bag: round ears, a round belly, short arms and legs. It has been hugged a lot. */
function bear(): Form {
  const form = new Form();
  for (const side of [-1, 1]) form.ball([0.165 * side, 0.885, -0.02], [0.095, 0.095, 0.07], JELLY, 10, 16).ball([0.165 * side, 0.880, 0.035], [0.052, 0.052, 0.035], PALE, 8, 12);
  for (const side of [-1, 1]) form.ball([0.165 * side, 0.115, 0.06], [0.125, 0.130, 0.15], JELLY, 12, 18).ball([0.165 * side, 0.095, 0.185], [0.070, 0.075, 0.03], PALE, 8, 12);
  form.ball([0, 0.33, 0], [0.265, 0.285, 0.21], JELLY, 18, 26).ball([0, 0.32, 0.12], [0.165, 0.185, 0.11], PALE, 12, 18);
  for (const side of [-1, 1]) form.ball([0.255 * side, 0.42, 0.09], [0.085, 0.130, 0.09], JELLY, 12, 16);
  form.ball([0, 0.715, 0.01], [0.245, 0.215, 0.205], JELLY, 18, 26).ball([0, 0.655, 0.165], [0.110, 0.082, 0.075], PALE, 10, 16).ball([0, 0.695, 0.240], [0.036, 0.027, 0.02], { dye: [96, 20, 50], milk: 0.95 }, 7, 10);
  form.string((t): Point => { const k = 2 * t - 1; return [0.048 * k, 0.632 + 0.018 * k * k, 0.236]; }, 0.0085, { dye: [96, 20, 50], milk: 0.95 }, 8);
  // A plaster over its heart, and a bow: somebody takes care of it.
  form.ball([0.10, 0.44, 0.205], [0.058, 0.024, 0.012], { dye: [255, 240, 214], milk: 1 }, 7, 10).ball([-0.055, 0.525, 0.185], [0.060, 0.042, 0.03], { dye: [120, 220, 230], milk: 0.9 }, 7, 12).ball([0.055, 0.525, 0.185], [0.060, 0.042, 0.03], { dye: [120, 220, 230], milk: 0.9 }, 7, 12);
  return form.eye([-0.088, 0.755, 0.180], 0.036).eye([0.088, 0.755, 0.180], 0.036);
}
function begins({ truth, side }: Where): Play | null {
  const { sea } = truth, last = sea.places.length - 1;
  if (truth.place < last) return null;
  // At the bed to which the kraken sinks when it is beaten, and before that at the next one there is.
  const { giant, view, you } = truth, edge = view.x + side * (0.5 * view.wide + 1), bed = giant.state === "rests" ? giant.bed : bedOf(lookIn(sea, last), edge, side)?.x;
  if (bed === undefined) return null;
  const homeX = bed + (you.x > bed ? 1 : -1) * BEAR.beside;
  let x = homeX, y = groundAt(homeX) - 0.02, part = 0, clock = 0;
  return {
    get x() { return x; }, get y() { return y + 0.45; }, get part() { return part; },
    step(dt, truth, _, does, since) {
      const { you } = truth;
      clock += dt;
      if (since >= 0) { const [toX, toY] = dances(you, since, x > you.x ? -0.15 : 3.3, x > you.x ? 0.3 : -0.3, 1.4), k = ease(dt, 0.18); return void (x += (toX - x) * k, y += (toY - 0.5 - y) * k); }
      const near = far(truth, x, y + 0.45) < BEAR.near + 0.5 * you.width && !you.heldBy;
      part = clamp(part + (near ? dt / BEAR.holds : -0.5 * dt));
      if (near) does.calm(1.5);
    },
    pieces: (_, since): Piece[] => [{ kind: "krakens-bear", x, y: y + (since < 0 ? 0.04 * part : 0), width: BEAR.high * (since < 0 ? 1 : 1.3) * glad(since), pitch: since < 0 ? 0.20 + 0.10 * Math.sin(5 * clock) * part : 0.20 * Math.sin(6 * since), isFirm: true, dye: DYE, heart: WARM, isBefore: since >= 0 }],
    shines: (time) => [{ x, y: y + 0.5, size: 3, much: 0.26 + 0.06 * Math.sin(1.6 * time) + 0.25 * part, light: LIGHT }],
  };
}
export const find: Find = {
  kinds: { "krakens-bear": { make: bear, tall: 1, shows: 0 } }, begins,
  sits: (time) => [{ kind: "krakens-bear", x: 0, y: -0.47, width: 0.98, pitch: 0.06 * Math.sin(1.3 * time), isFirm: true, dye: DYE, heart: WARM }],
};
