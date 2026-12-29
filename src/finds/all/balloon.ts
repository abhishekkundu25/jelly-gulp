import { ease, smooth } from "../../core.ts";
import { capped, Form, type Dye } from "../../looks/form.ts";
import { FEAST, type Find, type Piece, type Play, type Where } from "../find.ts";

/** How high it is with its string, how far that hangs into the water, how fast the wind takes it, and how near one gets hold of it. */
const BALLOON = { high: 3.3, hangs: 0.75, drifts: 0.55, beside: [0.62, 0.62], stays: 50 } as const;
const RED: Dye = [255, 44, 62], DEEP: Dye = [214, 20, 52], STRING: Dye = [255, 250, 240], LIGHT = [1.0, 0.62, 0.55] as const, WARM = [0.30, 0.03, 0.03] as const;
/** The end of its string is at 0. It is 1 high, and most of that is string. */
function balloon(): Form {
  const form = new Form().string((t) => [0.035 * Math.sin(8 * t) * t * (1 - t) * 2.2, 0.56 * t, 0], 0.0095, { dye: STRING, milk: 1 }, 40);
  form.skin(34, 32, (u, a) => { const r = 0.215 * capped(u, 0.42, 0) * (1 - 0.80 * Math.max(0, (u - 0.42) / 0.58) ** 2.3); return [r * Math.cos(a), 1.0 - 0.425 * u, r * Math.sin(a)]; }, () => 0.17, (u) => ({ dye: u > 0.8 ? DEEP : RED, milk: 0.62 }));
  // Its knot, and where the light of the window lies on it.
  form.skin(8, 14, (u, a) => { const r = 0.018 + 0.026 * u; return [r * Math.cos(a), 0.580 - 0.030 * u, r * Math.sin(a)]; }, () => 0.02, () => ({ dye: DEEP, milk: 0.9 }));
  return form.skin(12, 12, (u, a) => { const k = Math.PI * (u - 0.5), r = 0.022 * Math.cos(k); return [-0.105 + 0.055 * (u - 0.5) + r * Math.cos(a), 0.875 + 0.10 * (u - 0.5) + 0.5 * r * Math.cos(a), 0.165 + 0.3 * r * Math.sin(a)]; }, () => 0.02, () => ({ dye: [255, 236, 232], milk: 1 }));
}
function begins({ truth, side }: Where): Play {
  let x = truth.view.x + side * (0.5 * truth.view.wide + 1.4), y = truth.tall - BALLOON.hangs, part = 0, clock = 0, tugs = 0, me = truth.you;
  return {
    get x() { return x; }, y: truth.tall + 1.4, get touch() { return [x, truth.tall - 0.35] as const; }, get part() { return part; }, get isGone() { return clock > BALLOON.stays; },
    step(dt, truth, _, does, since) {
      const { you, tall, view } = truth;
      me = you, clock += dt, tugs *= 1 - ease(dt, 0.35);
      if (since >= 0) {
        // You have its string and take it down with you, as far as it goes. Then it slips off and is away, up into the sky.
        const off = smooth(1.75, FEAST, since), toX = you.x + side * 0.85 * you.width, toY = you.y + 0.10 * you.width, k = ease(dt, 0.07 + 0.6 * off);
        x += (toX - x) * k * (1 - off), y += ((toY - y) * (1 - off) + 0) * k + 16 * off * dt;
        return;
      }
      x -= side * BALLOON.drifts * dt, y = tall - BALLOON.hangs + 0.10 * Math.sin(0.9 * clock);
      if (Math.abs(x - view.x) < 0.5 * view.wide + 1) you.y > tall - 6 && does.looks(tall + BALLOON.high - BALLOON.hangs + 0.25);
      if (you.y > tall && Math.abs(you.x - x) < BALLOON.beside[0] * you.width + BALLOON.beside[1] && you.y < y + BALLOON.high && !you.heldBy) part = 1, tugs = 1, x += 0;
    },
    pieces: (time, since): Piece[] => [{ kind: "red-balloon", x, y, width: BALLOON.high * (since < 0 ? 1 : (0.9 + 0.1 * Math.cos(9 * since)) * Math.min(1, 6 * (1 - since / FEAST))), pitch: 0.07 * Math.sin(0.8 * time) + (since < 0 ? -0.05 * side : 0.10 * Math.sin(4 * since)), isFirm: true, bend: 0.035, beat: 1.3 * time, heart: WARM, isBefore: since >= 0 && since < 1.75 && y < me.y }],
    shines: (time) => [{ x, y: y + 0.8 * BALLOON.high, size: 3, much: 0.22 + 0.06 * Math.sin(1.1 * time), light: LIGHT }],
  };
}
export const find: Find = {
  kinds: { "red-balloon": { make: balloon, tall: 1, shows: 0 } }, begins,
  sits: (time) => [{ kind: "red-balloon", x: 0, y: -0.52, width: 1.12, pitch: 0.06 * Math.sin(0.9 * time), isFirm: true, bend: 0.04, beat: 1.3 * time }],
};
