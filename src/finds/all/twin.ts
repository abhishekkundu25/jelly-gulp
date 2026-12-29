import { clamp, ease, smooth, wrap } from "../../core.ts";
import { formOf, made, making } from "../../looks/forms.ts";
import { FEAST, isSeen, type Find, type Piece, type Play, type Where } from "../find.ts";

/** So far beside you the mirror stands as it comes, in units, so far off you may be to swim with it, and all of a round has to be swum before it has half forgotten the beginning. */
const TWIN = { beside: 5.2, near: 15, forgets: 8, slow: 1.2, turns: 2 * Math.PI, lost: 30, stays: 28 } as const;
const ROSE = [1.0, 0.56, 0.70] as const, HEART = [0.42, 0.55, 1.25] as const, LIGHT = [1.0, 0.62, 0.76] as const;
/** Just what you are in the second level, but rosy, with a blue heart. */
const rosy = () => { const look = { ...formOf(1), fins: [255, 150, 182] as const, rims: [255, 214, 226] as const }, one = { look, there: 1, grown: 0.8 }; return [[one], one] as const; };

function begins({ truth, side }: Where): Play {
  /** Where the mirror stands: what you do to the right of it is done to the left. It never comes nearer than your two noses. */
  let mirror = truth.view.x + side * (0.5 * TWIN.beside + 0.12 * truth.view.wide), x = 2 * mirror - truth.you.x, y = truth.you.y, was = NaN, turned = 0, part = 0, isGone = false, me = truth.you, roll = -me.roll, pitch = 0, beat = 0, there = 0, bend = 0, stays = 0;
  return {
    get x() { return x; }, get y() { return y; }, /** It is never nearer than its mirror allows. */
    get touch() { return Math.abs(x - me.x) < 3.4 * me.width ? [me.x, me.y] as const : null; }, get part() { return part; }, get isGone() { return isGone; },
    step(dt, truth, _, does, since) {
      const { you } = truth, goes = Math.hypot(you.vx, you.vy);
      me = you, beat += dt * (2.4 + (3 * you.speed) / you.width), there = Math.min(1, there + dt / 0.8);
      if (since >= 0) {
        // Nose to nose, once around each other, and then it goes on its own way.
        const t = since / FEAST, a = (x > you.x ? 0 : Math.PI) , r = 1.75 * you.width, off = smooth(0.70, 1, t), toX = you.x + r * Math.cos(a) * (1 + 5 * off), toY = you.y + r * (0.25 * Math.sin(5 * since) + 3.5 * off), k = ease(dt, 0.18), wasX = x;
        x += (toX - x) * k, y += (toY - y) * k, pitch += ((off > 0 ? 0.7 : 0.10 * Math.sin(5 * since)) - pitch) * k, bend = 0;
        return void (roll += ((off > 0 ? Math.sign(x - wasX) || 1 : x > you.x ? -1 : 1) - roll) * ease(dt, 0.10));
      }
      // When you get too near to the mirror it steps aside: nobody swims through a twin.
      const gap = mirror - you.x, least = 1.45 * you.width, s = Math.sign(gap) || side;
      if (Math.abs(gap) < least) mirror += (you.x + s * least - mirror) * ease(dt, 0.08);
      x = 2 * mirror - you.x, y = you.y, roll = -you.roll, pitch = you.pitch, bend = you.bend;
      const way = Math.atan2(you.vy, you.vx), isWith = Math.abs(x - you.x) < TWIN.near && isSeen(truth, x, y, 1) && !you.heldBy;
      // How far round you have swum with it, the same way round. Slowly it forgets.
      if (isWith && goes > TWIN.slow * you.width ** 0.2 && !Number.isNaN(was)) turned += clamp(wrap(way - was), -0.3, 0.3);
      turned *= 1 - ease(dt, isWith ? TWIN.forgets : TWIN.forgets * 0.2), was = goes > 0.6 ? way : NaN, part = clamp(Math.abs(turned) / (0.90 * TWIN.turns));
      if (part > 0.35) does.calm(1.5);
      // After a while it has seen enough, and goes home behind its mirror.
      if ((stays += dt) > TWIN.stays && part < 0.35) mirror += Math.sign(x - you.x) * (stays - TWIN.stays) * 6 * dt;
      isGone = Math.abs(x - you.x) > TWIN.lost;
    },
    pieces: (_, since): Piece[] => [{ kind: "twin", x, y, width: me.width * (0.4 + 0.6 * there) * (since < 0 ? 1 : Math.min(1, 6 * (1 - since / FEAST))), pitch, roll, bend, beat, dye: ROSE, heart: HEART }],
    shines: (time) => [{ x, y, size: 3 * me.width, much: 0.30 + 0.45 * part + 0.08 * Math.sin(2 * time), light: LIGHT }],
  };
}
export const find: Find = {
  kinds: { twin: { make: () => made(...rosy()), pieces: () => making(...rosy()), tall: 1.08 * formOf(1).high, shows: 0.46, heart: [0.26, -0.06, 0.21] } }, begins,
  sits: (time) => [{ kind: "twin", x: 0.12, y: 0.03 * Math.sin(1.5 * time), width: 0.66, beat: 4 * time, pitch: 0.06 * Math.sin(0.9 * time), dye: ROSE, heart: HEART }],
};
