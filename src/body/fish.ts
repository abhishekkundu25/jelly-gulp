import type { Shape } from "../contract.ts";
import { clamp, mix, smooth } from "../core.ts";

// A fish whose skin is made for bending: evenly spread rings where it bends most, fins that are thin leaves with their roots in the body.

interface Outline {
  /** From nose to tail, in widths, and how much of that lies before its middle. */
  readonly long: number;
  readonly nose: number;
  /** Half its height above and below, and half its thickness, at a part `s` of its length from the nose. */
  above(s: number): number;
  below(s: number): number;
  aside(s: number): number;
  /** How far the tail fin draws back in its middle, and where it begins, as a part of the length. */
  readonly fork: number;
  readonly tail: number;
}

/** A round, friendly fish: a large head, a full belly, a slim waist, and a soft fan for a tail. */
const FISH: Outline = {
  long: 2.35, nose: 0.92, fork: 0.12, tail: 0.74,
  above: (s) => body(s, 0.50, 0.075) + fan(s, 0.40),
  below: (s) => body(s, 0.50, 0.075) * (1 + 0.06 * Math.sin(Math.PI * clamp(s / 0.7))) + fan(s, 0.40),
  aside: (s) => body(s, 0.42, 0.085) * (1 - 0.72 * smooth(0.70, 0.86, s)),
};
/** From the round nose over the widest place at a third to the waist. */
function body(s: number, wide: number, waist: number): number {
  const t = clamp(s / 0.76), nose = Math.sqrt(clamp(1 - (1 - clamp(t / 0.42)) ** 2)), back = 0.5 + 0.5 * Math.cos(Math.PI * clamp((t - 0.42) / 0.58));
  const full = t < 0.42 ? wide * nose ** 0.92 : mix(waist, wide, back ** 0.92);
  return full * (s > 0.76 ? 1 - 0.55 * smooth(0.76, 1, s) : 1);
}
function fan(s: number, wide: number): number {
  const t = clamp((s - 0.72) / 0.28);
  return wide * smooth(0, 0.85, t) ** 1.1 * Math.sqrt(clamp((1 - t) / 0.16));
}

