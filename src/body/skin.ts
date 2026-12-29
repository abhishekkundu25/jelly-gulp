import type { Shape } from "../contract.ts";
import { clamp } from "../core.ts";

/** So many stations stand along a body, and so many places lie around each: the grid on which its skin moves. */
export const ALONG = 32, AROUND = 12;

/** What the solver has to know of a shape. */
export interface Skin {
  /** From nose to tail, in widths, and how much of that lies before its middle. */
  readonly long: number;
  readonly nose: number;
  /** How far the skin is from the middle at each place of the grid. The first looks to the back, the fourth to the side of the eye. */
  readonly radius: Float32Array;
  /** So far behind the nose it is `LIP` wide: there the lip lies when it is pulled over somebody. */
  readonly edge: number;
}
/** Half as wide the mouth is that a body pulls over another one, before it stretches, in widths. */
export const LIP = 0.30;

const known = new WeakMap<Shape, Skin>();
/** Measures a shape, once. */
export function skinOf(shape: Shape): Skin {
  let skin = known.get(shape);
  if (skin) return skin;
  const { position, paint, loose } = shape, radius = new Float32Array(ALONG * AROUND);
  let nose = -9, tail = 9;
  const isBody = (i: number): boolean => (loose || paint[4 * i + 3]! > 127) && !(loose && (loose[2 * i + 1]! > 0.5 || loose[2 * i]! > 0));
  // A veil that hangs on as a tail is no part of the skin, but the body goes on to its end.
  const isLong = (i: number): boolean => isBody(i) || (loose !== undefined && loose[2 * i + 1]! < 0.5);
  for (let i = 0; i < position.length / 3; i++) if (isLong(i)) nose = Math.max(nose, position[3 * i]!), tail = Math.min(tail, position[3 * i]!);
  const long = nose - tail;
  for (let i = 0; i < position.length / 3; i++) {
    if (!isBody(i)) continue;
    const u = ((nose - position[3 * i]!) / long) * (ALONG - 1), y = position[3 * i + 1]!, z = position[3 * i + 2]!, v = (Math.atan2(z, y) / (2 * Math.PI)) * AROUND, k = (Math.round(v) + AROUND) % AROUND, far = Math.hypot(y, z);
    if (Math.abs(v - Math.round(v)) < 0.3) for (const a of [Math.floor(u), Math.ceil(u)]) radius[AROUND * a + k] = Math.max(radius[AROUND * a + k]!, far * (1 - 0.1 * Math.abs(u - a)));
  }
  // Where a coarse shape has no point: as wide as the places before and after.
  for (let k = 0; k < AROUND; k++) for (let i = 0; i < ALONG; i++) if (!radius[AROUND * i + k]) {
    let a = i, b = i;
    while (a > 0 && !radius[AROUND * a + k]) a--;
    while (b < ALONG - 1 && !radius[AROUND * b + k]) b++;
    radius[AROUND * i + k] = radius[AROUND * a + k]! + (radius[AROUND * b + k]! - radius[AROUND * a + k]!) * clamp((i - a) / Math.max(1, b - a));
  }
  let edge = 0.12;
  for (let i = 1, before = 0; i < ALONG; i++) {
    const now = radius.subarray(AROUND * i, AROUND * (i + 1)).reduce((a, b) => a + b, 0) / AROUND;
    if (now >= LIP) { edge = (long * (i - 1 + (LIP - before) / (now - before))) / (ALONG - 1); break; }
    before = now;
  }
  known.set(shape, (skin = { long, nose, radius, edge }));
  return skin;
}
