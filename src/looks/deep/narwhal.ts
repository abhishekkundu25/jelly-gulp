import { capped, Form, hill, smooth, through, type Dye, type Surface } from "../form.ts";
import type { Kind } from "../shapes.ts";

const HIGH = through(0.185, 0.215, 0.226, 0.226, 0.218, 0.202, 0.180, 0.150, 0.116, 0.084, 0.060, 0.045, 0.038), DEEP = through(0.185, 0.212, 0.222, 0.222, 0.212, 0.196, 0.172, 0.140, 0.106, 0.076, 0.052, 0.038, 0.030);
const skin: Surface = (u, a) => { const cos = Math.cos(a), front = capped(u, 0.13, 0.02); return [1 - 1.80 * u, HIGH(u) * front * cos * (cos < 0 ? 1.05 : 0.98) + 0.020 * hill(u - 0.10, 0.05) * Math.max(0, cos) + 0.10 * smooth(0.60, 1.05, u), DEEP(u) * front * Math.sin(a)]; };
const PALE: Dye = [240, 250, 255], ROSE: Dye = [255, 112, 160], ICE: Dye = [150, 206, 255], DEEPER: Dye = [84, 146, 255], between = (a: Dye, b: Dye, t: number): Dye => [0, 1, 2].map((k) => Math.round(a[k]! + (b[k]! - a[k]!) * t)) as unknown as Dye;
const LONG = 0.72, FROM = [0.945, 0.095] as const, UP = 0.20;
/** A stick of sugar: two strands twisted round each other, thinner to its end, and that is round. */
function horn(form: Form): Form {
  const from = form.loose.length;
  form.skin(96, 28, (u, a) => { const r = (0.052 - 0.030 * u) * capped(1 - u, 0.035) * (1 + 0.20 * Math.cos(2 * (a - 15 * u))), x = LONG * u, c = Math.cos(UP), s = Math.sin(UP); return [FROM[0] + c * x - s * r * Math.cos(a), FROM[1] + s * x + c * r * Math.cos(a), r * Math.sin(a)]; }, () => 0.05,
    (u, a) => { const strand = smooth(-0.35, 0.35, Math.cos(2 * (a - 15 * u) + 1.2)); return { dye: between(ROSE, PALE, strand), milk: 0.45 + 0.3 * strand, sugar: 0.35 }; }, 1);
  // It is hard candy: it hardly swings.
  for (let i = from; i < form.loose.length; i += 2) form.loose[i] = 0.22 * form.loose[i]!;
  return form;
}
const FIN = { paint: { dye: ICE, share: 0.10, milk: 0.25 } } as const;
/** The giant of Sugar Ice: a narwhal, pale as peppermint, with a stick of candy on its brow that hurts nobody. */
export function narwhal(): Form {
  const form = new Form()
    .leaf([-0.735, 0.085, -0.02], { ...FIN, way: 2.15, long: 0.36, wide: 0.070, out: -0.12, curl: 0.60, hangs: 0 })
    .leaf([0.44, -0.15, -0.15], { ...FIN, way: -2.15, long: 0.30, wide: 0.070, out: -0.10, curl: -0.6 });
  horn(form).skin(96, 56, skin, DEEP, (u, a) => { const cos = Math.cos(a), spots = smooth(0.62, 0.86, Math.sin(23 * u + 1.3 * Math.sin(5 * a)) * Math.sin(4.1 * a + 9 * u)) * smooth(-0.1, 0.4, cos) * smooth(0.12, 0.25, u); return { dye: between(between(ICE, PALE, smooth(0.1, -0.8, cos)), DEEPER, 0.8 * spots), share: 0.10, milk: 0.22 + 0.20 * smooth(0, -0.8, cos) - 0.12 * spots }; });
  return form.leaf([-0.735, 0.085, 0.02], { ...FIN, way: 3.70, long: 0.38, wide: 0.076, out: 0.14, curl: -0.65, hangs: 0 })
    .leaf([0.45, -0.14, 0.175], { ...FIN, way: -2.30, long: 0.38, wide: 0.084, out: 0.10, curl: -0.65 })
    .mouth(skin, { cap: 0.17, wide: 0.75, low: 0.42, up: 0.22, along: 0.036, thin: 0.015, thick: 0.024, rises: 0.50, dye: [210, 226, 255] })
    .eye([0.775, 0.012, -0.212], 0.036).eye([0.775, 0.012, 0.212], 0.036);
}
export const kind: Kind = { make: narwhal, tall: 0.60, shows: 0.26, keeps: 0.85, shines: true, light: [0.16, 0.30, 0.46], heart: [0.40, 0, 0.18] };
