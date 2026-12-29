import { clamp, ease, smooth } from "../../core.ts";
import { Form, mixed, smooth as soft, type Dye, type Point } from "../../looks/form.ts";
import { kind as warmnest } from "../../looks/lands/warmnest.ts";
import { caveBeside, dances, FEAST, far, type Find, type Piece, type Play, type Where } from "../find.ts";

/** How high it is, how near you stay with it, and for how long. */
const EGG = { high: 1.25, near: 2.5, warms: 4.2 } as const;
const SHELL: Dye = [255, 232, 206], SPOT: Dye = [240, 104, 130], LEAF: Dye = [96, 206, 150], BELLY: Dye = [255, 236, 170], WING: Dye = [255, 150, 110], LIGHT = [1.0, 0.62, 0.34] as const, WARM = [0.55, 0.20, 0.05] as const;
/** The shape of an egg: out by `r` at a height from 0 to 1. */
const round = (v: number): number => 0.385 * Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2)) * (1 + 0.20 * (0.45 - v));
const speckled = (x: number, y: number, z: number): Dye => mixed(SHELL, SPOT, 0.85 * soft(0.62, 0.72, 0.5 + 0.5 * Math.sin(9.5 * x + 1.7) * Math.sin(8.3 * y + 0.6) * Math.cos(5 * z)));
/** A part of it between two heights, its broken edge in jags. */
function shell(low: number, high: number): Form {
  return new Form().skin(26, 40, (u, a): Point => { const jag = 0.045 * (Math.abs((((a / (2 * Math.PI)) * 9) % 1) - 0.5) * 4 - 1), v = high + (low - high) * u + (high < 1 ? jag * (1 - u) ** 4 : 0) + (low > 0 ? jag * u ** 4 : 0), r = round(clamp(v)); return [r * Math.cos(a), v, r * Math.sin(a)]; }, () => 0.2, (u, a) => { const v = high + (low - high) * u, r = round(clamp(v)); return { dye: speckled(r * Math.cos(a), v, r * Math.sin(a)), milk: 0.86, sugar: 0.2 }; });
}
/** Cracks that run over it, through which it glows: the more, the farther it is. */
const cracks = (many: number) => (): Form => { const form = new Form(); for (let i = 0; i < many; i++) form.string((t): Point => { const a = 0.55 + 0.62 * i + 0.16 * Math.sin(11 * t + i), v = 0.60 + (i % 2 ? 0.26 : -0.24) * t + 0.03 * Math.sin(15 * t), r = round(v) + 0.008; return [r * Math.cos(a), v, r * Math.sin(a)]; }, 0.013, { dye: [150, 40, 40], milk: 0.95 }, 18); return form; };
/** The small dragon: hardly out, and already with wings, two round horns and half of its egg for a hat. */
function dragon(): Form {
  const form = new Form();
  for (const side of [-1, 1]) form.petal([0.12 * side, 0.36, -0.10], { way: side > 0 ? 0.62 : Math.PI - 0.62, long: 0.52, spread: 1.0, foot: 0.05, tongues: 3, rays: 3, full: 3, paint: { dye: WING }, rim: BELLY, rows: 30, steps: 8 });
  form.string((t): Point => [-0.10 - 0.42 * t, 0.10 + 0.26 * t * t, -0.05], 0.060, { dye: LEAF, milk: 0.8 }, 18).petal([-0.50, 0.34, -0.05], { way: 2.0, long: 0.16, spread: 1.4, foot: 0.03, rays: 2, paint: { dye: WING }, rows: 12, steps: 5 });
  form.ball([0, 0.22, 0], [0.225, 0.235, 0.20], { dye: LEAF, milk: 0.8 }, 16, 24).ball([0.02, 0.19, 0.10], [0.145, 0.175, 0.13], { dye: BELLY, milk: 0.9 }, 12, 18);
  for (const side of [-1, 1]) form.ball([0.12 * side, 0.01, 0.10], [0.085, 0.045, 0.09], { dye: LEAF, milk: 0.85 }, 7, 12).ball([0.13 * side, 0.80, 0.02], [0.035, 0.075, 0.035], { dye: BELLY, milk: 0.9 }, 8, 10);
  form.ball([0, 0.60, 0.02], [0.245, 0.215, 0.21], { dye: LEAF, milk: 0.8 }, 18, 26).ball([0.0, 0.535, 0.17], [0.150, 0.095, 0.10], { dye: mixed(LEAF, BELLY, 0.5), milk: 0.88 }, 10, 18);
  form.string((t): Point => { const k = 2 * t - 1; return [0.085 * k, 0.500 + 0.026 * k * k, 0.262 - 0.03 * k * k]; }, 0.0095, { dye: [40, 110, 80], milk: 0.9 }, 8);
  for (const side of [-1, 1]) form.ball([0.045 * side, 0.572, 0.262], [0.014, 0.012, 0.01], { dye: [40, 110, 80], milk: 0.9 }, 5, 8);
  return form.eye([-0.115, 0.665, 0.170], 0.062).eye([0.115, 0.665, 0.170], 0.062);
}
const eggAt = (x: number, y: number, high: number, part: number, pitch: number): Piece[] => { const n = Math.min(4, Math.floor(5 * part)), at = { x, y, width: high, pitch, isFirm: true }; return [{ ...at, kind: "egg-whole", heart: WARM }, ...(n ? [{ ...at, kind: `egg-cracks-${n}` }] : [])]; };
function begins(where: Where): Play | null {
  const cave = caveBeside(where, true);
  if (!cave) return null;
  const { x, floor } = cave, y = floor + 0.42;
  let part = 0, rock = 0, outX = x, outY = y + 0.1, clock = 0;
  return {
    get x() { return outX; }, get y() { return outY + 0.5; }, get part() { return part; },
    step(dt, truth, _, does, since) {
      const { you } = truth;
      clock += dt;
      if (since >= 0) { if (since < 0.45) return; const [toX, toY] = dances(you, since, x > you.x ? 0 : 3.14, x > you.x ? -0.35 : 0.35, 1.35), k = ease(dt, 0.22); return void (outX += (toX - outX) * k, outY += (Math.max(floor + 0.2, toY - 0.5) - outY) * k); }
      const near = far(truth, x, y + 0.5) < EGG.near + 0.5 * you.width && !you.heldBy;
      part = clamp(part + (near ? dt / EGG.warms : -0.12 * dt)), rock += (Number(near) - rock) * ease(dt, 0.4);
      if (near) does.calm(2);
    },
    pieces(time, since): Piece[] {
      const nest: Piece = { kind: "egg-nest", x, y: floor, width: 0.72, isFirm: true };
      // It knocks from within, more and more often.
      if (since < 0) { const knocks = Math.max(0, Math.sin((3 + 5 * part) * clock)) ** 6; return [nest, ...eggAt(x, y - 0.12, EGG.high, part, rock * knocks * (0.10 + 0.14 * part) * (Math.sin(1.9 * clock) > 0 ? 1 : -1) + 0.02 * Math.sin(1.2 * time))]; }
      const t = smooth(0, 0.35, since), fades = smooth(FEAST, FEAST - 0.5, since), flaps = 1 + 0.06 * Math.sin(16 * since), size = EGG.high * 1.15 * t * fades * flaps;
      return [nest, { kind: "egg-low", x, y: y - 0.12, width: EGG.high * fades, isFirm: true, pitch: 0.12 * t },
        { kind: "egg-dragon", x: outX, y: outY - 0.12, width: size + 1e-3, isFirm: true, pitch: 0.12 * Math.sin(5 * since), isBefore: since > 0.3 }, { kind: "egg-top", x: outX + 0.02, y: outY - 0.12 + size * 0.28, width: 0.80 * size + 1e-3, isFirm: true, pitch: 0.12 * Math.sin(5 * since) - 0.12, isBefore: since > 0.3 }];
    },
    shines: (time, since) => [{ x: since < 0 ? x : outX, y: (since < 0 ? y : outY) + 0.5, size: 3.6, much: 0.32 + 0.05 * Math.sin((2 + 4 * part) * time) + 0.3 * part, light: LIGHT }],
  };
}
const kind = (make: () => Form) => ({ make, tall: 1, shows: 0 });
export const find: Find = {
  kinds: { "egg-nest": warmnest, "egg-whole": kind(() => shell(0, 1)), "egg-low": kind(() => shell(0, 0.46)), "egg-top": kind(() => shell(0.62, 1)), "egg-dragon": kind(dragon), ...Object.fromEntries([1, 2, 3, 4].map((n) => [`egg-cracks-${n}`, kind(cracks(2 * n))])) }, begins,
  sits: (time) => { const pitch = 0.06 * Math.sin(1.9 * time), y = -0.44 + 0.015 * Math.sin(3.8 * time), at = { x: 0.02, y, isFirm: true, pitch }; return [{ ...at, kind: "egg-dragon", width: 0.98 }, { ...at, x: 0.02 - 0.27 * pitch, y: y + 0.29, kind: "egg-top", width: 0.76 }]; },
};
