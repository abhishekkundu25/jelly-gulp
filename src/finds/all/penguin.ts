import { clamp, ease } from "../../core.ts";
import { capped, Form, smooth as soft, type Dye, type Point } from "../../looks/form.ts";
import { quick } from "../../rules/numbers.ts";
import { solidsIn, type Solid } from "../../seas/stands.ts";
import { dances, glad, type Find, type Piece, type Play, type Where } from "../find.ts";

/** How long it is, how fast it slides by itself and with you beside it (`quick`), how near you have to be, and how far it goes with you. */
const PENGUIN = { wide: 1.15, slow: 2.6, fast: 7.4, near: 4.2, slides: 26, stays: 26 } as const;
const NIGHT: Dye = [70, 92, 176], SNOW: Dye = [255, 255, 255], APRICOT: Dye = [255, 156, 84], LIGHT = [0.74, 0.92, 1.0] as const;
/** Of sugar, lying on its belly: blueberry on its back, white below, with its flippers spread and its feet behind. */
function penguin(): Form {
  const form = new Form(), wide = (u: number): number => 0.40 * Math.sin(Math.PI * Math.min(1, 0.10 + 0.90 * u ** 0.9)) ** 0.6 * capped(u, 0.12, 0.1);
  for (const z of [-0.16, 0.16]) form.leaf([-0.72, -0.10, z], { way: Math.PI + 0.10, long: 0.34, wide: 0.10, thick: 0.4, paint: { dye: APRICOT, milk: 0.8 } });
  form.leaf([0.22, 0.02, -0.30], { way: 2.75, long: 0.52, wide: 0.12, out: -0.16, curl: 0.2, paint: { dye: NIGHT, milk: 0.6 } });
  const white = (u: number, a: number): number => soft(-0.15, -0.35, Math.cos(a) - 0.22 * soft(0.30, 0, u) * Math.abs(Math.sin(a)));
  form.skin(44, 36, (u, a): Point => [0.72 - 1.50 * u, wide(u) * Math.cos(a) * (Math.cos(a) < 0 ? 0.86 : 1) + 0.13 * soft(0.45, 0, u), 0.95 * wide(u) * Math.sin(a)], () => 0.34, (u, a) => { const w = white(u, a); return { dye: [NIGHT[0] + (SNOW[0] - NIGHT[0]) * w, NIGHT[1] + (SNOW[1] - NIGHT[1]) * w, NIGHT[2] + (SNOW[2] - NIGHT[2]) * w], milk: 0.55 + 0.40 * w, sugar: 0.5 * w }; });
  // A white cheek, on which its eye lies, and its beak.
  form.ball([0.50, 0.12, 0.24], [0.17, 0.15, 0.09], { dye: SNOW, milk: 0.95 }, 12, 18).ball([0.60, 0.10, -0.05], [0.12, 0.13, 0.22], { dye: SNOW, milk: 0.95 }, 10, 16);
  form.skin(12, 16, (u, a) => { const r = 0.085 * (1 - u) ** 0.7; return [0.68 + 0.24 * u, 0.055 + 0.75 * r * Math.cos(a), 0.10 + r * Math.sin(a)]; }, () => 0.04, () => ({ dye: APRICOT, milk: 0.8 }));
  form.leaf([0.20, -0.06, 0.34], { way: 3.35, long: 0.54, wide: 0.13, out: 0.12, curl: -0.25, paint: { dye: NIGHT, milk: 0.6 } });
  return form.eye([0.70, 0.145, 0.03], 0.052).eye([0.535, 0.150, 0.315], 0.062);
}
/** The same one on its feet, looking at whoever looks: as an egg, blueberry with a white bib, and with its flippers out. */
function upright(waves: boolean): Form {
  const form = new Form(), out = (u: number): number => 0.34 * Math.sin(Math.PI * Math.min(1, 0.985 * u)) ** 0.58 * (1 - 0.20 * soft(0.45, 0.10, u));
  for (const side of [-1, 1]) form.ball([0.15 * side, -0.475, 0.16], [0.135, 0.050, 0.13], { dye: APRICOT, milk: 0.95 }, 9, 14);
  for (const side of [-1, 1]) form.leaf([0.25 * side, 0.10, 0.04], { way: side > 0 ? (waves ? 0.75 : -0.85) : Math.PI + 0.80, long: 0.40, wide: 0.085, thick: 0.4, paint: { dye: NIGHT, milk: 0.85 } });
  form.skin(44, 44, (u, a): Point => [out(u) * Math.sin(a), 0.50 - 0.98 * u, 0.85 * out(u) * Math.cos(a)], () => 0.3, (u, a) => {
    // White on its breast, and two round cheeks that meet over its beak in a point.
    const x = Math.sin(a), y = 0.50 - 0.98 * u, front = Math.cos(a) > 0, bib = 1 - soft(0.80, 0.92, Math.hypot(x / 0.92, (y + 0.17) / 0.34)), cheek = Math.max(0, 1 - soft(0.80, 0.98, Math.hypot((Math.abs(x) - 0.34) / 0.40, (y - 0.235) / 0.135))), w = front ? Math.max(bib, cheek) : 0;
    return { dye: [NIGHT[0] + (SNOW[0] - NIGHT[0]) * w, NIGHT[1] + (SNOW[1] - NIGHT[1]) * w, NIGHT[2] + (SNOW[2] - NIGHT[2]) * w], milk: 0.85 + 0.12 * w, sugar: 0.4 * w };
  });
  form.skin(12, 18, (u, a): Point => { const r = 0.075 * (1 - u) ** 0.6; return [1.25 * r * Math.cos(a), 0.165 - 0.05 * u + 0.62 * r * Math.sin(a), 0.235 + 0.16 * u]; }, () => 0.04, () => ({ dye: APRICOT, milk: 0.95 }));
  return form.eye([-0.105, 0.245, 0.225], 0.046).eye([0.105, 0.245, 0.225], 0.046);
}
function begins({ truth, side }: Where): Play | null {
  const goes = -side;
  let x = truth.view.x + side * (0.5 * truth.view.wide + 1.2), floes: Solid[] = [], looks = 0, vy = 0, slid = 0, part = 0, clock = 0, v = 0, pitch = 0, roll = goes;
  /** Just below the ice, and where there is none a little hop out of the water from floe to floe. */
  const line = (tall: number): number => {
    let y = tall + 0.10;
    for (const one of floes) { const off = Math.abs(one.x - x) - one.long; if (off < 0.9) y = Math.min(y, one.under - 0.42 * PENGUIN.wide + (off > 0 ? 0.4 * off : 0)); }
    return y;
  };
  const find = ({ tall, ...truth }: Where["truth"]): void => { floes = solidsIn({ ...truth, tall }, x - 9, x + 9).filter(({ kind, id }) => kind === "floe" && (truth.cracks?.get(id) ?? 0) < 1); };
  find(truth);
  if (!floes.length) return null;
  let y = line(truth.tall);
  /** Bubbles that stay behind. */
  const wake: { x: number; y: number; age: number }[] = [];
  return {
    get x() { return x; }, get y() { return y; }, get part() { return part; }, get isGone() { return clock > PENGUIN.stays; },
    step(dt, truth, _, does, since) {
      const { you } = truth, own = quick(you.width);
      for (const one of wake) one.age += dt, one.y += 0.5 * dt;
      while (wake.length && wake[0]!.age > 1) wake.shift();
      if (since >= 0) { const [toX, toY] = dances(you, since, goes > 0 ? 0.6 : 2.5, -1.4 * goes), k = ease(dt, 0.12), was = x, wasY = y; x += (toX - x) * k, y += (toY - y) * k; if (Math.abs(x - was) > 0.01) roll = Math.sign(x - was); return void (pitch += (clamp((3 * (y - wasY)) / Math.max(0.02, Math.abs(x - was)), -0.7, 0.7) - pitch) * ease(dt, 0.15)); }
      const near = Math.hypot(you.x - x, you.y - y) < PENGUIN.near + 0.6 * you.width && !you.heldBy, isBehind = goes * (x - you.x) > 1.4 * you.width;
      // It slows down a little when you fall behind, and looks round.
      clock += dt * (near ? 0.3 : 1), v += ((near ? PENGUIN.fast * (isBehind ? 0.72 : 1) : clock < 3 ? 4 : PENGUIN.slow) * own - v) * ease(dt, 0.35), x += goes * v * dt;
      if ((looks -= dt) < 0) looks = 0.2, find(truth);
      const to = line(truth.tall), wasY = y;
      vy += ((to - y) * 60 - 13 * vy) * dt, y += vy * dt, pitch += (clamp(Math.atan2(y - wasY, Math.max(0.01, v * dt)), -0.5, 0.5) - pitch) * ease(dt, 0.12);
      if (near) slid += v * dt, does.calm(1.2);
      if (!wake.length || wake.at(-1)!.age > 0.12) wake.push({ x: x - 0.6 * goes, y: y + 0.1, age: 0 });
      part = Math.min(1, slid / PENGUIN.slides);
    },
    pieces(time, since): Piece[] {
      return [
        ...wake.map(({ x, y, age }, i) => ({ kind: "bubble", x: x + 0.06 * Math.sin(9 * age + i), y, width: 0.16 * (1 - age) + 0.02, isFirm: true })),
        // Found, it gets up on its feet and waves.
        since < 0.15 ? { kind: "penguin", x, y, width: PENGUIN.wide, pitch: pitch * roll + 0.03 * Math.sin(7 * time), roll, isFirm: true }
          : { kind: Math.sin(11 * since) > 0 ? "penguin-waves" : "penguin-stands", x, y, width: 1.35 * PENGUIN.wide * glad(since), pitch: 0.13 * Math.sin(5.5 * since), isFirm: true, isBefore: y < truth.you.y },
      ];
    },
    shines: (time) => [{ x, y, size: 3, much: 0.34 + 0.08 * Math.sin(3 * time) + 0.25 * part, light: LIGHT }],
  };
}
const kind = (make: () => Form) => ({ make, tall: 1, shows: 0 });
export const find: Find = {
  kinds: { penguin: kind(penguin), "penguin-stands": kind(() => upright(false)), "penguin-waves": kind(() => upright(true)) }, begins,
  sits: (time) => [{ kind: time % 4 > 3.1 && Math.sin(11 * time) > 0 ? "penguin-waves" : "penguin-stands", x: 0, y: 0.01, width: 0.96, pitch: 0.05 * Math.sin(1.7 * time), isFirm: true }],
};
