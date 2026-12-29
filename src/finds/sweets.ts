import type { Colour } from "../contract.ts";
import { repaint } from "./find.ts";
import { capped, Form, type Dye } from "../looks/form.ts";
import type { Kind } from "../looks/shapes.ts";
import { glows } from "../looks/lands/lathe.ts";

/** Hundreds and thousands: what dances around you as you find something. */
export const SPRINKLES: readonly Colour[] = [[1.0, 0.36, 0.56], [1.0, 0.70, 0.30], [0.56, 0.92, 0.50], [0.42, 0.74, 1.0], [0.80, 0.56, 1.0], [1.0, 0.95, 0.90]];
const LONG = 17, ROSE: Dye = [255, 236, 232];
/** A board of clear jelly, rather thick, with round ends: as wide as two finds. Its foot is the middle of its upper side. */
function board(): Form {
  return new Form().skin(64, 30, (u, a) => {
    const x = 1 - 2 * u, ends = capped(u, 0.030, 0.030), c = Math.cos(a), s = Math.sin(a), square = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.62;
    return [0.5 * LONG * x, -0.5 + 0.5 * ends * square(c) + 0.03 * Math.sin(9 * x + 1), 0.95 * ends * square(s)];
  }, () => 0.16, (_, a) => ({ dye: ROSE, share: 0, milk: 0.55 * Math.max(0, Math.cos(a)) ** 3, sugar: 0.5 * Math.max(0, Math.cos(a)) ** 2 }));
}
export const SWEETS: Readonly<Record<string, Kind>> = {
  sprinkle: { make: () => new Form().ball([0, 0, 0], [1, 1, 1], { milk: 0.75, sugar: 0.3 }, 10, 14), tall: 2, shows: 0 },
  /** The same in a dark sea: small lights. */
  sparkle: { make: () => { const form = new Form().ball([0, 0, 0], [1, 1, 0.3], {}, 7, 14); return repaint(form, () => { for (let i = 1; i < form.place.length; i += 4) form.place[i] = 3.3; }); }, tall: 2, shows: 0 },
  /** A small star of light with four rays: here is something to touch. */
  twinkle: { make: () => glows(glows(glows(new Form(), [0, 0, 0], [0.5, 0.055, 0.03], [255, 244, 214]), [0, 0, 0], [0.055, 0.5, 0.03], [255, 244, 214]), [0, 0, 0.1], [0.13, 0.13, 0.1], [255, 255, 250]), tall: 1, shows: 0 },
  /** What one sees of a level where one has never been. */
  bubble: { make: () => new Form().skin(26, 36, (u, a) => { const r = Math.sin(Math.PI * u); return [Math.cos(Math.PI * u), r * Math.cos(a), r * Math.sin(a)]; }, () => 0.05, () => ({ dye: [240, 252, 255], share: 0 })), tall: 2, shows: 0 },
  board: { make: board, tall: 1, shows: 0 },
};
/** So many times as wide as it is high the board is. */
export const BOARD = LONG;
