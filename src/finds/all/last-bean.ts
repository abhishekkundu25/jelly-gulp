import { clamp, ease } from "../../core.ts";
import { capped, Form, type Dye } from "../../looks/form.ts";
import { quick } from "../../rules/numbers.ts";
import { dances, far, glad, isSeen, type Find, type Piece, type Play, type Where } from "../find.ts";

/** How small it is in this sea, how near you swim beside it and no nearer, how slowly, and for how long until it knows you again. */
const BEAN = { wide: 0.46, near: 3.0, bites: 0.62, knows: 2.6, kind: 4.2, swims: 1.3, stays: 70 } as const;
const HONEY: Dye = [255, 176, 40], LIGHT = [1.0, 0.86, 0.46] as const, WARM = [0.75, 0.36, 0.04] as const, DYE = [1.0, 0.72, 0.16] as const;
const bow = (x: number): number => 0.09 - 0.26 * (x - 0.16) ** 2, thick = (u: number): number => (4 * u * (1 - u)) ** 0.44, at = (u: number): number => 0.96 - 1.62 * u;
/** The very first bean of the Tide Pool. It has come all the way, with a bundle on a stick. */
const bean = (): Form => new Form()
  .petal([-0.56, -0.05, 0], { way: Math.PI, long: 0.46, spread: 2.0, foot: 0.05, notch: 0.25, hangs: 0, rays: 5, paint: { dye: HONEY }, rows: 16, steps: 6 })
  .string((t) => [0.42 - 1.05 * t, 0.36 + 0.62 * t, 0.10], 0.030, { dye: [150, 92, 54], milk: 0.95 }, 14)
  .skin(24, 30, (u, a) => [at(u), bow(at(u)) + 0.50 * thick(u) * Math.cos(a), 0.48 * thick(u) * Math.sin(a)], (u) => 0.48 * thick(u), () => ({ milk: 0.22 }))
  .skin(18, 22, (u, a) => { const r = 0.27 * Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * u)) ** 0.7 * capped(u, 0.1, 0.05); return [-0.66 + r * Math.cos(a), 1.06 - 0.50 * u, 0.10 + r * Math.sin(a)]; }, () => 0.2, (u, a) => ({ dye: Math.sin(12 * u) * Math.sin(4 * a) > 0.45 ? [255, 255, 255] : [232, 66, 90], milk: 0.95 }))
  .string((t) => { const k = 2 * t - 1; return [0.64 + 0.09 * k, -0.10 + 0.035 * k * k, 0.40]; }, 0.018, { dye: [170, 80, 20], milk: 0.95 }, 8)
  .eye([0.76, 0.13, 0.22], 0.105).eye([0.48, 0.12, 0.37], 0.125);
function begins({ truth, random, side }: Where): Play {
  const { view, tall } = truth;
  let x = view.x + side * (0.5 * view.wide + 0.6), y = clamp(truth.you.y + 3 * random() - 1.5, 2.5, tall - 3), part = 0, clock = 0, vx = -side * BEAN.swims, vy = 0, roll: number = -side, shy = 0;
  return {
    get x() { return x; }, get y() { return y; }, touch: null, get part() { return part; }, get isGone() { return clock > BEAN.stays; },
    step(dt, truth, _, does, since) {
      const { you, view, tall } = truth, own = quick(you.width), dx = x - you.x, dy = y - you.y, off = far(truth, x, y), w = you.width;
      if (since >= 0) { const [toX, toY] = dances(you, since, dx > 0 ? 0.2 : 2.9, 1.5, 0.9), k = ease(dt, 0.14), was = x; x += (toX - x) * k, y += (toY - y) * k; return void (roll += ((Math.sign(x - was) || roll) - roll) * ease(dt, 0.08)); }
      const near = off < BEAN.near + 0.8 * w && !you.heldBy, bites = off < BEAN.bites * w + 0.25;
      clock += dt * (near ? 0.3 : 1), shy = bites ? 1 : Math.max(0, shy - dt);
      // Whoever opens the mouth for it frightens it a little. It is off and comes back: it has come so far, and does not give up.
      if (bites) part = Math.max(0, part - 0.35 * dt); else if (near && Math.hypot(you.vx, you.vy) < BEAN.kind * own) part = Math.min(1, part + dt / BEAN.knows), does.calm(1.5); else part = Math.max(0, part - 0.25 * dt);
      const away = Math.atan2(dy, dx), wide = 1.25 * w + 0.7, toX = shy > 0 ? 9.5 * own * Math.cos(away) : near ? (you.x + (Math.sign(dx) || 1) * wide - x) * 2.2 + 0.8 * you.vx : Math.sign(vx || 1) * BEAN.swims * own, toY = shy > 0 ? 7 * own * Math.sin(away) : near ? (you.y + 0.35 * w - y) * 2.2 + 0.8 * you.vy : 0.5 * Math.sin(1.1 * clock);
      if (!near && (x - view.x) * vx > 0 && Math.abs(x - view.x) > 0.36 * view.wide) vx = -vx;
      vx += (toX - vx) * ease(dt, shy > 0 ? 0.10 : 0.3), vy += (toY - vy) * ease(dt, shy > 0 ? 0.10 : 0.3), x += vx * dt, y = clamp(y + vy * dt, 1.6, tall - 1);
      roll += (((near && shy <= 0 ? Math.sign(-dx) : Math.sign(vx)) || roll) - roll) * ease(dt, 0.12);
    },
    pieces: (time, since): Piece[] => [{ kind: "last-bean", x, y: y + 0.05 * Math.sin(2.4 * time), width: BEAN.wide * (since < 0 ? 1 + 0.35 * part : 1.9) * glad(since), roll, pitch: 0.10 * Math.sin(1.9 * time), beat: 9 * time, dye: DYE, heart: WARM, gold: 0.5, isBefore: true }],
    shines: (time) => (isSeen(truth, x, y, 60) ? [{ x, y, size: 2.6, much: 0.42 + 0.08 * Math.sin(2.1 * time) + 0.25 * part, light: LIGHT }] : []),
  };
}
export const find: Find = {
  kinds: { "last-bean": { make: bean, tall: 1, shows: 0.10, heart: [0.1, 0.05, 0.5] } }, begins,
  sits: (time) => [{ kind: "last-bean", x: 0, y: -0.10 + 0.03 * Math.sin(1.9 * time), width: 0.62, beat: 6 * time, pitch: 0.06 * Math.sin(1.3 * time), dye: DYE, heart: WARM, gold: 0.25 }],
};
