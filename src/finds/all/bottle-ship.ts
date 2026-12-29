import { clamp, ease, smooth } from "../../core.ts";
import { limb } from "../../looks/deep/limb.ts";
import { capped, Form, smooth as soft, through, type Dye, type Point } from "../../looks/form.ts";
import { quick } from "../../rules/numbers.ts";
import { FEAST, groundBeside, type Find, type Piece, type Play, type Where } from "../find.ts";

/** The bottle is so high as it lies there, and leans so far. A knock is a touch at least so fast, and between two of them you have to go off a little. */
const BOTTLE = { high: 1.55, leans: 0.13, knock: 1.5, apart: 0.35, knocks: 3 } as const;
const WIDE = through(0.46, 0.50, 0.50, 0.50, 0.50, 0.49, 0.40, 0.24, 0.17, 0.165, 0.165, 0.20), GLASS: Dye = [150, 236, 220], PAPER: Dye = [255, 250, 240], ROSE: Dye = [255, 104, 140], GLOW = [0.80, 1.0, 0.94] as const;
/** Along its middle, from its bottom at -1.45 to its mouth at 1.45. */
const flask = (): Form => new Form().skin(44, 34, (u, a) => { const r = WIDE(u) * soft(-0.02, 0.05, u); return [-1.45 + 2.9 * u, r * Math.cos(a), r * Math.sin(a)]; }, (u) => 0.10 * WIDE(u), () => ({ dye: GLASS, share: 0.05 }));
const cork = (): Form => limb(new Form(), (u) => [-0.16 + 0.32 * u, 0, 0], (u) => 0.155 * (1 + 0.12 * u) * capped(u, 0.06, 0.12), { rows: 10, round: 16, paint: () => ({ dye: [214, 150, 88], milk: 0.9, sugar: 0.15 }) });
/** A ship folded out of rice paper, as children fold it: a hull that runs out into two points, and a peak between them with a rose stripe. */
function ship(): Form {
  const form = new Form(), top = (x: number): number => 0.02 + 0.30 * Math.abs(x) ** 1.5, low = -0.42;
  const peak = (u: number, a: number): Point => { const v = 1 - u, w = 0.52 * u; return [w * Math.cos(a), low + 0.12 + 0.98 * v, 0.10 * u * Math.sin(a)]; };
  form.skin(20, 24, peak, () => 0.06, (_, a) => ({ dye: PAPER, milk: 0.95, sugar: 0.1 * Math.max(0, Math.cos(a)) }));
  // Its hull: a trapezoid with a sharp fold along its rim.
  form.skin(44, 28, (u, a) => {
    const k = 1 - 2 * u, x = 1.0 * k, c = Math.cos(a), high = top(k), foot = low, reach = c > 0 ? 1 : 0.56 + 0.44 * (1 + c), y = 0.5 * (high + foot) + 0.5 * (high - foot) * Math.sign(c) * Math.abs(c) ** 0.6;
    return [x * reach, y, 0.24 * Math.sqrt(Math.max(0, 1 - k * k)) * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7 + 0.001 * Math.sin(a)];
  }, () => 0.08, (_, a) => { const c = Math.cos(a); return { dye: c > 0.55 && c < 0.94 ? ROSE : PAPER, milk: 0.95 }; });
  // A pennant at its top.
  return form.petal([0, 0.66, 0], { way: Math.PI - 0.12, long: 0.40, spread: 0.45, foot: 0.05, wave: 0.05, rays: 2, paint: { dye: ROSE }, rows: 12, steps: 8 });
}
function begins(where: Where): Play {
  const { x, y: ground } = groundBeside(where, 2.4), side = -where.side, H = BOTTLE.high, y = ground + 0.30 * H, lean = side * BOTTLE.leans, cos = Math.cos(lean), sin = Math.sin(lean);
  let knocks = 0, part = 0, last = -9, clock = 0, rock = 0, rocks = 0, isTouched = false, corkX = 0, corkY = 0, corkVX = 0, corkVY = 0, corkTurn = 0, sailX = 0, sailY = 0, sailRoll = side;
  /** A place beside its middle, along it and across. */
  const at = (along: number, across = 0): readonly [number, number] => [x + H * (along * side * cos - across * sin), y + H * (along * side * sin + across * cos)];
  return {
    x, y, get part() { return part; },
    step(dt, truth, _, does, since) {
      const { you } = truth;
      clock += dt, rocks += (-190 * rock - 9 * rocks) * dt, rock += rocks * dt;
      if (since >= 0) {
        // The cork is off, and the ship sails out of the neck and once around you.
        corkVY += (1.2 - corkVY) * ease(dt, 0.5), corkVX *= 1 - ease(dt, 0.6), corkX += corkVX * dt, corkY += corkVY * dt, corkTurn += 7 * Math.max(0, 1 - since / 2) * dt;
        const t = since / FEAST, out = smooth(0, 0.30, t), [neckX, neckY] = at(-0.35 + 2.4 * out), a = (side > 0 ? 0.2 : Math.PI - 0.2) + side * 5.6 * Math.max(0, t - 0.22), r = 1.25 * you.width + 0.7, k = smooth(0.20, 0.42, t);
        const toX = neckX + (you.x + r * Math.cos(a) - neckX) * k, toY = neckY + (you.y + 0.55 * r * Math.sin(a) + 3 * Math.max(0, t - 0.8) - neckY) * k, vx = toX - sailX;
        return void (sailX = toX, sailY = toY, Math.abs(vx) > 0.2 * dt && (sailRoll = Math.sign(vx)));
      }
      [sailX, sailY] = at(-0.35), [corkX, corkY] = at(1.44);
      // You against its glass: a rod with a round skin.
      const dx = you.x - x, dy = you.y - y, along = clamp(side * dx * cos + side * dy * sin, -1.05 * H, 1.35 * H), offX = dx - side * along * cos, offY = dy - side * along * sin, off = Math.hypot(offX, offY) || 1e-6, thick = (along > 0.75 * H ? 0.2 : 0.48) * H, deep = 0.40 * you.width + thick - off;
      if (deep < -0.12) isTouched = false;
      if (deep <= 0 || you.heldBy) return;
      const nx = offX / off, ny = offY / off, hits = -(you.vx * nx + you.vy * ny), own = quick(you.width);
      // It gives way softly and never holds you.
      does.push(nx * (Math.max(0, hits) * 1.35 + 9 * deep * dt * own), ny * (Math.max(0, hits) * 1.35 + 9 * deep * dt * own));
      if (hits < BOTTLE.knock * own || isTouched || clock - last < BOTTLE.apart) return;
      isTouched = true, last = clock, knocks++, part = knocks / BOTTLE.knocks, rocks += (side * along > 0 ? -1 : 1) * (1.6 + 0.5 * knocks), does.calm(3);
      if (part >= 1) corkVX = side * 5 * cos, corkVY = 7;
    },
    pieces(time, since) {
      const pitch = lean + rock, size = since < 0 ? 0.52 * H : H * (0.52 + 0.30 * smooth(0.1, 0.7, since)) * Math.min(1, 5 * (1 - since / FEAST)), sways = 0.10 * Math.sin(2.4 * time) + 2 * rock, all: Piece[] = [], put = Math.max(0, knocks - (since < 0 ? 0 : 3));
      const sail: Piece = { kind: "paper-ship", x: sailX, y: sailY, width: size, pitch: (since < 0.6 ? lean : 0) + sways, roll: sailRoll, isFirm: true, isBefore: since > 0.8 && sailY < where.truth.you.y };
      all.push({ kind: "bottle-of-ship", x, y, width: H, pitch, roll: side, isFirm: true, dye: GLOW });
      // After the glass, or that would hide it: a jelly shows the sea behind it and nobody else.
      if (since < 0.5) all.push(sail);
      // With each knock the cork comes out a little.
      const [cx, cy] = since < 0 ? at(1.40 + 0.07 * put) : [corkX, corkY];
      if (since < 2) all.push({ kind: "bottle-cork", x: cx, y: cy, width: H * Math.min(1, 2 * (2 - since)), pitch: pitch + corkTurn, roll: side, isFirm: true });
      if (since >= 0.5) all.push(sail);
      return all;
    },
    shines: (time, since) => { const [gx, gy] = at(-0.35); return [{ x: since < 0 ? gx : sailX, y: since < 0 ? gy : sailY, size: 3.4, much: 0.32 + 0.14 * Math.sin(2.1 * time) + 0.12 * knocks, light: GLOW }]; },
  };
}
const kind = (make: () => Form, tall = 1) => ({ make, tall, shows: 0 });
export const find: Find = {
  kinds: { "bottle-of-ship": kind(flask), "bottle-cork": kind(cork), "paper-ship": kind(ship, 1.2) }, begins,
  sits(time) { const pitch = 0.05 * Math.sin(1.1 * time); return [{ kind: "bottle-of-ship", x: 0, y: -0.10, width: 0.50, pitch, isFirm: true, dye: GLOW }, { kind: "paper-ship", x: -0.18, y: -0.08 + 0.012 * Math.sin(2.2 * time), width: 0.31, pitch: 0.10 * Math.sin(2.2 * time), isFirm: true }, { kind: "bottle-cork", x: 0.705 * Math.cos(pitch), y: -0.10 + 0.705 * Math.sin(pitch), width: 0.50, pitch, isFirm: true }]; },
};
