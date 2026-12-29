import { clamp, ease, smooth } from "../../core.ts";
import { Form, smooth as soft, type Dye } from "../../looks/form.ts";
import { quick } from "../../rules/numbers.ts";
import { FEAST, far, groundBeside, type Find, type Piece, type Play, type Where } from "../find.ts";

/** Its shell is so high, and you wait so near to it, so slowly, for so many seconds until it dares. */
const CLAM = { high: 2.1, near: 3.6, still: 0.85, dares: 0.7, opens: 2.6, shuts: 0.30 } as const;
const MILK: Dye = [255, 246, 240], ROSE: Dye = [255, 170, 196], PLUM: Dye = [226, 74, 160], GLOW = [1.0, 0.86, 0.92] as const;
const between = (a: Dye, b: Dye, t: number): Dye => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** One half of the shell from the front: from its hinge in the middle the flutes run out to a rim in soft scallops. */
function half(form: Form, y: number, z: number, [wide, high, deep]: readonly [number, number, number], below: number, dark: Dye): Form {
  const FLUTES = 11, WAY = 0.92;
  return form.skin(26, 66, (u, a) => {
    const r = Math.sin(Math.PI * u), way = a - Math.PI, turn = Math.cos(FLUTES * way), far = r * (1 + 0.055 * turn * r);
    return [wide * far * Math.sin(way), y + high * (far * Math.cos(way) * (Math.cos(way) < 0 ? below : 1)), z + deep * Math.cos(Math.PI * u) + 0.035 * turn * r];
  }, () => 0.07, (u, a) => { const r = Math.sin(Math.PI * u), lit = soft(-0.35, 0.75, Math.cos(FLUTES * (a - Math.PI))); return { dye: between(between(dark, ROSE, soft(0.35, WAY, r)), MILK, 0.62 * lit), milk: 0.80, sugar: 0.25 * soft(0.8, 1, r) }; });
}
/** Its upper half stands up behind, foot at 0, and lies as flat as a lid when it is shut. The lower one is a bowl in the sand, with a frill of cream along its rim. */
const lid = (): Form => half(new Form(), 0.30, 0, [0.66, 0.70, 0.12], 0.36, PLUM);
const bowl = (): Form => half(new Form(), 0.17, 0.1, [0.72, 0.21, 0.26], 1, PLUM).string((t) => { const k = 2 * t - 1; return [0.60 * k, 0.265 - 0.05 * k * k + 0.014 * Math.sin(26 * t), 0.34]; }, 0.040, { dye: [255, 238, 226], milk: 0.75 }, 60);
/** Who lives there: two eyes in a cushion of cream, which one sees only when it dares to look. */
const eyes = (): Form => new Form().ball([0, 0, 0], [0.24, 0.15, 0.16], { dye: [255, 190, 204], milk: 0.55 }, 14, 20).eye([-0.10, 0.075, 0.15], 0.088).eye([0.115, 0.075, 0.15], 0.088);
const pearl = (): Form => new Form().ball([0, 0, 0], [1, 1, 1], { dye: [244, 232, 255], milk: 0.70 }, 22, 28);
/** All of it with its foot at a place, `open` 0 to 1: what is in it comes up from behind the rim. */
function clamAt(x: number, y: number, high: number, side: number, open: number, time: number, hasPearl = true): Piece[] {
  const up = smooth(0, 0.8, open), looks = clamp(open * 3), breathes = 0.015 * Math.sin(1.7 * time);
  return [
    { kind: "clam-lid", x, y, width: high, tall: -0.52 * (1 - up) + breathes, beat: 0 },
    ...(hasPearl ? [{ kind: "pearl-of-clam", x: x - side * 0.17 * high, y: y + (0.16 + 0.24 * up) * high, width: 0.36 * high, isFirm: true, dye: GLOW }] : []),
    { kind: "clam-eyes", x: x + side * 0.20 * high, y: y + (0.12 + 0.22 * looks) * high, width: high, isFirm: true },
    { kind: "clam-bowl", x, y, width: high, isFirm: true },
  ];
}
function begins(where: Where): Play {
  const { x, y } = groundBeside(where, 1.5), side = -where.side;
  let open = 0, waits = 0, startled = 0, pearlX = x, pearlY = y;
  return {
    x, y: y + 0.6, get part() { return open; },
    step(dt, truth, _, does, since) {
      const { you } = truth, own = quick(you.width);
      if (since >= 0) {
        // The pearl comes out to you and rolls once around you.
        const t = since / FEAST, a = 2.2 - 7.4 * t, r = 0.95 * you.width + 0.35, k = ease(dt, 0.16);
        pearlX += (you.x + r * Math.cos(a) - pearlX) * k, pearlY += (you.y + 0.7 * r * Math.sin(a) + 3.5 * Math.max(0, t - 0.8) * you.width - pearlY) * k;
        return;
      }
      pearlX = x - side * 0.17 * CLAM.high, pearlY = y - 0.12 + 0.40 * CLAM.high;
      const near = far(truth, x, y + 0.5) < CLAM.near + 0.6 * you.width, isStill = Math.hypot(you.vx, you.vy) < CLAM.still * own;
      waits = near && isStill && !you.heldBy ? waits + dt : 0;
      // Whoever comes near in a hurry startles it.
      startled = near && Math.hypot(you.vx, you.vy) > 3 * own ? 0.5 : startled - dt;
      if (waits > CLAM.dares) open = Math.min(1, open + dt / CLAM.opens), does.calm(1.5);
      else if (waits > 0 && startled < 0) open = Math.max(open, Math.min(0.10, open + 0.2 * dt)), does.calm(0.8);
      else open = Math.max(near || startled > 0 ? 0 : 0.09 * (0.5 + 0.5 * Math.sin(1.3 * truth.time)), open - dt / CLAM.shuts);
    },
    pieces(time, since) {
      const all = clamAt(x, y - 0.12, CLAM.high, side, since < 0 ? smooth(0, 1, open) : 1, time, since < 0);
      return since < 0 ? all : [...all, { kind: "pearl-of-clam", x: pearlX, y: pearlY, width: CLAM.high * (0.36 + 0.12 * Math.sin(Math.min(1, since) * Math.PI)) * Math.min(1, 5 * (1 - since / FEAST)), isFirm: true, dye: GLOW, isBefore: pearlY < where.truth.you.y }];
    },
    shines: (time, since) => [{ x: since < 0 ? x : pearlX, y: since < 0 ? y + 0.5 : pearlY, size: since < 0 ? 3 + open : 2, much: since < 0 ? 0.16 + 0.10 * Math.sin(1.3 * time) + 0.22 * open : 0.30, light: GLOW }],
  };
}
const kind = (make: () => Form, tall: number) => ({ make, tall, shows: 0 });
export const find: Find = {
  kinds: { "clam-lid": kind(lid, 1), "clam-bowl": kind(bowl, 1), "clam-eyes": kind(eyes, 1), "pearl-of-clam": kind(pearl, 2) }, begins,
  sits: (time) => clamAt(0, -0.48, 0.98, 1, 0.70 + 0.30 * Math.sin(0.7 * time), time),
};
