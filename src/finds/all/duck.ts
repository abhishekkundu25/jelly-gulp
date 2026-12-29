import { clamp, ease, smooth } from "../../core.ts";
import { Form, mixed, smooth as soft, type Dye } from "../../looks/form.ts";
import { FEAST, type Find, type Piece, type Play, type Where } from "../find.ts";

/**
 * How high it is, how much of that is over the water, how fast it drifts, and how far beside its middle you may come down on it, in your widths and in units.
 * One is to know it for a duck from well below: so it swims high, always from the side, and the picture goes up to its head.
 */
const DUCK = { high: 1.5, floats: 0.17, drifts: 0.45, beside: [0.95, 0.85], stays: 46, over: 1.05 } as const;
const SUN: Dye = [255, 196, 30], CREAM: Dye = [255, 226, 96], BEAK: Dye = [255, 112, 36], LIGHT = [1.0, 0.90, 0.55] as const, WARM = [0.42, 0.21, 0.0] as const;
/** Of soft marzipan: a round body with its tail up, a large round head on a neck, and an orange beak, shut or open for a quack. Its middle lies a little over its belly. */
function duck(quacks: boolean): Form {
  const form = new Form(), paint = (y: number) => ({ dye: mixed(SUN, CREAM, soft(0.05, 0.75, y)), milk: 0.96, sugar: 0.10 }), RED = { dye: BEAK, milk: 0.95 };
  form.skin(34, 32, (u, a) => { const x = 0.60 - 1.24 * u, r = Math.sin(Math.PI * Math.min(1, 0.02 + 0.98 * u ** 0.92)) ** 0.62, tail = soft(0.70, 1, u); return [x, 0.04 + 0.30 * r * Math.cos(a) * (Math.cos(a) < 0 ? 0.9 : 1) + 0.34 * tail ** 1.6, 0.34 * r * Math.sin(a) * (1 - 0.5 * tail)]; }, () => 0.30, (u, a) => paint(0.34 * Math.cos(a) + 0.3 * soft(0.7, 1, u)));
  form.ball([0.31, 0.34, 0], [0.19, 0.24, 0.18], paint(0.35), 14, 22).ball([0.35, 0.62, 0], [0.31, 0.30, 0.29], paint(0.55), 22, 30);
  // The upper half of its beak, broad and turned up at its tip, and the lower one.
  const half = (up: number, lift: number): Form => form.skin(16, 22, (u, a) => { const r = Math.sin(Math.PI * Math.min(1, 0.28 + 0.72 * u)) ** 0.6; return [0.56 + 0.34 * u - 0.03 * Math.abs(lift) * u, 0.565 + 0.035 * up + lift * u + 0.05 * u * u * up + 0.055 * r * Math.cos(a), 0.05 + 0.135 * r * Math.sin(a)]; }, () => 0.06, () => RED);
  half(-0.8, quacks ? -0.16 : 0), half(1, quacks ? 0.10 : 0.01);
  if (!quacks) form.string((t) => [0.60 + 0.27 * t, 0.558 + 0.055 * t * t, 0.185 - 0.09 * t], 0.010, { dye: [196, 66, 20], milk: 0.9 }, 12);
  // A wing with three round feathers.
  for (const [x, y, w] of [[-0.25, 0.15, 0.17], [-0.15, 0.10, 0.20], [-0.01, 0.07, 0.22]] as const) form.ball([x, y, 0.29], [w, 0.115, 0.07], { dye: CREAM, milk: 0.95, sugar: 0.2 }, 10, 16);
  return form.eye([0.60, 0.70, 0.12], 0.058).eye([0.43, 0.705, 0.245], 0.074);
}
function begins({ truth, side }: Where): Play | null {
  const from = truth.view.x + side * (0.5 * truth.view.wide + 1.2);
  if (truth.springs?.some(({ x }) => Math.abs(x - from) < 3)) return null;
  let x = from, looks: number = -side, part = 0, clock = 0, squash = 0, springs = 0, up = 0, rises = 0, tilt = 0, wasBelow = false, wasOut = 0, quacks = 0;
  return {
    get x() { return x; }, y: truth.tall + 0.35, get touch() { return [x, truth.tall - 0.2] as const; }, get part() { return part; }, get isGone() { return clock > DUCK.stays; },
    step(dt, truth, _, does, since) {
      const { you, tall, view } = truth;
      clock += dt, quacks -= dt, springs += (-160 * squash - 9 * springs) * dt, squash += springs * dt, tilt *= 1 - ease(dt, 0.4), rises -= 9 * dt, up = Math.max(0, up + rises * dt);
      if (up === 0 && rises < 0) { if (rises < -2) springs -= 1.4; rises = 0; }
      // All of it is to be seen, and in its moment the hop as well.
      if (Math.abs(x - view.x) < 0.5 * view.wide + 1 && (since >= 0 || you.y > tall - 6.5)) does.looks(tall + (since < 0 ? DUCK.floats + 0.95 : since < 1.5 ? 2.0 : 1.5) * DUCK.high);
      if (since >= 0) {
        // One high hop in which it turns round once, with two quacks, and then small ones beside you.
        const s = Math.sign(you.x - x) || 1, far = Math.abs(you.x - x);
        if (up === 0 && since > 0.12 && since < 0.4) rises = 4.6, quacks = 0.34; else if (up === 0 && since > 1.35 && since < FEAST - 0.7) rises = 2.6, quacks = 0.26;
        return void (x += s * Math.min(far > 1.8 ? 3.4 * dt : 0, far));
      }
      x -= side * DUCK.drifts * dt;
      const dx = you.x - x, [mine, more] = DUCK.beside, isNear = Math.abs(dx) < mine * you.width + more;
      wasOut = you.y > tall ? 0.35 : wasOut - dt;
      if (isNear && wasOut > 0 && you.vy < 0.5 && you.y < tall + DUCK.high * 0.95 + 0.35 * you.width && you.y > tall - 0.4) { part = 1, springs = -9, looks = Math.sign(dx) || looks, quacks = 0.4, does.push(0, 5 * you.width + 1.2 * Math.abs(you.vy)); return; }
      // From below it is only lifted, and complains.
      const isBelow = isNear && you.y > tall - 0.42 * you.width - 0.45 && you.y <= tall;
      if (isBelow && !wasBelow && you.vy > 0.8) rises = 2.6, up = 0.01, quacks = 0.3, tilt = -0.35 * Math.sign(dx);
      wasBelow = isBelow;
    },
    pieces(time, since): Piece[] {
      const wave = 0.05 * Math.sin(1.7 * time + x), size = DUCK.high * Math.min(1, since < 0 ? 1 : 5 * (1 - since / FEAST)), turned = since < 0 ? 0 : 2 * Math.PI * smooth(0.16, 1.14, since);
      return [{ kind: quacks > 0 ? "duck-quacks" : "duck", x, y: truth.tall + DUCK.floats * DUCK.high + wave + up, width: size, pitch: tilt + 0.07 * Math.sin(1.25 * time + 1), roll: looks * Math.cos(turned), tall: clamp(squash, -0.45, 0.35), gold: 0.45, heart: WARM }];
    },
    shines: (time) => [{ x, y: truth.tall - 0.3, size: 3, much: 0.30 + 0.10 * Math.sin(1.7 * time), light: LIGHT }],
  };
}
const kind = (quacks: boolean) => ({ make: () => duck(quacks), tall: 1, shows: 0 });
export const find: Find = {
  kinds: { duck: kind(false), "duck-quacks": kind(true) }, begins,
  sits: (time) => [{ kind: time % 5 > 4.7 ? "duck-quacks" : "duck", x: -0.06, y: -0.30 + 0.02 * Math.sin(1.8 * time), width: 0.82, pitch: 0.06 * Math.sin(1.3 * time), tall: 0.03 * Math.sin(3.6 * time), gold: 0.45, heart: WARM }],
};
