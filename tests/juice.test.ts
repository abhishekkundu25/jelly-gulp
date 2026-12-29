import { expect, test } from "vitest";
import type { View } from "../src/contract.ts";
import { BURST, Juice, type Round } from "../src/water/juice.ts";

const view: View = { x: 900, y: 7, wide: 28, tall: 17.5 }, still = (_x: number, _y: number, out: [number, number]): void => void (out[0] = out[1] = 0);
const far = (juice: Juice): number => { const { count, place } = juice.spots(view); let most = 0; for (let i = 0; i < 4 * count; i += 4) most = Math.max(most, Math.hypot(place[i]!, place[i + 1]!)); return most; };

test("a burst flies apart, hangs in the water and is gone after some seconds", () => {
  const juice = new Juice();
  juice.burst({ x: 900, y: 7, width: 3, colours: [0, 1, 2], drops: BURST.greatest }, view);
  expect(juice.drops).toBe(BURST.greatest);
  const before = far(juice);
  for (let i = 0; i < 60; i++) juice.step(1 / 60, view, still);
  expect(far(juice)).toBeGreaterThan(1.3 * before), expect(juice.drops).toBeGreaterThan(0.9 * BURST.greatest);
  for (let i = 0; i < 360; i++) juice.step(1 / 60, view, still);
  expect(juice.drops).toBe(0);
});

test("whatever happens to it, its numbers stay whole and its room is enough", () => {
  const juice = new Juice(), wild = (x: number, y: number, out: [number, number]): void => void ((out[0] = 60 * Math.sin(9 * x)), (out[1] = 60 * Math.cos(7 * y)));
  let seen = view;
  for (let i = 0; i < 900; i++) {
    if (i % 25 === 0) juice.burst({ x: seen.x + (i % 7) - 3, y: seen.y, width: 0.4 + (i % 9), colours: [i % 6], drops: i % 50 ? BURST.usual : BURST.greatest, fast: 12 }, seen);
    if (i % 10 === 0) juice.jet(seen.x, seen.y, i, 1, 40, 0.3, 3, 20, seen);
    if (i % 310 === 300) juice.shrinks(10), (seen = { x: seen.x / 10, y: seen.y / 10, wide: seen.wide / 10, tall: seen.tall / 10 });
    seen = { ...seen, x: seen.x + 0.02 * seen.wide, ...(i % 200 === 0 && { wide: 1.8 * seen.wide, tall: 1.8 * seen.tall }) };
    const bodies: Round[] = [0, 1, 2].map((k) => ({ x: seen.x + k, y: seen.y, radius: 1, vx: 30, vy: 0, joined: k < 2 }));
    juice.step(i % 40 ? 1 / 60 : 0.05, seen, wild, bodies);
    const { count, place } = juice.spots(seen);
    expect(count).toBeLessThanOrEqual(1536);
    expect(place.subarray(0, 4 * count).every(Number.isFinite)).toBe(true);
  }
});
