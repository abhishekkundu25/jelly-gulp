import { clamp, ease } from "../../core.ts";
import { capped, Form, through, type Dye, type Surface } from "../../looks/form.ts";
import { quick } from "../../rules/numbers.ts";
import { dances, far, glad, groundBeside, type Find, type Piece, type Play, type Where } from "../find.ts";

/** Half as wide as the bubble is, how fast it rises, and how near you stay to it. */
const BUBBLE = { half: 1.25, rises: 2.3, near: 2.9, stays: 40 } as const;
const LILAC: Dye = [206, 176, 255], ROSE: Dye = [255, 196, 216], NIGHT: Dye = [96, 104, 226], CREAM: Dye = [255, 248, 236], LIGHT = [0.86, 0.80, 1.0] as const, DYE = [0.80, 0.70, 1.0] as const;
const HIGH = through(0.30, 0.44, 0.50, 0.48, 0.40, 0.27, 0.14, 0.07), skin: Surface = (u, a) => { const f = capped(u, 0.22, 0.05); return [0.72 - 1.30 * u, HIGH(u) * f * Math.cos(a) * (Math.cos(a) < 0 ? 1.06 : 1), 0.92 * HIGH(u) * f * Math.sin(a)]; };
/** A round little fish in a nightcap with a pompom. */
function sleeper(): Form {
  const form = new Form().petal([-0.50, 0, 0], { way: Math.PI, long: 0.44, spread: 1.7, foot: 0.05, notch: 0.12, rays: 6, hangs: 0, paint: { dye: LILAC }, rim: ROSE, rows: 26, steps: 8 });
  form.skin(40, 34, skin, HIGH, (_, a) => ({ dye: ROSE, share: 0.55 + 0.4 * Math.cos(a), milk: 0.22 })).petal([0.12, -0.10, 0.38], { way: -2.6, long: 0.34, spread: 1.3, foot: 0.02, out: 0.08, hangs: 2, rays: 4, paint: { dye: ROSE }, rows: 18, steps: 6 });
  // The cap: it bends over to the back, and its brim is of cream.
  form.skin(26, 22, (u, a) => { const r = 0.245 * (1 - u) ** 0.8 + 0.012, x = 0.26 - 0.62 * u ** 1.5, y = 0.36 + 0.42 * Math.sin(1.9 * u) - 0.10 * u; return [x + r * Math.cos(a) * 0.92, y + 0.30 * r * Math.cos(a), r * Math.sin(a)]; }, () => 0.12, (u) => ({ dye: Math.sin(24 * u) > 0.1 ? NIGHT : [150, 158, 255], milk: 0.75 }));
  return form.string((t) => { const a = 2 * Math.PI * t; return [0.26 + 0.245 * Math.cos(a), 0.365 + 0.075 * Math.cos(a), 0.25 * Math.sin(a)]; }, 0.052, { dye: CREAM, milk: 0.95, sugar: 0.5 }, 30).ball([-0.40, 0.62, 0.02], [0.088, 0.088, 0.088], { dye: CREAM, milk: 0.95, sugar: 0.6 }, 10, 14);
}
const LID: Dye = [88, 58, 120];
const shut = (): Form => { const form = new Form(); for (const [x, z] of [[0.33, 0.36], [0.60, 0.20]] as const) form.string((t) => { const k = 2 * t - 1; return [x + 0.085 * k, 0.06 + 0.055 * k * k - 0.03, z + 0.06]; }, 0.018, { dye: LID, milk: 0.9 }, 10); return form.string((t) => { const k = 2 * t - 1; return [0.52 + 0.045 * k, -0.12 + 0.02 * k * k, 0.36]; }, 0.013, { dye: LID, milk: 0.9 }, 6); };
const awake = (): Form => new Form().string((t) => { const k = 2 * t - 1; return [0.50 + 0.075 * k, -0.12 + 0.035 * k * k, 0.38]; }, 0.014, { dye: LID, milk: 0.9 }, 8).eye([0.33, 0.06, 0.34], 0.105).eye([0.60, 0.07, 0.18], 0.092);
const fishAt = (x: number, y: number, size: number, pitch: number, roll: number, isAwake: boolean, isBefore = false): Piece[] => { const more = { x, y, width: size, pitch, roll, isFirm: true, isBefore }; return [{ ...more, kind: "sleeper", dye: DYE }, { ...more, kind: isAwake ? "sleeper-awake" : "sleeper-shut" }]; };
function begins(where: Where): Play {
  const { x: home, y: ground } = groundBeside(where, 1.4), from = ground + 1.7;
  let x = home, y = from, part = 0, clock = 0, up = 0, pops = 0, roll = -where.side, isWith = 0;
  return {
    get x() { return x; }, get y() { return y; }, get part() { return part; }, get isGone() { return clock > BUBBLE.stays; },
    step(dt, truth, _, does, since) {
      const { you, tall } = truth;
      clock += dt;
      if (since >= 0) { pops += dt; const [toX, toY] = dances(you, since, home > you.x ? 0.3 : 2.8, 1.2), k = ease(dt, 0.18), was = x; x += (toX - x) * k, y += (toY - y) * k; return void (Math.abs(x - was) > 0.01 && (roll = Math.sign(x - was))); }
      const near = far(truth, x, y) < BUBBLE.near + 0.5 * you.width && !you.heldBy;
      // Alone it only hangs there and breathes. With you beside it, it rises.
      isWith += (Number(near) - isWith) * ease(dt, 0.35), up += (isWith * BUBBLE.rises * quick(you.width) - up) * ease(dt, 0.3);
      if (near) does.calm(1.5), clock -= 0.7 * dt;
      y = Math.min(tall - 0.7, y + up * dt), x = home + 0.35 * Math.sin(0.9 * (y - from)), part = clamp((y - from) / (tall - 1.0 - from));
    },
    pieces(time, since) {
      const breathes = 1 + 0.025 * Math.sin(1.6 * time), all: Piece[] = [], isOpen = since >= 0;
      // It pops softly: for a moment it is larger and thinner.
      if (!isOpen || pops < 0.14) all.push({ kind: "bubble", x, y, width: 2 * BUBBLE.half * breathes * (1 + 2.4 * pops), isFirm: true });
      return [...all, ...fishAt(x, y - 0.12 + 0.05 * Math.sin(1.6 * time), 1.02 * glad(since), isOpen ? 0.12 * Math.sin(6 * since) : -0.12 + 0.05 * Math.sin(0.8 * time), roll, since > 0.25, isOpen && y < where.truth.you.y)];
    },
    shines: (time) => [{ x, y, size: 3.6, much: 0.26 + 0.08 * Math.sin(1.6 * time) + 0.25 * part, light: LIGHT }],
  };
}
const kind = (make: () => Form) => ({ make, tall: 1, shows: 0 });
export const find: Find = {
  kinds: { sleeper: kind(sleeper), "sleeper-shut": kind(shut), "sleeper-awake": kind(awake) }, begins,
  sits: (time) => fishAt(0.02, -0.10 + 0.03 * Math.sin(1.4 * time), 0.74, 0.05 * Math.sin(0.9 * time), 1, Math.sin(0.5 * time) > -0.4),
};
