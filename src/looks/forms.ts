import type { Colour } from "../contract.ts";
import { mix } from "../core.ts";
import { capped, Form, through, type Dye, type Petal, type Point, type Surface } from "./form.ts";

/** What you look like after each great fish that you have swallowed. All twelve are the same fish, made of the same parts, and here only told as numbers. */
export interface Look {
  readonly name: string;
  /** The trunk: how high and how long beside the first one, and how much of it is before its back fin. */
  readonly high: number; readonly long: number; /** How far its fullness goes back: 1, and more for a strong one. */ readonly full: number;
  readonly eyes: number; /** So long its fins are when it is young, beside those when it is grown up. */ readonly young?: number;
  /** Fins as petals, from the farthest to the nearest. `at` is where on the trunk its foot is. */
  readonly tail: readonly Part[]; readonly back: readonly Part[]; readonly belly: readonly Part[]; readonly far: readonly Part[]; readonly near: readonly Part[];
  /** Something firm that grows on it: a horn of sugar, or a crest that curls up as the tail of a seahorse does, so many radians. */
  readonly horns?: readonly { readonly at: Point; readonly way: number; readonly long: number; readonly wide: number; readonly curl?: number; readonly twist?: number; readonly dye?: Dye }[];
  /** Its light: what its clear jelly is dyed, its fins at the foot and at the rim, and what shimmers in its back, and how much. */
  readonly skin: Colour; readonly fins: Dye; readonly rims: Dye; /** How far they shine in that by themselves, 0 to 1. */ readonly shines: number; readonly shimmer: readonly [red: number, green: number, blue: number, much: number];
  /** Patterns in its jelly, how much of each: shields on its back, spots of light, a glow from within, lamps along its side. */
  readonly traits: readonly [shields: number, spots: number, glows: number, lamps: number];
  /** The light of those, if it is not that of its shimmer: it comes from whoever gave it. */ readonly gift?: Colour;
}
export type Part = Partial<Petal> & { readonly at: Point; readonly way: number; readonly long: number; readonly spread: number };

const HIGH = through(0.44, 0.50, 0.53, 0.52, 0.465, 0.36, 0.235, 0.125, 0.06), DEEP = through(0.42, 0.48, 0.50, 0.48, 0.42, 0.31, 0.19, 0.10, 0.05);
/** The light of the first great form. */
export const FRY = { skin: [0.90, 0.985, 0.99], fins: [222, 196, 255], rims: [236, 220, 255], shines: 0, shimmer: [1, 0.80, 0.36, 0], traits: [0, 0, 0, 0], full: 1 } as const;
export const SIDE: Part = { at: [0.20, -0.12, 0.40], way: -2.55, long: 0.46, spread: 1.35, foot: 0.012, out: 0.14, curl: -0.25, rays: 6, rows: 32, steps: 12 };
export const FAR: Part = { at: [0.18, -0.24, -0.34], way: -2.45, long: 0.36, spread: 1.0, foot: 0.05, out: -0.16 };

/** What you have been until now and may become next. All after the first come with `loadForms`. */
const forms: Look[] = [
  { ...FRY, name: "Fry", high: 1.0, long: 0.62, eyes: 1.18, young: 0.56,
    tail: [{ at: [-0.83, 0, 0], way: Math.PI, long: 0.50, spread: 1.7, foot: 0.045, notch: 0.06, wave: 0.06, rays: 7, full: 3.4, rows: 40, steps: 10 }],
    back: [{ at: [-0.16, 0.31, 0], way: 2.0, long: 0.25, spread: 0.9, foot: 0.10, curl: 0.3, rays: 4 }], belly: [{ at: [-0.40, -0.21, 0], way: -2.3, long: 0.17, spread: 0.9, foot: 0.07 }],
    far: [{ ...FAR, long: 0.20 }], near: [{ ...SIDE, long: 0.27, spread: 1.6 }] },
];
export const formOf = (n: number): Look => forms[Math.min(n, forms.length - 1)]!;
export const nameOf = (n: number): string => formOf(n).name;
/** The others are fetched when somebody plays, and not before. */
export const loadForms = async (): Promise<void> => { const { LATER } = await import("./later.ts"); if (forms.length < 2) forms.push(...LATER); };

