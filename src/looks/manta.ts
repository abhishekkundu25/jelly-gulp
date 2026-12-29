import { capped, Form, hill, smooth, through, type Dye, type Point, type Surface } from "./form.ts";

const HIGH = through(0.080, 0.115, 0.140, 0.150, 0.145, 0.125, 0.095, 0.062, 0.036, 0.024, 0.018, 0.015, 0.012), DEEP = through(0.200, 0.240, 0.255, 0.250, 0.225, 0.180, 0.125, 0.075, 0.042, 0.027, 0.020, 0.016, 0.012);
/** One sees it a little from above: so far its wings are tipped to whoever looks. */
const TIPS = 0.66, C = Math.cos(TIPS), S = Math.sin(TIPS);
/** A place on it as it would lie flat: ahead, to its side (towards whoever looks), and up. */
const tipped = (x: number, side: number, up: number): Point => [x, up * C - side * S, side * C + up * S];
const skin: Surface = (u, a) => { const front = capped(u, 0.11, 0.02); return tipped(0.94 - 1.94 * u, DEEP(u) * front * Math.sin(a), HIGH(u) * front * Math.cos(a) + 0.03 * smooth(0.6, 1, u)); };
const REACH = 0.95, SPOT: Dye = [214, 246, 255];
/** Rows of lights that follow the front of a wing. */
const spots = (u: number, across: number): number => { let sum = 0; for (let k = 0; k < 6; k++) sum = Math.max(sum, hill(Math.hypot((u - 0.16 - 0.125 * k) * 1.0, (across - 0.46 + 0.02 * k) * 0.34), 0.026 - 0.0022 * k), 0.8 * hill(Math.hypot((u - 0.22 - 0.125 * k) * 1.0, (across + 0.02) * 0.30), 0.018)); return sum; };
/** A wing from its root to its tip: its front runs back in a bow, its rear is hollow, and its tip is soft and bent up. */
function wing(form: Form, side: number): Form {
  const lead = (u: number): number => 0.74 - 0.10 * u - 0.72 * u ** 2.3, rear = (u: number): number => -0.40 + 0.62 * u - 0.98 * u ** 2.6;
  return form.skin(48, 44, (u, a) => {
    const front = lead(u), back = Math.min(rear(u), front), end = Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.90) / 0.10) ** 2)), half = 0.5 * (front - back) * end, mid = 0.5 * (front + back), cos = Math.cos(a), thick = 0.075 * (1 - 0.72 * u) * end * (0.55 + 0.45 * cos);
    return tipped(mid + half * cos, side * (0.10 + (REACH - 0.10) * u), 0.02 + 0.22 * u ** 2.2 + thick * Math.sin(a));
  }, (u) => 0.10 * (1 - 0.6 * u), (u, a) => { const lit = spots(u, Math.cos(a)); return { dye: SPOT, share: 1 - 0.95 * lit, milk: 0.85 * lit }; }, 2);
}
/** One of the two soft lobes at its mouth. */
const lobe = (form: Form, side: number): Form => form.leaf(tipped(0.80, 0.150 * side, 0.0), { way: -0.10 - 0.16 * side, long: 0.27, wide: 0.050, out: 0.04 * side, curl: -0.45, thick: 0.55, hangs: 2 });
/** The giant of the Coral Garden: a manta of blackcurrant jelly that flies. Lights run out along its wings. */
export function manta(): Form {
  const form = new Form();
  wing(form, -1), lobe(form, -1), form.skin(90, 44, skin, DEEP), wing(form, 1), lobe(form, 1);
  return form.eye(tipped(0.735, -0.205, 0.045), 0.034).eye(tipped(0.720, 0.225, 0.045), 0.040);
}