/** Makes the skin of an outline, with a fin on its back and one on each side. */
function skinOf(outline: Outline, rows = 84, round = 56): Shape {
  const { long, fork, tail } = outline, position: number[] = [], fin: number[] = [], paint: number[] = [], index: number[] = [];
  const place = (s: number, turn: number): [number, number, number] => {
    const y = Math.cos(turn), z = Math.sin(turn), high = y > 0 ? outline.above(s) : outline.below(s);
    // Flat where it is a fan: a little fuller than an ellipse, so that its edge is round.
    const flat = smooth(tail - 0.04, tail + 0.12, s), x = s * long - fork * smooth(0.82, 1, s) * (1 - y * y) ** 2;
    return [x, high * y, outline.aside(s) * z * (1 - 0.25 * flat * y * y)];
  };
  for (let r = 0; r <= rows; r++) for (let i = 0; i <= round; i++) {
    // Rows close together at both ends, where it is round.
    const t = r / rows, s = 0.5 - 0.5 * Math.cos(Math.PI * t) + 0.02 * Math.sin(2 * Math.PI * t);
    position.push(...place(clamp(s, 0.0004, 0.9996), (2 * Math.PI * i) / round)), fin.push(smooth(tail - 0.02, 1, s), 0), paint.push(255, 255, 255, 255);
    if (r < rows && i < round) { const a = r * (round + 1) + i, b = a + round + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  // The fins: leaves of jelly that sit in the body with their roots.
  const leaf = (which: number, root: readonly [number, number, number], out: readonly [number, number, number], back: number, high: number, wide: number, thick: number): void => {
    const first = position.length / 3, m = 18, n = 20, size = Math.hypot(...out), o = out.map((v) => v / size), flat = [0 * o[2]! - 0 * o[1]!, -o[2]!, o[1]!];
    for (let r = 0; r <= m; r++) for (let i = 0; i <= n; i++) {
      const u = 0.5 - 0.5 * Math.cos((Math.PI * r) / m), way = (2 * Math.PI * i) / n, half = wide * Math.sin(Math.PI * clamp(0.16 + 0.84 * u)) ** 0.62 * (1 - 0.25 * u), along = half * Math.cos(way) + back * u * u, t = thick * Math.sin(Math.PI * clamp(0.1 + 0.9 * u)) ** 0.5 * Math.sin(way);
      position.push(root[0] + along, root[1] + o[1]! * high * u + flat[1]! * t, root[2] + o[2]! * high * u + flat[2]! * t), fin.push(u, which), paint.push(255, 255, 255, 255);
      if (r < m && i < n) { const a = first + r * (n + 1) + i, b = a + n + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
    }
  };
  leaf(1, [0.42 * long, 0.34, 0], [0, 1, 0], 0.34, 0.42, 0.34, 0.055);
  for (const side of [1, -1]) leaf(2, [0.36 * long, -0.12, 0.33 * side], [0, -0.55, 0.85 * side], 0.30, 0.44, 0.17, 0.04);
  const points = Float32Array.from(position), corners = Uint32Array.from(index), normal = normals(points, corners, (rows + 1) * (round + 1), round);
  // Its head shall look to the right: until here all was told from the nose backwards.
  for (let i = 0; i < points.length; i += 3) points[i] = outline.nose - points[i]!, normal[i]! *= -1;
  for (let i = 0; i < corners.length; i += 3) { const a = corners[i + 1]!; corners[i + 1] = corners[i + 2]!, corners[i + 2] = a; }
  // Two glossy beads.
  const at = [...points], out = [...normal], all = [...corners], size = 0.115;
  for (const side of [1, -1]) {
    const first = at.length / 3;
    for (let r = 0; r <= 12; r++) for (let i = 0; i <= 18; i++) {
      const a = (Math.PI * r) / 12, b = (2 * Math.PI * i) / 18, n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
      at.push(outline.nose - 0.175 * long + size * n[0]!, 0.10 + size * n[1]!, 0.335 * side + size * n[2]!), out.push(...n), fin.push(size, 3), paint.push(30, 16, 24, 0);
      if (r < 12 && i < 18) { const k = first + 19 * r + i; all.push(k, k + 1, k + 19, k + 19, k + 1, k + 20); }
    }
  }
  return { position: Float32Array.from(at), normal: Float32Array.from(out), paint: Uint8Array.from(paint), index: Uint32Array.from(all), loose: Float32Array.from(fin) };
}
export const softFish = (): Shape => skinOf(FISH);

/** Each corner looks where its triangles do. The seam of the body, and its two ends, are one place each. */
function normals(position: Float32Array, index: Uint32Array, body: number, round: number): Float32Array {
  const normal = new Float32Array(position.length), wide = round + 1;
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [3 * index[i]!, 3 * index[i + 1]!, 3 * index[i + 2]!], u = [0, 1, 2].map((k) => position[b + k]! - position[a + k]!), v = [0, 1, 2].map((k) => position[c + k]! - position[a + k]!);
    const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    for (const at of [a, b, c]) for (let k = 0; k < 3; k++) normal[at + k]! += n[k]!;
  }
  for (let first = 0; first < body; first += wide) for (let k = 0; k < 3; k++) { const a = 3 * first + k, b = a + 3 * round, sum = normal[a]! + normal[b]!; normal[a] = normal[b] = sum; }
  for (const first of [0, body - wide]) for (let i = 0; i < wide; i++) normal.set([first ? 1 : -1, 0, 0], 3 * (first + i));
  for (let i = 0; i < normal.length; i += 3) { const long = Math.hypot(normal[i]!, normal[i + 1]!, normal[i + 2]!) || 1; for (let k = 0; k < 3; k++) normal[i + k]! /= long; }
  return normal;
}
