import { across, type Form, type Paint, type Point } from "../form.ts";

const unit = (p: Point): Point => { const long = Math.hypot(...p) || 1; return [p[0] / long, p[1] / long, p[2] / long]; };
/** A round line that is as thick as `size` says, and `flat` times as thick to the eye as up and down: an arm, a neck, a mast. */
export interface Limb { readonly rows?: number; readonly round?: number; readonly flat?: (along: number) => number; readonly paint?: (along: number, angle: number) => Paint; readonly hangs?: 0 | 1 | 2; readonly deep?: number }
export function limb(form: Form, at: (along: number) => Point, size: (along: number) => number, { rows = 28, round = 12, flat = () => 1, paint, hangs, deep = 1 }: Limb = {}): Form {
  return form.skin(rows, round, (u, a) => {
    const p = at(u), from = at(Math.max(0, u - 0.004)), to = at(Math.min(1, u + 0.004)), ahead = unit([to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
    // Up is up in the picture as long as it does not go straight to the eye.
    const up = unit([-ahead[1], ahead[0], 0]), side = across([0, 0, 0], ahead, up), r = size(u), c = r * Math.cos(a), s = r * flat(u) * Math.sin(a);
    return [p[0] + c * up[0] + s * side[0], p[1] + c * up[1] + s * side[1], p[2] + c * up[2] + s * side[2]];
  }, (u) => deep * size(u), paint, hangs);
}
/** A solid fin, thick as jelly is: it stands on the line `at`, `wide` to both sides of that along the body, and is round everywhere. */
export function blade(form: Form, at: (along: number) => Point, wide: (along: number) => number, { rows = 26, round = 20, thick = 0.18, paint, hangs = 1 }: { readonly rows?: number; readonly round?: number; readonly thick?: number; readonly paint?: Paint; readonly hangs?: 0 | 1 | 2 } = {}): Form {
  return form.skin(rows, round, (u, a) => { const [x, y, z] = at(u), w = wide(u); return [x + w * Math.cos(a), y, z + thick * w * Math.sin(a)]; }, (u) => 0.5 * wide(u), () => paint ?? {}, hangs);
}
