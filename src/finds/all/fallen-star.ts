import { ease, smooth } from "../../core.ts";
import { Form, mixed, type Dye } from "../../looks/form.ts";
import { glows } from "../../looks/lands/lathe.ts";
import { FEAST, far, groundBeside, type Find, type Piece, type Play, type Where } from "../find.ts";

/** How large it is, how high over the ground it has stayed hanging, how near you have to come, and for how many seconds you warm it. All the other lights drift. */
const STAR = { wide: 1.05, over: 1.0, near: [0.45, 0.65], warms: 0.9 } as const;
const GOLD: Dye = [255, 226, 132], WHITE: Dye = [255, 250, 230], LIGHT = [1.0, 0.92, 0.66] as const, PALE = [0.80, 0.90, 1.0] as const, WARM = [0.9, 0.62, 0.22] as const;
/** A star with five soft points, as children draw it. It has a face, and is a little ashamed to have fallen. */
function star(): Form {
  const form = new Form(), arm = (a: number): number => { const k = Math.abs(((((a / (2 * Math.PI)) * 5) % 1) + 1) % 1 - 0.5) * 2; return 0.23 + 0.27 * k ** 1.5; };
  form.skin(30, 90, (u, a) => { const from = Math.sin(Math.PI * u) ** 0.85, r = arm(a) * from; return [r * Math.sin(a), r * Math.cos(a), 0.20 * Math.cos(Math.PI * u) * (1 - 0.35 * from)]; }, () => 0.2, (u) => ({ dye: mixed(WHITE, GOLD, Math.sin(Math.PI * u)), milk: 0.80, sugar: 0.35 }));
  form.string((t) => { const k = 2 * t - 1; return [0.03 * k, -0.065 + 0.012 * k * k, 0.205]; }, 0.0085, { dye: [196, 96, 60], milk: 0.9 }, 6);
  return form.eye([-0.075, 0.015, 0.185], 0.040).eye([0.080, 0.015, 0.185], 0.040);
}
/** A small one far up in the sky, and a line of light from one to the next: 1 long, from 0 to the right. */
const spark = (): Form => { const form = new Form(), PALE_BLUE: Dye = [186, 212, 255]; glows(form, [0, 0, 0], [0.5, 0.055, 0.03], PALE_BLUE), glows(form, [0, 0, 0], [0.055, 0.5, 0.03], PALE_BLUE); return glows(form, [0, 0, 0.1], [0.17, 0.17, 0.1], [255, 252, 236]); };
const line = (): Form => glows(new Form(), [0.5, 0, 0], [0.5, 0.013, 0.01], [196, 216, 255]);
/** The picture that they make: you. */
const FISH = [[1.75, 0], [0.95, 0.78], [0.0, 0.72], [-0.85, 0.12], [-1.75, 0.85], [-1.45, 0], [-1.75, -0.85], [-0.85, -0.12], [0.0, -0.72], [0.95, -0.78]] as const;
const skyAt = (x: number, y: number, size: number, much: number, fades: number): Piece[] => {
  const all: Piece[] = [], many = FISH.length, at = (i: number): readonly [number, number] => { const [a, b] = FISH[i % many]!; return [x + size * a, y + size * b]; };
  for (let i = 0; i < many; i++) {
    const [ax, ay] = at(i), [bx, by] = at(i + 1), long = Math.hypot(bx - ax, by - ay), part = smooth(i, i + 1, much * many) * fades, way = Math.atan2(by - ay, bx - ax);
    if (part > 0.02) all.push({ kind: "star-line", x: ax, y: ay, width: long * part, pitch: way, isFirm: true });
  }
  for (let i = 0; i < many; i++) { const [ax, ay] = at(i), part = smooth(i - 0.5, i + 0.3, much * many) * fades; if (part > 0.02) all.push({ kind: "star-spark", x: ax, y: ay, width: size * 0.46 * part * (1 + 0.15 * Math.sin(5 * i + 20 * much)), isFirm: true }); }
  const [a, b] = [0.95, 0.20], eye = smooth(0.85, 1, much) * fades;
  return eye > 0.02 ? [...all, { kind: "star-spark", x: x + size * a, y: y + size * b, width: size * 0.26 * eye, isFirm: true }] : all;
};
function begins(where: Where): Play {
  const { x: home, y: ground } = groundBeside(where, 1.0), y0 = ground + STAR.over;
  let x = home, y = y0, part = 0, skyX = home, skyY = y0;
  return {
    get x() { return x; }, get y() { return y; }, get part() { return part; },
    step(dt, truth, _, does, since) {
      const { you } = truth;
      if (since >= 0) {
        // It rises over you to where it belongs, and one after the other they light up.
        const k = ease(dt, 0.35);
        skyX += (you.x - skyX) * k, skyY += (you.y - skyY) * k;
        return void (x += (skyX + 0.95 * 1.5 * you.width - x) * k, y += (skyY + 0.2 * 1.5 * you.width + 2.4 * you.width * smooth(0, 1, since) - y) * k);
      }
      const isHere = far(truth, x, y) < STAR.near[0] * you.width + STAR.near[1] && !you.heldBy;
      part = Math.max(0, Math.min(1, part + (isHere ? dt / STAR.warms : -dt))), skyX = you.x, skyY = you.y;
      if (isHere) does.calm(2);
    },
    pieces(time, since): Piece[] {
      const { you } = where.truth, twinkles = 1 + 0.04 * Math.sin(2.1 * time);
      const own: Piece = { kind: "fallen-star", x, y, width: STAR.wide * twinkles * (since < 0 ? 1 : 1 - 0.75 * smooth(0.2, 1.3, since)) * (since < 0 ? 1 : smooth(FEAST, FEAST - 0.5, since)), pitch: since < 0 ? 0.32 + 0.05 * Math.sin(0.9 * time) : 3 * since, isFirm: true, heart: WARM };
      return since < 0 ? [own] : [...skyAt(skyX, skyY, 1.5 * you.width, smooth(0.1, 1.5, since), smooth(FEAST, FEAST - 0.6, since)), own];
    },
    shines: (time, since) => (since < 0 ? [{ x, y, size: 2.5, much: 0.36 + 0.05 * Math.sin(2.1 * time) + 0.25 * part, light: LIGHT }] : [{ x: skyX, y: skyY, size: 5 * where.truth.you.width, much: 0.12 * smooth(0, 0.8, since) * smooth(FEAST, FEAST - 0.6, since), light: PALE }]),
  };
}
const kind = (make: () => Form) => ({ make, tall: 1, shows: 0 });
export const find: Find = {
  kinds: { "fallen-star": kind(star), "star-spark": kind(spark), "star-line": kind(line) }, begins,
  sits: (time) => [{ kind: "fallen-star", x: 0, y: -0.02, width: 0.98 * (1 + 0.02 * Math.sin(2.1 * time)), pitch: 0.10 * Math.sin(0.9 * time), isFirm: true, heart: WARM }],
};
