import { clamp, ease, smooth } from "../../core.ts";
import { limb } from "../../looks/deep/limb.ts";
import { Form, smooth as soft, type Dye, type Paint, type Point } from "../../looks/form.ts";
import { FEAST, type Find, type Piece, type Play, type Where } from "../find.ts";

/** How high it is, how fast it sails, how far to its sides and how deep below it you see it against the sun, and for how long you look up. */
const GLASS = { high: 3.0, sails: 0.8, beside: [0.7, 1.3], below: 5.2, looks: 1.6, stays: 60 } as const;
const ICE: Dye = [214, 246, 255], RIM: Dye = [255, 255, 255], LIGHT = [1.0, 0.86, 0.66] as const, BOW = [[1, 0.5, 0.62], [1, 0.8, 0.45], [0.6, 0.94, 0.66], [0.5, 0.78, 1], [0.78, 0.62, 1]] as const;
const CLEAR: Paint = { dye: ICE, milk: 0.20 }, EDGE: Paint = { dye: RIM, milk: 0.85 };
/** A ship with three masts, blown out of clear sugar. One sees it only by the light that it breaks. Its waterline is at 0, and it is 1 high over that. */
function ship(): Form {
  const form = new Form(), rail = (x: number): number => 0.09 + 0.16 * Math.abs(x / 0.72) ** 2.2, keel = (x: number): number => -0.24 + 0.12 * Math.abs(x / 0.72) ** 2.6;
  form.skin(44, 30, (u, a): Point => { const x = 0.72 * Math.cos(Math.PI * u), top = rail(x), low = keel(x), c = Math.cos(a), ends = Math.sin(Math.PI * u) ** 0.5; return [x + 0.10 * Math.sign(x) * Math.max(0, c) * Math.abs(x / 0.72) ** 3, 0.5 * (top + low) + 0.5 * (top - low) * Math.sign(c) * Math.abs(c) ** 0.6, 0.17 * ends * Math.sin(a)]; }, () => 0.09, () => CLEAR);
  form.string((t): Point => { const x = 0.80 * (2 * t - 1); return [x, 0.095 + 0.16 * Math.abs(x / 0.76) ** 2.2, 0.10]; }, 0.024, EDGE, 40).string((t): Point => { const x = 0.60 * (2 * t - 1); return [x, -0.02 + 0.05 * Math.abs(x), 0.15]; }, 0.010, EDGE, 26);
  for (const [x, high] of [[-0.40, 0.80], [0.02, 1.0], [0.42, 0.78]] as const) {
    limb(form, (u): Point => [x, 0.05 + (high - 0.05) * u, 0], (u) => 0.021 * (1 - 0.4 * u), { rows: 6, round: 8, paint: () => EDGE });
    for (const [low, up, wide] of [[0.24, 0.24 + 0.36 * high, 0.19], [0.27 + 0.36 * high, 0.93 * high, 0.14]] as const) {
      // Sails full of wind, as thin as a bubble.
      form.skin(18, 28, (u, a): Point => { const k = Math.cos(a), v = 1 - u, w = wide * (0.86 + 0.14 * u), full = 0.09 * Math.sin(Math.PI * Math.min(1, 0.1 + 0.9 * u)); return [x + 0.02 + w * k + full * (1 - 0.6 * k * k), low + (up - low) * v - 0.03 * (1 - k * k) * soft(0.6, 1, u), 0.03 + 0.012 * Math.sign(Math.sin(a)) * Math.sqrt(1 - k * k) + 0.06 * k]; }, () => 0.05, () => CLEAR);
      form.string((t): Point => { const k = 2 * t - 1; return [x + 0.02 + wide * k + 0.055 * (1 - 0.6 * k * k), low - 0.028 * (1 - k * k), 0.06]; }, 0.013, EDGE, 16).string((t): Point => [x - wide * 0.84 + 0.04 + 2 * 0.86 * wide * t, up, 0.03], 0.013, EDGE, 8);
    }
  }
  return form.petal([0.02, 0.985, 0], { way: Math.PI - 0.1, long: 0.16, spread: 0.3, foot: 0.03, wave: 0.03, rays: 2, paint: { dye: RIM }, rows: 8, steps: 6 });
}
function begins({ truth, side }: Where): Play {
  let x = truth.view.x + side * (0.5 * truth.view.wide + 2.2), part = 0, clock = 0, lift = 0;
  return {
    get x() { return x; }, y: truth.tall + 0.9, get touch() { return [x, truth.tall - 0.5] as const; }, get part() { return part; }, get isGone() { return clock > GLASS.stays; },
    step(dt, truth, _, does, since) {
      const { you, tall, view } = truth;
      if (Math.abs(x - view.x) < 0.5 * view.wide + 1.5 && (since >= 0 || you.y > tall - 6.5)) does.looks(tall + (since < 0 ? 0.95 : 1.25) * GLASS.high);
      // Found, it is full of light, and the wind lifts it off the waves.
      if (since >= 0) return void (lift += (0.9 * smooth(0.6, FEAST, since) - lift) * ease(dt, 0.5), x -= side * 1.6 * dt);
      const [wide, more] = GLASS.beside, isBelow = Math.abs(you.x - x) < wide * you.width + more && you.y < tall - 0.2 * you.width && you.y > tall - GLASS.below && !you.heldBy;
      clock += dt * (isBelow ? 0.3 : 1), x -= side * GLASS.sails * dt * (isBelow ? 0.3 : 1), part = clamp(part + (isBelow ? dt / GLASS.looks : -0.5 * dt));
      if (isBelow) does.calm(1.2);
    },
    pieces(time, since): Piece[] {
      const y = truth.tall + 0.10 + 0.07 * Math.sin(1.1 * time) + lift, size = GLASS.high * (since < 0 ? 1 : Math.min(1, 6 * (1 - since / FEAST))), all: Piece[] = [{ kind: "glass-ship", x, y, width: size, pitch: 0.035 * Math.sin(1.1 * time + 1), roll: -side, isFirm: true }];
      // The light that it breaks: all colours run along its sails.
      const much = since < 0 ? 0.25 + 0.75 * part : 1;
      for (let i = 0; i < 9; i++) { const t = (0.23 * time + i / 9) % 1, k = ((0.618 * i) % 1) * 1.2 - 0.6; all.push({ kind: "sparkle", x: x + size * k, y: y + size * (0.05 + 0.85 * t), width: 0.13 * size * 0.33 * much * Math.sin(Math.PI * t) + 1e-3, isFirm: true, dye: BOW[i % 5]!, isBefore: true }); }
      return all;
    },
    shines: (time, since) => [{ x, y: truth.tall - 0.4, size: 4.5, much: 0.26 + 0.06 * Math.sin(1.4 * time) + 0.3 * (since < 0 ? part : 1), light: LIGHT }],
  };
}
export const find: Find = {
  kinds: { "glass-ship": { make: ship, tall: 1, shows: 0 } }, begins,
  sits: (time) => [{ kind: "glass-ship", x: 0, y: -0.28 + 0.02 * Math.sin(1.2 * time), width: 0.80, pitch: 0.05 * Math.sin(1.2 * time + 1), isFirm: true }, ...[0, 1, 2, 3, 4].map((i): Piece => { const t = (0.23 * time + i / 5) % 1; return { kind: "sparkle", x: ((0.618 * i) % 1) * 0.9 - 0.45, y: -0.25 + 0.7 * t, width: 0.045 * Math.sin(Math.PI * t) + 1e-3, isFirm: true, dye: BOW[i]! }; })],
};
