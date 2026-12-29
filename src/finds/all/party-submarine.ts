import { clamp, ease, smooth } from "../../core.ts";
import { Form, type Dye, type Point } from "../../looks/form.ts";
import { kind as submarine } from "../../looks/deep/submarine.ts";
import { glows } from "../../looks/lands/lathe.ts";
import { quick } from "../../rules/numbers.ts";
import { FEAST, type Find, type Piece, type Play, type Where } from "../find.ts";

/** How high it is, how fast it goes about, how one knocks at a window, and how often. */
const PARTY = { high: 1.55, goes: 1.5, knock: 2.2, apart: 0.4, knocks: 3, stays: 60 } as const;
const COLOURS: readonly Dye[] = [[255, 70, 120], [255, 170, 40], [120, 240, 110], [70, 180, 255], [190, 100, 255]], BEAMS = [[1, 0.36, 0.56], [1, 0.76, 0.30], [0.50, 0.95, 0.50], [0.40, 0.74, 1], [0.78, 0.48, 1]] as const;
/** Lights in all colours along a string from its nose over its tower to its tail. */
function lights(): Form {
  const form = new Form(), at = (t: number): Point => { const x = 0.66 - 1.32 * t; return [x, 0.18 + 0.30 * Math.exp(-(((x - 0.10) / 0.22) ** 2)) - 0.045 * Math.abs(Math.sin(4 * Math.PI * t)) - 0.05 * Math.abs(x) ** 2, 0.17]; };
  form.string(at, 0.008, { dye: [255, 255, 255], milk: 1 }, 60);
  for (let i = 0; i < 13; i++) { const [x, y, z] = at((i + 0.5) / 13); glows(form, [x, y - 0.035, z + 0.01], [0.036, 0.042, 0.02], COLOURS[i % 5]!); }
  return form;
}
/** The ball of mirrors that hangs from the end of its cane. */
const ball = (): Form => { const form = new Form().ball([0, 0, 0], [0.5, 0.5, 0.5], { dye: [236, 240, 255], milk: 0.75 }, 14, 20); for (let r = 0; r < 5; r++) for (let i = 0; i < 5; i++) { const b = 0.52 * (r - 2), a = 0.55 * (i - 2) + 0.2 * (r % 2), c = Math.cos(b); if (Math.abs(a) < 1.25) glows(form, [0.5 * c * Math.sin(a), 0.5 * Math.sin(b), 0.45 * c * Math.cos(a) + 0.05], [0.050, 0.050, 0.02], COLOURS[(2 * r + i) % 5]!); } return form; };
/** Who dances in there: a hat, two eyes and a mouth, at a window. */
const guest = (): Form => new Form().ball([0, 0, 0], [0.42, 0.40, 0.16], { milk: 0.8 }, 12, 18).skin(12, 16, (u, a): Point => { const r = 0.24 * u; return [r * Math.cos(a), 0.86 - 0.52 * u, r * Math.sin(a)]; }, () => 0.1, (u) => ({ dye: Math.sin(20 * u) > 0 ? [255, 255, 255] : COLOURS[0]!, milk: 0.95 })).eye([-0.14, 0.05, 0.15], 0.085).eye([0.16, 0.05, 0.15], 0.085);
function begins({ truth, random, side }: Where): Play {
  const { view, tall } = truth;
  let x = view.x + side * (0.5 * view.wide + 2), y = clamp(truth.you.y + 3 * random() - 1, 4, tall - 4), goes = -side, roll: number = goes, knocks = 0, last = -9, clock = 0, isTouched = false, bumps = 0, sway = 0, aside = 0;
  return {
    get x() { return x; }, get y() { return y; }, get part() { return knocks / PARTY.knocks; }, get isGone() { return clock > PARTY.stays; },
    step(dt, truth, _, does, since) {
      const { you, tall } = truth, own = quick(you.width), H = PARTY.high;
      clock += dt, bumps += (-120 * sway - 7 * bumps) * dt, sway += bumps * dt;
      // It comes round before you, so that one sees who is in there.
      if (since >= 0) { aside ||= Math.sign(x - you.x) || 1; const k = ease(dt, 0.3); return void (x += (you.x + aside * (1.0 * you.width + 1.6) - x) * k, y += (clamp(you.y - 0.5 * you.width, 2.4, tall - 3.4) - y) * k); }
      if ((x - truth.view.x) * goes > 0.30 * truth.view.wide) goes = -goes;
      roll += (goes - roll) * ease(dt, 0.35), x += goes * PARTY.goes * own * dt * (knocks ? 0.4 : 1), y += 0.35 * Math.sin(0.7 * clock) * dt;
      // Its hull: a rod with a round skin.
      const dx = you.x - x, dy = you.y - y, along = clamp(dx, -1.0 * H, 1.0 * H), offX = dx - along, off = Math.hypot(offX, dy) || 1e-6, deep = 0.40 * you.width + 0.36 * H - off;
      if (deep < -0.15) isTouched = false;
      if (deep <= 0 || you.heldBy) return;
      const nx = offX / off, ny = dy / off, hits = -(you.vx * nx + you.vy * ny);
      does.push(nx * (Math.max(0, hits) * 1.3 + 9 * deep * dt * own), ny * (Math.max(0, hits) * 1.3 + 9 * deep * dt * own));
      if (hits > PARTY.knock * own && !isTouched && clock - last > PARTY.apart) isTouched = true, last = clock, knocks++, bumps += dy > 0 ? 1.8 : -1.8, does.calm(3);
    },
    pieces(time, since): Piece[] {
      const H = PARTY.high * (since < 0 ? 1 : Math.min(1, 6 * (1 - since / FEAST))), jumps = (since < 0 ? 0.03 : 0.12) * Math.abs(Math.sin(6 * time)), pitch = sway * 0.35 + 0.06 * Math.sin(3 * time), side = roll >= 0 ? 1 : -1, at = { y: y + jumps, width: H, pitch, isFirm: true, roll: side, x };
      const all: Piece[] = [{ ...at, kind: "party-hull" }, { ...at, kind: "party-lights" }, { x: x + side * 0.29 * H, y: y + jumps + 0.80 * H + 0.03 * Math.sin(3 * time), width: 0.34 * H, isFirm: true, kind: "party-ball", pitch: 0.4 * Math.sin(1.7 * time) }];
      // Found, they all come out and dance on the deck.
      if (since >= 0) for (let i = 0; i < 4; i++) all.push({ kind: "party-guest", x: x + (i - 1.5) * 0.52 * H, y: y + jumps + H * (0.62 + 0.24 * Math.abs(Math.sin(5.5 * since + i))) * smooth(0, 0.4, since), width: 0.50 * H * smooth(0, 0.35, since), pitch: 0.25 * Math.sin(7 * since + 2 * i), isFirm: true, dye: BEAMS[(i + 1) % 5]!, isBefore: true });
      return since < 0 ? all : all.map((one) => ({ ...one, isBefore: true }));
    },
    // Its light goes round in all colours.
    shines: (time, since) => [0, 1, 2].map((i) => { const n = Math.floor(1.6 * time + i) % 5, a = 1.6 * time + 2.1 * i; return { x: x + 1.5 * Math.cos(a), y: y + 0.4 + 0.9 * Math.sin(a), size: since < 0 ? 2.4 : 3.2, much: 0.30, light: BEAMS[n]! }; }),
  };
}
const kind = (make: () => Form) => ({ make, tall: 1, shows: 0 });
export const find: Find = {
  kinds: { "party-hull": kind(submarine.make), "party-lights": kind(lights), "party-ball": kind(ball), "party-guest": kind(guest) }, begins,
  sits: (time) => { const jumps = 0.04 * Math.abs(Math.sin(4 * time)), at = { x: 0, y: -0.12 + jumps, width: 0.80, isFirm: true, pitch: 0.04 * Math.sin(3 * time) }; return [{ ...at, kind: "party-hull" }, { ...at, kind: "party-lights" }, { x: 0.23, y: 0.48 + jumps, width: 0.24, isFirm: true, kind: "party-ball", pitch: 0.4 * Math.sin(1.7 * time) }]; },
};
