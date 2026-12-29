import { ease } from "../../core.ts";
import { Form, mixed, smooth as soft, type Dye } from "../../looks/form.ts";
import { FEAST, type Find, type Piece, type Play, type Where } from "../find.ts";

/** How high it is, how fast it drifts, and how far beside its middle you may come down on it, in your widths and in units. */
const DUCK = { high: 1.55, drifts: 0.45, beside: [0.95, 0.85], stays: 46 } as const;
const SUN: Dye = [255, 200, 40], CREAM: Dye = [255, 232, 120], BEAK: Dye = [255, 126, 50], LIGHT = [1.0, 0.90, 0.55] as const;
/** Of soft marzipan: a round body with its tail up, a round head, and a beak that smiles. Its waterline is at 0. */
function duck(): Form {
  const form = new Form(), paint = (y: number) => ({ dye: mixed(SUN, CREAM, soft(0.05, 0.75, y)), milk: 0.96, sugar: 0.10 });
  form.skin(34, 32, (u, a) => { const x = 0.62 - 1.30 * u, r = Math.sin(Math.PI * Math.min(1, 0.02 + 0.98 * u ** 0.92)) ** 0.62, tail = soft(0.70, 1, u); return [x, 0.05 + 0.34 * r * Math.cos(a) * (Math.cos(a) < 0 ? 0.92 : 1) + 0.34 * tail ** 1.6, 0.36 * r * Math.sin(a) * (1 - 0.5 * tail)]; }, () => 0.30, (u, a) => paint(0.34 * Math.cos(a) + 0.3 * soft(0.7, 1, u)));
  form.ball([0.34, 0.56, 0], [0.285, 0.285, 0.275], paint(0.5), 20, 28);
  form.skin(16, 20, (u, a) => { const r = 0.115 * Math.sin(Math.PI * Math.min(1, 0.30 + 0.70 * u)) ** 0.7; return [0.56 + 0.26 * u, 0.50 + 0.04 * u * u + 0.62 * r * Math.cos(a), 0.05 + 1.1 * r * Math.sin(a)]; }, () => 0.06, () => ({ dye: BEAK, milk: 0.75 }));
  form.string((t) => [0.60 + 0.21 * t, 0.485 + 0.05 * t * t, 0.16 - 0.09 * t], 0.011, { dye: [206, 78, 30], milk: 0.8 }, 10);
  // A wing with three round feathers.
  for (const [x, y, w] of [[-0.24, 0.17, 0.17], [-0.14, 0.12, 0.20], [0.0, 0.09, 0.22]] as const) form.ball([x, y, 0.30], [w, 0.115, 0.07], { dye: CREAM, milk: 0.8 }, 10, 16);
  return form.eye([0.45, 0.635, 0.215], 0.058).eye([0.60, 0.625, 0.09], 0.050);
}
function begins({ truth, side }: Where): Play | null {
  if (truth.springs?.some(({ x }) => Math.abs(x - truth.view.x - side * (0.5 * truth.view.wide + 1.5)) < 3)) return null;
  let x = truth.view.x + side * (0.5 * truth.view.wide + 1.5), roll = -side, part = 0, clock = 0, squash = 0, springs = 0, up = 0, rises = 0, tilt = 0, wasBelow = false, wasOut = 0;
  return {
    get x() { return x; }, y: truth.tall + 0.2, get part() { return part; }, get isGone() { return clock > DUCK.stays; },
    step(dt, truth, _, does, since) {
      const { you, tall } = truth;
      clock += dt, springs += (-160 * squash - 9 * springs) * dt, squash += springs * dt, tilt *= 1 - ease(dt, 0.4), rises -= 9 * dt, up = Math.max(0, up + rises * dt);
      if (up === 0 && rises < 0) { if (rises < -2) springs -= 1.4; rises = 0; }
      if (since >= 0) {
        // It hops along beside you for joy: three leaps, each with a squeak.
        const s = Math.sign(you.x - x) || 1;
        if (up === 0 && since > 0.25 && since < FEAST - 0.7) rises = 4.2, roll = s;
        return void (x += (you.x - s * (1.1 * you.width + 0.6) - x) * ease(dt, 0.45) * Number(up > 0));
      }
      x -= side * DUCK.drifts * dt;
      const dx = you.x - x, [mine, more] = DUCK.beside, isNear = Math.abs(dx) < mine * you.width + more;
      wasOut = you.y > tall ? 0.35 : wasOut - dt;
      if (isNear && wasOut > 0 && you.vy < 0.5 && you.y < tall + DUCK.high * 0.75 + 0.35 * you.width && you.y > tall - 0.4) { part = 1, springs = -9, does.push(0, 5 * you.width + 1.2 * Math.abs(you.vy)); return; }
      // From below it is only lifted, and looks surprised.
      const isBelow = isNear && you.y > tall - 0.42 * you.width - 0.45 && you.y <= tall;
      if (isBelow && !wasBelow && you.vy > 0.8) rises = 2.6, up = 0.01, tilt = -0.35 * Math.sign(dx);
      wasBelow = isBelow;
    },
    pieces(time, since): Piece[] {
      const wave = 0.07 * Math.sin(1.7 * time + x), size = DUCK.high * Math.min(1, since < 0 ? 1 : 5 * (1 - since / FEAST));
      return [{ kind: "duck", x, y: truth.tall + 0.06 + wave + up, width: size, pitch: tilt + 0.09 * Math.sin(1.25 * time + 1), roll: Math.sign(roll) || 1, tall: Math.max(-0.45, Math.min(0.35, squash)), gold: 0.7 }];
    },
    shines: (time) => [{ x, y: truth.tall - 0.3, size: 3, much: 0.30 + 0.10 * Math.sin(1.7 * time), light: LIGHT }],
  };
}
export const find: Find = {
  kinds: { duck: { make: duck, tall: 1, shows: 0 } }, begins,
  sits: (time) => [{ kind: "duck", x: -0.02, y: -0.26 + 0.02 * Math.sin(1.8 * time), width: 0.82, pitch: 0.07 * Math.sin(1.3 * time), tall: 0.03 * Math.sin(3.6 * time), gold: 0.45, heart: [0.55, 0.28, 0.0] }],
};