/** How much of a form is there, 0 to 1, and how far it has grown up: a young one has shorter fins, larger eyes and a shorter trunk. */
export interface Grown { readonly look: Look; readonly there: number; readonly grown: number }
/** Yourself as a shape: with the trunk and the face of `whose`, and the fins of all that are given, so that one may go over into the other. */
export function made(all: readonly Grown[], whose: Grown): Form {
  const { look: { high, long, full, eyes }, grown } = whose, back = (long: number, grown: number): number => long * mix(0.92, 1, grown), wide = eyes * mix(1.12, 1, grown);
  const body: Surface = (u, a) => { const end = capped(u, 0.36, 0.06), low = Math.cos(a) < 0 ? 1.05 : 1; return [1 - 1.32 * u - back(long, grown) * Math.max(0, (u - 0.12) / 0.88) ** 1.25, high * HIGH(u ** full) * end * Math.cos(a) * low, high ** 0.6 * DEEP(u ** full) * end * Math.sin(a)]; };
  /** Of what both have as well, only that of `whose`: it goes over into the other and is never folded. */
  const stays = (which: "tail" | "far" | "back" | "belly" | "near", i: number): boolean => { const [a, b] = all.map(({ look }) => look[which][i]); return !!a && !!b && a.rows === b.rows && a.steps === b.steps; };
  const form = new Form(), grow = (which: "tail" | "far" | "back" | "belly" | "near", hangs: 0 | 1 | 2): void => {
    for (const { look, there, grown } of all) for (const [i, { at, ...part }] of look[which].entries()) {
      if (look !== whose.look && stays(which, i)) continue;
      const size = Math.max(1e-3, there * mix(look.young ?? 0.72, 1, grown)), less = which === "tail" ? back(look.long, 1) - back(look.long, grown) : 0;
      // One that is folded does not trail behind either, or it would be a hair.
      form.eased(there, 0.01, () => form.petal([at[0] + less, at[1], at[2]], { paint: { dye: look.fins }, rim: look.rims, hangs, ...part, long: part.long * size, foot: (part.foot ?? 0.03) * Math.min(1, 1.6 * size), wave: (part.wave ?? 0.03) * size, out: (part.out ?? 0) * size }));
    }
  };
  grow("tail", 0), grow("far", 2), grow("back", 1), grow("belly", 1);
  for (const { look, there, grown } of all) for (const [i, one] of (look.horns ?? []).entries()) if (look === whose.look || !whose.look.horns?.[i]) horn(form, one, Math.max(1e-3, there * mix(look.young ?? 0.6, 1, grown)));
  form.skin(48, 44, body, (u) => high ** 0.6 * DEEP(u)), grow("near", 2);
  return form.mouth(body, { cap: 0.36, wide: 0.50, low: 0.46, up: 0.20, along: 0.036, thin: 0.030, thick: 0.028, rises: 0.15, dye: [255, 158, 160] })
    .eye([0.715, 0.125 * high, -0.29], 0.120 * wide, { isWhite: true }).eye([0.715, 0.125 * high, 0.29], 0.120 * wide, { isWhite: true });
}
/** Along a line that turns more and more, thinner towards its round tip. */
function horn(form: Form, { at, way, long, wide, curl = 0, twist = 0, dye = [255, 190, 214] }: NonNullable<Look["horns"]>[number], size: number): void {
  const line = Array.from({ length: 33 }, (_, i) => way + curl * (i / 32) ** 1.7), places: Point[] = [at];
  for (let i = 1; i <= 32; i++) { const [x, y, z] = places[i - 1]!, step = ((size * long) / 32) * (curl ? 1.45 - 1.05 * (i / 32) : 1); places.push([x + step * Math.cos(line[i]!), y + step * Math.sin(line[i]!), z]); }
  form.skin(32, 18, (u, a) => {
    const i = Math.min(31, Math.floor(32 * u)), t = 32 * u - i, [x, y, z] = places[i]!, [nx, ny] = places[i + 1]!, turned = line[i]!, r = size * wide * (1 - (curl ? 0.70 : 0.42) * u) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.86) / 0.14) ** 2)) * (1 + 0.13 * twist * Math.cos(2 * a + 16 * u));
    return [x + t * (nx - x) - r * Math.cos(a) * Math.sin(turned), y + t * (ny - y) + r * Math.cos(a) * Math.cos(turned), z + r * Math.sin(a)];
  }, () => wide, (u, a) => (twist ? { dye: Math.cos(2 * a + 16 * u) > 0 ? [255, 236, 244] : [255, 150, 190], milk: 0.35 } : { dye, milk: 0.6 }), 1);
}
