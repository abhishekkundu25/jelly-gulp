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
  /** It is all wings: they have to be laid together where somebody stretches over it. */
  readonly isFlat?: boolean;
  readonly edge: number;
  /** The same for other widths, one for each `EDGES` part of a width: there the lip of an open mouth lies. */
  readonly edges: Float32Array;
  /** Where the mouth is that can open, if it has one: before its middle and up. */
  readonly lips: readonly [x: number, y: number] | null;
  /** One that can blow itself up to a ball: how much longer it gets by that, as a part of its length, how far its skin goes out at each station, where its middle is along it, and how large it is from there, at rest and blown up. */
  /** Whether its own skin makes it larger as it winds up: a ball, or fins that open. */
  readonly opens: boolean;
  /** Half as wide its mouth can open without the head turning into a pipe. */
  readonly mouth: number;
  /** It is an arm that rolls up. */
  readonly rolls?: boolean;
  readonly ball: { readonly longer: number; readonly out: Float32Array; readonly middle: number; readonly small: number; readonly large: number } | null;
}
/** Half as wide the mouth is that a body pulls over another one, before it stretches, in widths. */
export const LIP = 0.30, EDGES = 32;

/** What is between two of them, as you go over from one form into the next. */
export function between(a: Skin, b: Skin, part: number): Skin {
  const mix = (v: number, to: number): number => v + (to - v) * part, long = mix(a.long, b.long), radius = new Float32Array(ALONG * AROUND), at = ({ long: its, radius }: Skin, back: number, k: number): number => { const u = clamp(back / its) * (ALONG - 1), i = Math.min(ALONG - 2, Math.floor(u)); return radius[AROUND * i + k]! + (radius[AROUND * (i + 1) + k]! - radius[AROUND * i + k]!) * (u - i); };
  for (let i = 0; i < ALONG; i++) for (let k = 0; k < AROUND; k++) { const back = (i / (ALONG - 1)) * long; radius[AROUND * i + k] = mix(at(a, back, k), at(b, back, k)); }
  return { long, nose: mix(a.nose, b.nose), radius, edge: mix(a.edge, b.edge), edges: a.edges.map((v, i) => mix(v, b.edges[i]!)), lips: a.lips && b.lips && [mix(a.lips[0], b.lips[0]), mix(a.lips[1], b.lips[1])], ball: null, opens: false, mouth: 0 };
}
const known = new WeakMap<Shape, Skin>();
/** Measures a shape, once. */
/** Half of the height of the head a little behind its lips, or of its width where that is less, without the lips themselves. */
function opening([x, , thick]: readonly [number, number, number], nose: number, long: number, radius: Float32Array): number {
  const i = Math.min(ALONG - 1, Math.round(((nose - x + 0.22) / long) * (ALONG - 1))), at = (k: number): number => radius[AROUND * i + k]!;
  return Math.max(0.05, 0.52 * Math.min(0.5 * (at(0) + at(AROUND / 2)), 1.15 * at(AROUND / 4)) - 0.5 * thick);
}
export function skinOf(shape: Shape): Skin {
  while (!skins(shape));
  return known.get(shape)!;
}
const open = new WeakMap<Shape, Generator<void>>();
/** Goes on with that a little. True when it is done. */
export function skins(shape: Shape): boolean {
  if (known.has(shape)) return true;
  let goes = open.get(shape);
  if (!goes) open.set(shape, (goes = measuring(shape)));
  return !!goes.next().done;
}
/** So many points at a time. */
const POINTS = 1500;
function* measuring(shape: Shape): Generator<void> {
  const { position, paint, loose } = shape, radius = new Float32Array(ALONG * AROUND);
  let nose = -9, tail = 9;
  // One that is all wings, like a manta, has no trunk of its own: then the middle of its wings is that.
  let solid = 0;
  if (loose) for (let i = 0; i < position.length / 3; i++) if (loose[2 * i + 1]! < 0.5 && !loose[2 * i]) solid++;
  const isFlat = !!loose && solid < 0.06 * (position.length / 3), isBody = (i: number): boolean => (loose || paint[4 * i + 3]! > 127) && !(loose && (isFlat ? loose[2 * i + 1]! > 0.5 && (loose[2 * i + 1]! < 1.5 || loose[2 * i]! > 0.06) : loose[2 * i + 1]! > 0.5 || loose[2 * i]! > 0));
  // A veil that hangs on as a tail is no part of the skin, but the body goes on to its end.
  const isLong = (i: number): boolean => isBody(i) || (loose !== undefined && loose[2 * i + 1]! < 0.5);
  for (let i = 0; i < position.length / 3; i++) { if (isLong(i)) nose = Math.max(nose, position[3 * i]!), tail = Math.min(tail, position[3 * i]!); if (i % POINTS === 0) yield; }
  const long = nose - tail;
  for (let i = 0; i < position.length / 3; i++) {
    if (i % POINTS === 0) yield;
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
  // Of all points on the front that are about so far from the middle, how far behind the nose they lie.
  const edges = new Float32Array(EDGES), front: number[] = [];
  for (let i = 0; i < position.length / 3; i++) { const back = nose - position[3 * i]!; if (isBody(i) && back <= 0.42 * Math.min(1.2, long)) front.push(back, Math.hypot(position[3 * i + 1]!, position[3 * i + 2]!)); if (i % POINTS === 0) yield; }
  for (let e = 0; e < EDGES; e++) {
    let sum = 0, all = 0;
    for (let i = 0; i < front.length; i += 2) { const back = front[i]!, off = (front[i + 1]! - e / EDGES) / 0.022, much = Math.exp(-off * off); sum += much * back, all += much; }
    if (e % 8 === 0) yield;
    edges[e] = Math.max(e ? edges[e - 1]! : 0, all > 1e-3 ? sum / all : e ? edges[e - 1]! + 0.01 : 0);
  }
  let ball: Skin["ball"] = null;
  if (shape.puffs) {
    // Its trunk is nearly a ball already: it grows to all sides alike, and its tail hangs on behind.
    let ends = nose;
    for (let i = 0; i < position.length / 3; i++) if (isBody(i)) ends = Math.min(ends, position[3 * i]!);
    const longer = shape.puffs / (nose - ends) - 1, out = new Float32Array(ALONG);
    let most = 0;
    for (let j = 0; j < radius.length; j++) most = Math.max(most, radius[j]!);
    for (let i = 0; i < ALONG; i++) out[i] = ((0.5 * shape.puffs) / most - 1) * (radius.subarray(AROUND * i, AROUND * (i + 1)).reduce((a, b) => a + b, 0) / AROUND);
    ball = { longer, out, middle: out.indexOf(Math.max(...out)) / (ALONG - 1), small: most, large: 0.5 * shape.puffs };
  }
  known.set(shape, { long, nose, radius, edge, edges, lips: shape.lips ? [shape.lips[0], shape.lips[1]] : null, ball, opens: !!ball || !!shape.fans, mouth: shape.lips ? opening(shape.lips, nose, long, radius) : 0, rolls: !!shape.rolls, isFlat });
}
