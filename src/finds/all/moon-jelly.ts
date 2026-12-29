import { clamp, ease, smooth } from "../../core.ts";
import { Form, mixed, type Dye, type Point } from "../../looks/form.ts";
import { quick } from "../../rules/numbers.ts";
import { groundAt } from "../../seas/ground.ts";
import { dances, FEAST, type Find, type Piece, type Play, type Where } from "../find.ts";

/** How large it is, how still you hang and for how long until it comes, how fast it sinks to you, and for how long it stays with you until it trusts you. */
const MOON = { wide: 1.9, still: 0.85, waits: 1.1, comes: 2.6, trusts: 1.3, near: 1.5 } as const;
const PEARL: Dye = [236, 242, 255], SKY: Dye = [150, 182, 255], LILAC: Dye = [206, 176, 255], PLUM: Dye = [156, 104, 246], LIGHT = [0.62, 0.74, 1.0] as const, GLOW = [0.30, 0.38, 0.62] as const;
/** A bell of milk glass with four rings of light in it, a hem of short fringes, and four veils below. Its hem is at 0. */
function moon(): Form {
  const form = new Form();
  for (const [x, wide, z] of [[-0.20, 0.13, -0.1], [0.20, 0.13, -0.1], [-0.08, 0.14, 0.05], [0.09, 0.14, 0.08]] as const) form.veil((s, t): Point => [x + wide * (2 * s - 1) * (1 - 0.45 * t) + 0.05 * Math.sin(5 * t + 9 * x), 0.06 - 0.62 * t, z + 0.05 * Math.sin(9 * s + 6 * t)], { rays: 4, full: 6, rows: 14, steps: 14, hangs: 1, paint: { dye: LILAC } });
  for (let i = 0; i < 17; i++) { const a = Math.PI * (i / 16), x = 0.49 * Math.cos(a); form.string((t): Point => [x * (1 + 0.05 * t), 0.02 - (0.17 + 0.05 * Math.sin(4 * i)) * t, 0.30 * Math.sin(a)], 0.0075, { dye: PEARL, milk: 0.8 }, 7); }
  form.skin(34, 44, (u, a) => { const h = Math.cos(0.5 * Math.PI * u), r = 0.50 * Math.sin(0.5 * Math.PI * u) ** 0.9 * (1 + 0.018 * Math.cos(16 * a) * u); return [r * Math.cos(a), 0.46 * h ** 0.85, 0.8 * r * Math.sin(a)]; }, () => 0.16, (u) => ({ dye: mixed(PEARL, SKY, 0.8 * u), milk: 0.34 + 0.35 * u ** 3 }));
  // The four rings, as every child knows them.
  for (const [x, y, w] of [[-0.215, 0.215, 0.085], [0.215, 0.215, 0.085], [-0.075, 0.275, 0.072], [0.080, 0.275, 0.072]] as const) form.skin(28, 9, (u, a) => { const t = 2 * Math.PI * u, r = w + 0.026 * Math.cos(a); return [x + r * Math.cos(t), y + 0.68 * r * Math.sin(t), 0.33 + 0.02 * Math.sin(a)]; }, () => 0.02, () => ({ dye: PLUM, milk: 0.95 }), undefined, true);
  return form.eye([-0.085, 0.105, 0.400], 0.034).eye([0.095, 0.105, 0.400], 0.034);
}
function begins({ truth, side }: Where): Play {
  const { view } = truth;
  let x = view.x + side * 0.22 * view.wide, y = view.y + 0.5 * view.tall + 2.2, calm = 0, part = 0, vx = 0, vy = 0;
  return {
    get x() { return x; }, get y() { return y; }, get part() { return part; },
    step(dt, truth, _, does, since) {
      const { you, view, tall } = truth, own = quick(you.width);
      if (since >= 0) { const [toX, toY] = dances(you, since, side > 0 ? -0.35 : 3.5, 0.10 * side), k = ease(dt, 0.45); return void (x += (toX - x) * k, y += (Math.max(toY, groundAt(x) + 1.2) - y) * k); }
      const isStill = Math.hypot(you.vx, you.vy) < MOON.still * own && !you.heldBy, hidden = view.y + 0.5 * view.tall + 2.2;
      calm = isStill ? calm + dt : Math.max(0, Math.min(calm, MOON.waits + 0.4) - 1.6 * dt);
      const comes = calm > MOON.waits, toX = comes ? you.x + side * 0.55 * you.width : view.x + side * 0.22 * view.wide, toY = comes ? Math.min(tall - 1.2, you.y + 1.05 * you.width + 1.0) : hidden, dx = toX - x, dy = toY - y, way = Math.hypot(dx, dy) || 1e-6;
      // It moves in strokes, and is quicker to come than to go.
      const fast = Math.min(1.6 * way, (comes ? MOON.comes : 1.7) * own) * (0.75 + 0.35 * Math.sin(3.2 * truth.time)), k = ease(dt, 0.35);
      vx += ((dx / way) * fast - vx) * k, vy += ((dy / way) * fast - vy) * k, x += vx * dt, y += vy * dt;
      if (calm > 0.5) does.calm(1.5);
      part = clamp(part + (comes && way < MOON.near ? dt / MOON.trusts : -0.6 * dt));
    },
    pieces(time, since): Piece[] {
      const pulse = Math.sin(3.2 * time), away = since < 0 ? 1 : smooth(FEAST, FEAST - 0.6, since);
      return [{ kind: "moon-jelly", x, y, width: MOON.wide * (1 + 0.05 * pulse + 0.10 * part) * away, pitch: clamp(-0.10 * vx, -0.3, 0.3) + (since < 0 ? 0 : 0.12 * Math.sin(3 * since)), isFirm: true, bend: 0.10, beat: 1.6 * time, heart: GLOW }];
    },
    shines: (time) => [{ x, y: y + 0.4, size: 3.4 + 0.8 * part, much: 0.24 + 0.04 * Math.sin(3.2 * time) + 0.08 * part, light: LIGHT }],
  };
}
export const find: Find = {
  kinds: { "moon-jelly": { make: moon, tall: 1, shows: 0 } }, begins,
  sits: (time) => [{ kind: "moon-jelly", x: 0, y: -0.02 + 0.03 * Math.sin(1.6 * time), width: 0.88 * (1 + 0.03 * Math.sin(2.4 * time)), isFirm: true, bend: 0.10, beat: 1.6 * time, heart: GLOW }],
};
