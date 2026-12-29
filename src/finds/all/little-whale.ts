import { clamp, ease } from "../../core.ts";
import { Form, type Dye, type Point } from "../../looks/form.ts";
import { capped, smooth as soft } from "../../looks/form.ts";
import { quick } from "../../rules/numbers.ts";
import { dances, far, FEAST, type Find, type Piece, type Play, type Where } from "../find.ts";

/** How large it is, how fast it swims, how slowly you swim to be kind to it, how near, and for how long until it knows you. */
const LITTLE = { wide: 1.35, fast: 1.5, kind: 4.6, near: 2.9, knows: 3.6, stays: 60 } as const;
const BLUE: Dye = [92, 160, 255], CREAM: Dye = [255, 250, 240], ROSE: Dye = [255, 176, 196], LIGHT = [0.74, 0.88, 1.0] as const, WARM = [0.10, 0.16, 0.30] as const;
const SPRAY = [[0.70, 0.90, 1.0], [1.0, 1.0, 1.0], [1.0, 0.74, 0.84]] as const;
/** A whale as small as can be: almost only head, with a wide smile, and a tail that is still too large for it. */
function whale(): Form {
  const form = new Form(), high = (u: number): number => 0.46 * Math.sin(Math.PI * Math.min(1, 0.05 + 0.95 * u ** 0.62)) ** 0.75 * capped(u, 0.16, 0.02) + 0.035, lift = (u: number): number => 0.26 * soft(0.55, 1, u) ** 1.4;
  const at = (u: number, a: number): Point => [0.74 - 1.42 * u, lift(u) + high(u) * Math.cos(a) * (Math.cos(a) < 0 ? 0.96 : 0.92), 0.92 * high(u) * Math.sin(a)];
  form.leaf([-0.64, 0.27, -0.03], { way: 2.0, long: 0.42, wide: 0.12, curl: 0.5, out: -0.10, paint: { dye: BLUE, milk: 0.55 }, hangs: 0 }).leaf([0.12, -0.16, -0.30], { way: -2.2, long: 0.34, wide: 0.11, out: -0.12, paint: { dye: BLUE, milk: 0.5 } });
  form.skin(46, 40, at, (u) => 0.9 * high(u), (u, a) => { const w = soft(-0.12, -0.40, Math.cos(a)) * soft(0.95, 0.7, u), lines = 0.5 + 0.5 * Math.cos(15 * a); return { dye: [0, 1, 2].map((k) => BLUE[k]! + (CREAM[k]! - BLUE[k]! - (w > 0.9 ? 22 * lines : 0)) * w) as unknown as Dye, milk: 0.62 + 0.32 * w }; });
  form.leaf([-0.64, 0.27, 0.03], { way: 3.25, long: 0.44, wide: 0.12, curl: -0.5, out: 0.10, paint: { dye: BLUE, milk: 0.55 }, hangs: 0 }).leaf([0.14, -0.15, 0.36], { way: -2.4, long: 0.38, wide: 0.12, out: 0.12, curl: -0.3, paint: { dye: BLUE, milk: 0.6 } });
  form.string((t): Point => { const k = 2 * t - 1; return [0.47 + 0.20 * k, -0.045 + 0.075 * k * k, 0.345 - 0.10 * k - 0.05 * k * k]; }, 0.013, { dye: [44, 84, 170], milk: 0.9 }, 18).ball([0.27, 0.02, 0.375], [0.065, 0.045, 0.02], { dye: ROSE, milk: 0.8 }, 8, 12);
  return form.eye([0.66, 0.14, 0.13], 0.070).eye([0.38, 0.13, 0.36], 0.088);
}
function begins({ truth, random, side }: Where): Play {
  const { view, tall } = truth;
  let x = view.x + side * (0.5 * view.wide + 1.3), y = clamp(truth.you.y + 2 * random() - 1, 3, tall - 3), part = 0, clock = 0, vx = -side * LITTLE.fast, vy = 0, roll: number = -side, spouts = 9, glad = 0;
  return {
    get x() { return x; }, get y() { return y; }, get part() { return part; }, get isGone() { return clock > LITTLE.stays; },
    step(dt, truth, _, does, since) {
      const { you, tall } = truth, own = quick(you.width), dx = you.x - x, dy = you.y - y, near = far(truth, x, y) < LITTLE.near + 0.7 * you.width && !you.heldBy, slow = Math.hypot(you.vx, you.vy) < LITTLE.kind * own;
      clock += dt * (near ? 0.3 : 1), spouts += dt, glad += (Number(near && slow) - glad) * ease(dt, 0.4);
      if (since >= 0) { if (spouts > 0.9 && since < 1.6) spouts = 0; const [toX, toY] = dances(you, since, dx > 0 ? 3.3 : -0.2, 0.5 * (dx > 0 ? 1 : -1), 1.45), k = ease(dt, 0.25), was = x; x += (toX - x) * k, y += (toY - y) * k; return void (roll += ((Math.sign(x - was) || roll) - roll) * ease(dt, 0.12)); }
      if (near && slow) part = Math.min(1, part + dt / LITTLE.knows), does.calm(1.5); else part = Math.max(0, part - 0.25 * dt);
      // Alone it swims to and fro and looks for somebody. Whoever is kind to it has it at his side.
      const wide = 1.3 * you.width + 0.9, toX = near ? clamp((dx - Math.sign(dx) * wide) * 1.4, -3.6, 3.6) * own : Math.sign(vx || 1) * LITTLE.fast * own, toY = near ? clamp(dy, -1.6, 1.6) * own : 0.5 * Math.sin(0.8 * clock) - 0.4 * (y > tall - 2.6 ? 1 : 0);
      if (!near && (x - truth.view.x) * vx > 0 && Math.abs(x - truth.view.x) > 0.34 * truth.view.wide) vx = -vx;
      vx += (toX - vx) * ease(dt, 0.5), vy += (toY - vy) * ease(dt, 0.5), x += vx * dt, y = clamp(y + vy * dt, 2, tall - 1.4);
      const looks = near ? Math.sign(dx) : Math.sign(vx);
      roll += ((looks || roll) - roll) * ease(dt, 0.18);
      if (part > 0.5 && spouts > 1.6) spouts = 0;
    },
    pieces(time, since): Piece[] {
      const size = LITTLE.wide * (since < 0 ? 1 : Math.min(1, 5 * (1 - since / FEAST)) * (1 + 0.12 * Math.sin(Math.min(1, since) * Math.PI))), all: Piece[] = [];
      // It blows a small fountain as it is glad.
      if (spouts < 1.1) for (let i = 0; i < 12; i++) { const t = spouts - 0.02 * i, a = ((i % 5) - 2) * 0.42; if (t > 0 && t < 0.95) all.push({ kind: "sprinkle", x: x + size * (0.22 * roll + a * t), y: y + size * (0.42 + 1.9 * t - 1.9 * t * t), width: 0.17 * size * (1 - t / 0.95), isFirm: true, dye: SPRAY[i % 3]!, isBefore: true }); }
      return [...all, { kind: "little-whale", x, y: y + 0.05 * Math.sin(2 * time), width: size, roll, pitch: 0.10 * Math.sin(1.5 * time) + 0.12 * glad, beat: (3 + 4 * glad) * time, heart: WARM, isBefore: since >= 0 }];
    },
    shines: (time) => [{ x, y, size: 3.4, much: 0.26 + 0.06 * Math.sin(1.5 * time) + 0.15 * part, light: LIGHT }],
  };
}
export const find: Find = {
  kinds: { "little-whale": { make: whale, tall: 1, shows: 0.10 } }, begins,
  sits: (time) => { const t = time % 3.4; return [...(t < 0.9 ? [0, 1, 2, 3, 4].map((i): Piece => ({ kind: "sprinkle", x: 0.12 + (i - 2) * 0.34 * t, y: 0.22 + 0.9 * t - 1.05 * t * t, width: 0.09 * (1 - t / 0.9), isFirm: true, dye: SPRAY[i % 3]! })) : []), { kind: "little-whale", x: 0, y: -0.10 + 0.02 * Math.sin(1.6 * time), width: 0.82, beat: 3 * time, pitch: 0.05 * Math.sin(1.1 * time), heart: WARM }]; },
};
