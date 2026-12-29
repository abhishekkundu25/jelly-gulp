import { clamp, ease, smooth } from "../../core.ts";
import { Form, type Dye, type Paint, type Point } from "../../looks/form.ts";
import { glows, WHITE } from "../../looks/lands/lathe.ts";
import { limb } from "../../looks/deep/limb.ts";
import { caveBeside, FEAST, far, type Find, type Piece, type Play, type Where } from "../find.ts";

/** How high the door is, how near you wait before it, and for how long until somebody dares to open. */
const DOOR = { high: 1.35, near: 2.3, waits: 2.4 } as const;
const WOOD: Dye = [168, 104, 208], DARK: Dye = [112, 62, 156], FRAME: Paint = { dye: [224, 232, 255], milk: 0.94, sugar: 0.4 }, HEARTH: Dye = [255, 176, 104], LIGHT = [1.0, 0.70, 0.42] as const, WARM = [0.17, 0.07, 0.03] as const;
const PEACH: Dye = [255, 178, 140], MINT: Dye = [120, 226, 200];
const half = (y: number): number => (y > 0.54 ? Math.sqrt(Math.max(0, 0.38 ** 2 - (y - 0.54) ** 2)) : 0.38);
/** What one sees through it: a warm room. With its frame, its step and a little lamp beside it. Its step is at 0. */
function frame(): Form {
  const form = new Form(), arch = (r: number, high: number) => (u: number): Point => { const k = 4 * u; return k < 1 ? [-r, high * k, 0] : k > 3 ? [r, high * (4 - k), 0] : [-r * Math.cos((Math.PI * (k - 1)) / 2), high + r * Math.sin((Math.PI * (k - 1)) / 2), 0]; };
  glows(form, [0, 0.46, -0.05], [0.37, 0.46, 0.03], HEARTH), glows(form, [0, 0.30, -0.03], [0.24, 0.28, 0.03], [255, 224, 160]);
  limb(form, arch(0.41, 0.54), () => 0.055, { rows: 40, round: 9, paint: () => FRAME });
  form.string((t): Point => [0.56 + 0.06 * Math.sin(2.6 * t), 0.62 + 0.20 * t, 0.05], 0.014, WHITE, 8), glows(form, [0.60, 0.58, 0.06], [0.060, 0.072, 0.03], [255, 150, 90]);
  return form.skin(12, 14, (u, a): Point => { const c = Math.cos(Math.PI * u); return [0.56 * Math.sign(c) * Math.abs(c) ** 0.6, 0.06 * Math.sin(Math.PI * u) ** 0.3 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6, 0.1 + 0.05 * Math.sin(a)]; }, () => 0.1, () => WHITE);
}
/** The door itself, `open` 0 to 1: it turns on its left side, so it gets narrow. */
const leaf = (open: number) => (): Form => {
  const form = new Form(), c = 1 - 0.80 * open, at = (x: number): number => -0.38 + (x + 0.38) * c;
  form.skin(24, 20, (u, a): Point => { const y = 0.92 * (1 - u), s = Math.cos(a); return [at(half(y) * Math.sign(s) * Math.abs(s) ** 0.4), y + 0.10 * open * (at(half(y) * s) + 0.38), 0.04 + 0.03 * Math.sin(a)]; }, () => 0.05, (_, a) => ({ dye: Math.abs(Math.sin(9 * Math.cos(a))) < 0.18 ? DARK : WOOD, milk: 0.9, sugar: 0.2 }));
  if (open < 0.6) glows(form, [at(0), 0.62, 0.08], [0.115 * c, 0.115, 0.02], HEARTH), form.string((t): Point => { const w = 2 * Math.PI * t; return [at(0.135 * Math.cos(w)), 0.62 + 0.135 * Math.sin(w), 0.09]; }, 0.022, FRAME, 26);
  return form.ball([at(0.26), 0.40 + 0.06 * open, 0.10], [0.036, 0.036, 0.03], { dye: MINT, milk: 0.9 }, 7, 10);
};
/** Who lives there: a small round old fellow with glasses, a woollen cap and a cup of cocoa. */
function hermit(): Form {
  const form = new Form().ball([0, 0.24, 0], [0.235, 0.235, 0.18], { dye: PEACH, milk: 0.85 }, 18, 26);
  for (const side of [-1, 1]) form.ball([0.10 * side, 0.02, 0.08], [0.085, 0.035, 0.07], { dye: [214, 84, 120], milk: 0.95 }, 7, 12);
  form.skin(16, 24, (u, a): Point => { const r = 0.205 * Math.sin(0.5 * Math.PI * Math.min(1, 1.1 * u)) ** 0.8; return [r * Math.cos(a) + 0.10 * (1 - u) ** 2, 0.62 - 0.27 * u, 0.85 * r * Math.sin(a)]; }, () => 0.1, (u) => ({ dye: Math.sin(16 * u) > 0 ? MINT : [255, 250, 240], milk: 0.95 })).ball([0.11, 0.625, 0.02], [0.050, 0.050, 0.050], WHITE, 8, 10);
  form.eye([-0.085, 0.285, 0.155], 0.040).eye([0.085, 0.285, 0.155], 0.040);
  for (const side of [-1, 1]) form.string((t): Point => { const w = 2 * Math.PI * t; return [0.085 * side + 0.070 * Math.cos(w), 0.285 + 0.070 * Math.sin(w), 0.195]; }, 0.0095, { dye: [90, 60, 120], milk: 0.95 }, 20);
  form.string((t): Point => [-0.02 + 0.04 * t, 0.295, 0.20], 0.0095, { dye: [90, 60, 120], milk: 0.95 }, 4).string((t): Point => { const k = 2 * t - 1; return [0.075 * k, 0.175 + 0.018 * k * k, 0.185]; }, 0.0085, { dye: [180, 70, 80], milk: 0.9 }, 8);
  return form.string((t): Point => [0.20 + 0.10 * t, 0.17 + 0.08 * t, 0.12], 0.030, { dye: PEACH, milk: 0.85 }, 6).skin(10, 18, (u, a): Point => { const r = 0.062 * (u < 0.05 || u > 0.95 ? 0.7 : 1); return [0.325 + r * Math.cos(a), 0.31 - 0.11 * u, 0.13 + r * Math.sin(a)]; }, () => 0.05, () => ({ dye: [255, 110, 130], milk: 0.95 }));
}
const LEAVES = 6;
const doorAt = (x: number, y: number, high: number, open: number, time: number): Piece[] => {
  const n = Math.round(clamp(open) * (LEAVES - 1)), looks = smooth(0.35, 0.9, open), at = { y, width: high, isFirm: true };
  return [{ ...at, kind: "door-frame", x }, ...(looks > 0.02 ? [{ ...at, kind: "door-hermit", x: x + high * (0.36 - 0.34 * looks), y: y + high * (0.03 + 0.02 * Math.abs(Math.sin(2.2 * time))), width: high * 1.02, pitch: 0.05 * Math.sin(1.7 * time) }] : []), { ...at, kind: `door-leaf-${n}`, x }];
};
function begins(where: Where): Play | null {
  const cave = caveBeside(where, false);
  if (!cave) return null;
  // Two of three such caves are empty otherwise. In the third one a door is built in already, just there.
  const { x, floor: y } = cave;
  let part = 0, outX = x, outY = y, clock = 0;
  return {
    get x() { return outX; }, get y() { return outY + 0.6; }, get part() { return part; },
    step(dt, truth, _, does, since) {
      const { you } = truth;
      clock += dt;
      if (since >= 0) { const k = ease(dt, 0.4), t = smooth(0.25, 0.9, since) * smooth(FEAST, FEAST - 0.7, since); return void (outX += (x + (Math.sign(you.x - x) || 1) * (0.75 * you.width + 1.2) * t - outX) * k); }
      const near = far(truth, x, y + 0.7) < DOOR.near + 0.5 * you.width && !you.heldBy;
      part = clamp(part + (near ? dt / DOOR.waits : -0.5 * dt));
      if (near) does.calm(2);
    },
    pieces(time, since): Piece[] {
      const all = doorAt(x, y, DOOR.high, since < 0 ? part : 1, time);
      // He comes out to you, on his step, and lifts his cup.
      return since < 0 ? all : [...all.filter(({ kind }) => kind !== "door-hermit"), { kind: "door-hermit", x: outX, y: y + 0.05 + 0.16 * Math.abs(Math.sin(5 * since)), width: 1.6 * DOOR.high, heart: WARM, pitch: 0.12 * Math.sin(5 * since), isFirm: true, isBefore: true }];
    },
    shines: (time, since) => [{ x, y: y + 0.75, size: 3.4, much: 0.30 + 0.03 * Math.sin(7 * time) + 0.25 * (since < 0 ? part : 1), light: LIGHT }],
  };
}
const kind = (make: () => Form) => ({ make, tall: 1, shows: 0 });
export const find: Find = {
  kinds: { "door-frame": kind(frame), "door-hermit": kind(hermit), ...Object.fromEntries(Array.from({ length: LEAVES }, (_, i) => [`door-leaf-${i}`, kind(leaf(i / (LEAVES - 1)))])) }, begins,
  sits: (time) => doorAt(-0.04, -0.46, 0.96, 0.62 + 0.38 * Math.sin(0.7 * time), time),
};
