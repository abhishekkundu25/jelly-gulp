// Two plain shapes, only to have something that swims.
import type { Shape } from "../contract.ts";
import { smooth } from "../core.ts";

/** A round skin along x, with so much half height and half depth at each place, from 0 at the tail to 1 at the nose, and two beads for eyes. */
function along(from: number, to: number, high: (at: number) => number, deep: (at: number) => number, eyes?: readonly [x: number, y: number, size: number]): Shape {
  const RINGS = 40, ROUND = 28, position: number[] = [], normal: number[] = [], paint: number[] = [], index: number[] = [];
  const point = (i: number, j: number): [number, number, number] => { const at = i / RINGS, a = (2 * Math.PI * j) / ROUND; return [from + (to - from) * at, high(at) * Math.sin(a), deep(at) * Math.cos(a)]; };
  for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= ROUND; j++) {
    const [ax, ay, az] = point(Math.max(0, i - 0.5), j), [bx, by, bz] = point(Math.min(RINGS, i + 0.5), j), [cx, cy, cz] = point(i, j - 0.5), [dx, dy, dz] = point(i, j + 0.5), u = [bx - ax, by - ay, bz - az], v = [dx - cx, dy - cy, dz - cz];
    let n = [v[1]! * u[2]! - v[2]! * u[1]!, v[2]! * u[0]! - v[0]! * u[2]!, v[0]! * u[1]! - v[1]! * u[0]!];
    const long = Math.hypot(...n);
    n = long > 1e-9 ? n.map((c) => c / long) : [i ? 1 : -1, 0, 0];
    position.push(...point(i, j)), normal.push(...n), paint.push(255, 255, 255, 255);
    if (i < RINGS && j < ROUND) { const a = i * (ROUND + 1) + j, b = a + ROUND + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  if (eyes) for (const side of [1, -1]) {
    const [x, y, size] = eyes, start = position.length / 3, z = side * deep((x - from) / (to - from)) * 0.86;
    for (let i = 0; i <= 10; i++) for (let j = 0; j <= 14; j++) {
      const a = (Math.PI * i) / 10, b = (2 * Math.PI * j) / 14, n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
      position.push(x + size * n[0]!, y + size * n[1]!, z + size * n[2]!), normal.push(...n), paint.push(30, 16, 24, 0);
      if (i < 10 && j < 14) { const k = start + i * 15 + j; index.push(k, k + 1, k + 15, k + 15, k + 1, k + 16); }
    }
  }
  return { position: new Float32Array(position), normal: new Float32Array(normal), paint: new Uint8Array(paint), index: new Uint32Array(index) };
}

export const fishShape = (): Shape => along(-1.35, 0.95, (at) => {
  const body = 0.5 * Math.sqrt(Math.max(0, 1 - ((at - 0.64) / 0.37) ** 2)), stalk = 0.10 * smooth(0.02, 0.25, at) * smooth(0.6, 0.3, at), tail = 0.46 * smooth(0.27, 0.03, at) * smooth(-0.005, 0.03, at);
  return Math.max(body, stalk, tail, 0.0005);
}, (at) => Math.max(0.36 * Math.sqrt(Math.max(0, 1 - ((at - 0.64) / 0.37) ** 2)), 0.05 * smooth(0, 0.12, at) * smooth(0.6, 0.3, at), 0.0005), [0.46, 0.13, 0.115]);
export const beanShape = (): Shape => along(-0.62, 0.62, (at) => 0.5 * Math.max(0.001, 1 - (2 * at - 1) ** 4) ** 0.6, (at) => 0.42 * Math.max(0.001, 1 - (2 * at - 1) ** 4) ** 0.6);
