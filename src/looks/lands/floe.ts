import { Form, type Dye, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { WHITE } from "./lathe.ts";

const ICE: readonly Dye[] = [[206, 238, 255], [188, 226, 255], [224, 246, 255], [196, 232, 252]], WIDE = 2.45, ABOVE = 0.20, BELOW = -0.80;
/** How far the upper and the lower edge of its front goes at a place, 0 to 1 along it: a flat slab with a slanting end. */
const upper = (t: number): Point => [WIDE * (2 * t - 1), ABOVE, 0], lower = (t: number): Point => [(WIDE - 0.16) * (2 * t - 1), BELOW, 0.1];
/** A floe of clear ice: it hangs in the water with a fifth of it above, its lower side is smooth, and snow of sugar lies on it. It is 1 thick and nearly five times as long. `isCracked`: a blow has gone through it. */
export function floeOf(isCracked: boolean): Form {
  const form = new Form(), CUTS = [0, 0.17, 0.31, 0.52, 0.66, 0.85, 1], SLANTS = [0, 0.03, -0.04, 0.02, 0.045, -0.03, 0], tip = (k: number): number => CUTS[k]! + SLANTS[k]!;
  for (let i = 0; i < 6; i++) {
    const from = lower(tip(i))[0], to = lower(tip(i + 1))[0];
    // Clear facets, each turned a little otherwise, and a bevel along its lower edge that light breaks in.
    form.facet([upper(CUTS[i]!), upper(CUTS[i + 1]!), [to, BELOW + 0.13, 0.10 + 0.04 * (i % 2)], [from, BELOW + 0.13, 0.14 - 0.04 * (i % 2)]], { dye: ICE[i % 4]! });
    form.facet([[from, BELOW + 0.14, 0.1], [to, BELOW + 0.14, 0.1], [to * 0.985, BELOW, -0.05], [from * 0.985, BELOW, -0.05]], { dye: ICE[(i + 2) % 4]! });
  }
  if (isCracked) for (const [x, way] of [[-1.25, 0.3], [0.15, -0.25], [1.35, 0.2]] as const) for (const k of [-1, 0, 1]) form.string((t) => [x + way * t + k * 0.42 * t ** 1.3 + 0.06 * Math.sin(17 * t + x), BELOW + 0.04 + 0.92 * t, 0.2], 0.022 - 0.006 * Math.abs(k), WHITE, 14);
  form.string((t) => [WIDE * 1.01 * (2 * t - 1), ABOVE + 0.02 + 0.035 * Math.sin(23 * t), 0.1], 0.085, { ...WHITE, sugar: 0.9 }, 46);
  return form;
}
export const kind: Kind = { make: () => floeOf(false), tall: 1, shows: 0 };
