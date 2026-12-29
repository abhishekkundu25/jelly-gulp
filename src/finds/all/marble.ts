import { clamp, ease } from "../../core.ts";
import { Form, type Dye } from "../../looks/form.ts";
import { quick } from "../../rules/numbers.ts";
import { groundAt } from "../../seas/ground.ts";
import { dances, glad, type Find, type Piece, type Play, type Where } from "../find.ts";

/** Half as large, how fast it rolls by itself and with you behind it (`quick`), how near you have to be, how far it rolls, and for how long it waits for you. */
const MARBLE = { half: 0.48, slow: 1.5, fast: 4.2, near: 5.2, rolls: 24, stays: 34 } as const;
const BOW: readonly Dye[] = [[255, 74, 120], [255, 176, 70], [250, 240, 130], [92, 220, 140], [84, 160, 255], [176, 108, 255]], LIGHT = [1.0, 0.86, 0.96] as const;
/** Clear sugar glass, and in it six ribbons that turn around each other. */
const glass = (): Form => new Form().ball([0, 0, 0], [1, 1, 1], { dye: [238, 250, 255], share: 0 }, 26, 34);
function ribbons(): Form {
  const form = new Form();
  for (const [i, dye] of BOW.entries()) form.skin(30, 10, (u, a) => {
    const k = 2 * u - 1, turn = (Math.PI * i) / 3 + 1.5 * k, r = 0.56 * Math.sqrt(Math.max(0, 1 - k * k)), c = Math.cos(a), s = Math.sin(a), wide = 0.22 * Math.sqrt(Math.max(0, 1 - k ** 4));
    return [0.80 * k + 0.02 * c, r * Math.cos(turn) - wide * c * Math.sin(turn), r * Math.sin(turn) + wide * c * Math.cos(turn) + 0.05 * s];
  }, () => 0.06, () => ({ dye, milk: 0.55 }));
  return form;
}
const marbleAt = (x: number, y: number, half: number, turned: number, isBefore = false): Piece[] => [
  { kind: "marble-glass", x, y, width: 2 * half, pitch: turned, isFirm: true, isBefore }, { kind: "marble-ribbons", x, y, width: 2 * half, pitch: turned, isFirm: true, isBefore },
];
function begins({ truth, side }: Where): Play {
  const { view } = truth, goes = -side;
  let x = view.x + side * (0.5 * view.wide + 0.8), y = groundAt(x) + 0.9 * MARBLE.half, v = 0, turned = 0, rolled = 0, part = 0, clock = 0, hop = 0, up = 0;
  return {
    get x() { return x; }, get y() { return y; }, get part() { return part; }, get isGone() { return clock > MARBLE.stays; },
    step(dt, truth, _, does, since) {
      const { you } = truth, own = quick(you.width);
      if (since >= 0) { const [toX, toY] = dances(you, since, goes > 0 ? 0.1 : 3, -1.3 * goes), k = ease(dt, 0.14), was = x; x += (toX - x) * k, y += (toY - y) * k; return void (turned -= (x - was) / MARBLE.half); }
      const near = Math.hypot(you.x - x, you.y - y) < MARBLE.near + 0.6 * you.width && !you.heldBy;
      // It rolls down more quickly than up, and waits a little for whoever falls behind.
      clock += dt * (near ? 0.4 : 1), v += ((near ? MARBLE.fast : clock < 5 ? 2.2 : MARBLE.slow) * own * clamp(1 - 0.9 * goes * (groundAt(x + 0.5 * goes) - groundAt(x)), 0.5, 1.5) - v) * ease(dt, 0.4);
      const by = v * dt;
      x += goes * by, turned -= (goes * by) / MARBLE.half, up = Math.max(0, up + hop * dt), hop = up > 0 ? hop - 12 * dt : near && Math.abs((rolled % 6) - 3) < 0.1 ? 2.6 : 0;
      if (near) rolled += by, does.calm(1.2);
      y = groundAt(x) + 0.9 * MARBLE.half + up, part = Math.min(1, rolled / MARBLE.rolls);
    },
    pieces: (_, since) => marbleAt(x, y, MARBLE.half * glad(since, 0.3), turned, since >= 0 && y < truth.you.y),
    shines: (time) => [{ x, y, size: 2.8, much: 0.42 + 0.14 * Math.sin(5 * time) + 0.2 * part, light: LIGHT }],
  };
}
const kind = (make: () => Form) => ({ make, tall: 2, shows: 0 });
export const find: Find = {
  kinds: { "marble-glass": kind(glass), "marble-ribbons": kind(ribbons) }, begins,
  sits: (time) => { const x = 0.12 * Math.sin(0.8 * time); return marbleAt(x, -0.16, 0.34, -x / 0.34 + 0.6); },
};
