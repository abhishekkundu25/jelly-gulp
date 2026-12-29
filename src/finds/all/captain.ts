import { clamp, ease, smooth } from "../../core.ts";
import { capped, Form, through, type Dye, type Point, type Surface } from "../../looks/form.ts";
import { WHITE } from "../../looks/lands/lathe.ts";
import { groundAt } from "../../seas/ground.ts";
import { solidsIn } from "../../seas/stands.ts";
import { dances, far, FEAST, glad, type Find, type Piece, type Play, type Where } from "../find.ts";

/** How large he is, how high over his deck he swims, and how near you come to him, on his own deck, for so many seconds. */
const CAPTAIN = { wide: 1.05, over: 1.35, near: 2.4, greets: 1.7 } as const;
const COCOA: Dye = [120, 66, 40], MILK: Dye = [176, 104, 66], CORAL: Dye = [255, 150, 122], CREAM: Dye = [255, 246, 230], MINT: Dye = [130, 224, 200], LIGHT = [1.0, 0.82, 0.58] as const, DYE = [1.0, 0.56, 0.44] as const;
const HIGH = through(0.33, 0.43, 0.46, 0.42, 0.33, 0.21, 0.11, 0.06), skin: Surface = (u, a) => { const f = capped(u, 0.20, 0.05); return [0.70 - 1.30 * u, HIGH(u) * f * Math.cos(a), 0.90 * HIGH(u) * f * Math.sin(a)]; };
/** A stout little fish with a beard of cream and a hat of chocolate. */
function captain(): Form {
  const form = new Form().petal([-0.52, 0, 0], { way: Math.PI, long: 0.42, spread: 1.6, foot: 0.05, notch: 0.2, rays: 6, hangs: 0, paint: { dye: CORAL }, rim: CREAM, rows: 24, steps: 8 });
  form.petal([-0.12, 0.34, 0], { way: 2.2, long: 0.26, spread: 0.8, foot: 0.10, rays: 4, paint: { dye: CORAL }, rim: CREAM, rows: 16, steps: 6 });
  form.skin(40, 34, skin, HIGH, (u, a) => ({ dye: CREAM, share: 0.9 - 0.45 * Math.max(0, -Math.cos(a)), milk: 0.18 + 0.2 * Math.max(0, -Math.cos(a)), sugar: 0.1 * u }));
  // His beard, in round curls of cream along his chin.
  for (let i = 0; i < 8; i++) { const t = i / 7, a = -0.55 - 1.75 * t, r = 0.10 + 0.022 * Math.sin(5 * i); form.ball([0.34 + 0.30 * Math.cos(a), -0.08 + 0.32 * Math.sin(a), 0.28 - 0.05 * Math.abs(2 * t - 1)], [r, r, 0.09], { dye: CREAM, milk: 0.95, sugar: 0.4 }, 9, 13); }
  // The hat of a captain: broad, with a corner before and one behind, a rim of cream, and a mint sweet for a badge.
  const base = (k: number): readonly [x: number, y: number] => [0.20 + 0.60 * k, 0.43 - 0.15 * Math.abs(k) ** 1.8], crown = (k: number): number => 0.52 * (1 - Math.abs(k) ** 1.5) ** 0.75;
  form.skin(44, 24, (u, a): Point => { const k = Math.cos(Math.PI * u), [x, y] = base(k), c = Math.cos(a); return [x, y + (c > 0 ? crown(k) * c : 0.045 * c), 0.30 * Math.sin(Math.PI * u) ** 0.7 * Math.sin(a)]; }, () => 0.12, () => ({ dye: COCOA, milk: 0.92 }));
  // Its rim of cream runs up from one corner over the top to the other.
  form.string((t): Point => { const k = 0.985 * (2 * t - 1), [x, y] = base(k); return [x, y + 0.98 * crown(k), 0.07]; }, 0.046, { ...WHITE, sugar: 0.3 }, 44);
  form.ball([0.20, 0.66, 0.27], [0.105, 0.105, 0.045], { dye: MINT, milk: 0.9, sugar: 0.5 }, 10, 18).ball([0.20, 0.66, 0.31], [0.052, 0.052, 0.03], { dye: CORAL, milk: 0.95 }, 8, 12);
  form.petal([0.10, -0.08, 0.36], { way: -2.5, long: 0.30, spread: 1.3, foot: 0.02, out: 0.08, hangs: 2, rays: 4, paint: { dye: CORAL }, rows: 16, steps: 6 });
  return form.eye([0.36, 0.13, 0.33], 0.085).eye([0.60, 0.13, 0.17], 0.076);
}
/** The wheel by which he steers, its middle at 0. */
function wheel(): Form {
  const form = new Form().skin(48, 12, (u, a) => { const w = 2 * Math.PI * u, r = 0.36 + 0.045 * Math.cos(a); return [r * Math.cos(w), r * Math.sin(w), 0.045 * Math.sin(a)]; }, () => 0.04, (u) => ({ dye: Math.cos(16 * Math.PI * u) > 0 ? MILK : COCOA, milk: 0.85 }), undefined, true);
  for (let i = 0; i < 4; i++) { const w = (Math.PI * i) / 4; form.string((t) => { const r = 0.53 * (2 * t - 1); return [r * Math.cos(w), r * Math.sin(w), 0]; }, 0.030, { dye: MILK, milk: 0.85 }, 14); for (const side of [-1, 1]) form.ball([0.53 * side * Math.cos(w), 0.53 * side * Math.sin(w), 0], [0.045, 0.045, 0.045], WHITE, 8, 10); }
  return form.ball([0, 0, 0.03], [0.085, 0.085, 0.06], { dye: MINT, milk: 0.6, sugar: 0.4 }, 10, 14);
}
const post = (): Form => new Form().string((t) => [0, -0.95 + 0.95 * t, -0.04], 0.070, { dye: MILK, milk: 0.85 }, 10);
const steers = (x: number, y: number, size: number, turn: number): Piece[] => [{ kind: "captain-post", x, y, width: size, isFirm: true }, { kind: "captain-wheel", x, y, width: size, pitch: turn, isFirm: true }];
function begins({ truth, side }: Where): Play | null {
  const edge = truth.view.x + side * (0.5 * truth.view.wide + 1.5), all = [edge, edge + side * 46] as const;
  // In the upper room of a cabin, on its middle deck, at the side that is farther from you.
  const deck = solidsIn(truth, Math.min(...all), Math.max(...all)).filter(({ kind, x, under, long, thick }) => kind === "cabin" && long > 2 * thick && under - groundAt(x) < 6 && under - groundAt(x) > 2 && side * (x - edge) > 0).sort((a, b) => side * (a.x - b.x));
  // Its deck is in two parts with a hatch between them: the second one that comes is the farther.
  const own = deck[1] ?? deck[0];
  if (!own || own.under + own.thick + 3 > truth.tall) return null;
  const floor = own.under + own.thick, wheelX = own.x + side * 0.25 * own.long, looks = -side;
  let x = wheelX - side * 1.05, y = floor + CAPTAIN.over, part = 0, roll: number = side, turn = 0, tips = 0;
  return {
    get x() { return x; }, get y() { return y; }, get part() { return part; },
    step(dt, truth, _, does, since) {
      const { you } = truth;
      turn += dt * (since < 0 ? 0.7 * Math.cos(0.8 * truth.time) : 4);
      if (since >= 0) { const [toX, toY] = dances(you, since, x > you.x ? 0.2 : 2.9, -1.2 * side), k = ease(dt, 0.17), was = x; x += (toX - x) * k, y += (toY - y) * k; return void (Math.abs(x - was) > 0.01 && (roll = Math.sign(x - was))); }
      // Only whoever has come up to his deck, not through the floor.
      const isHere = you.y > floor && far(truth, x, y) < CAPTAIN.near + 0.5 * you.width && !you.heldBy;
      if (isHere) roll = Math.sign(you.x - x) || looks, does.calm(1.5); else if (part < 0.1) roll = side;
      part = clamp(part + (isHere ? dt / CAPTAIN.greets : -dt)), tips += (Number(isHere) - tips) * ease(dt, 0.2), y = floor + CAPTAIN.over + 0.06 * Math.sin(1.7 * truth.time);
    },
    pieces(time, since) {
      const size = CAPTAIN.wide * glad(since);
      // He bows, as a captain does.
      return [...steers(wheelX, floor + 1.15, 1.25 * (since < 0 ? 1 : smooth(FEAST, FEAST - 0.5, since)), turn), { kind: "captain", x, y, width: size, roll, pitch: roll * (since < 0 ? -0.22 * tips * Math.sin(Math.PI * part) : 0.15 * Math.sin(6 * since)), isFirm: true, dye: DYE, bend: 0, beat: time, isBefore: since >= 0 && y < truth.you.y }];
    },
    shines: (time) => [{ x, y, size: 3.4, much: 0.30 + 0.08 * Math.sin(1.7 * time) + 0.3 * part, light: LIGHT }],
  };
}
const kind = (make: () => Form) => ({ make, tall: 1, shows: 0 });
export const find: Find = {
  kinds: { captain: kind(captain), "captain-wheel": kind(wheel), "captain-post": kind(post) }, begins,
  sits: (time) => [...steers(0.46, -0.10, 0.44, 0.7 * Math.sin(0.7 * time)), { kind: "captain", x: -0.16, y: -0.20 + 0.02 * Math.sin(1.7 * time), width: 0.68, pitch: 0.05 * Math.sin(1.1 * time), isFirm: true, dye: DYE }],
};
