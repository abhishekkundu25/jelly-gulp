import { expect, test } from "vitest";
import { clockOf } from "../src/body/clock.ts";
import { createBodies } from "../src/body/index.ts";
import { Juice } from "../src/body/juice.ts";
import { BODY_ROWS } from "../src/body/rows.ts";
import { skinOf } from "../src/body/skin.ts";
import type { Creature, GameEvent, Truth } from "../src/contract.ts";
import { bring, coming, shapeOf } from "../src/looks/shapes.ts";
import { tidePool } from "../src/seas/tide-pool.ts";
await bring(await coming());

const DT = 1 / 60;
type Open = { -readonly [K in keyof Creature]: Creature[K] };
const make = (id: number, kind: string, width: number, x: number): Open => ({ id, kind, x, y: 30, heading: 0, pitch: 0, roll: 1, width, speed: 0, bend: 0, colour: 1, fit: "even", mood: "swims", part: 0, heldBy: 0, held: 0, mouth: 0, seed: 0.4 });
/** Lets one body rest, lets something happen to it, and tells how it swings after: how high it stands from belly to back beside how it stood, in its widths, picture by picture. */
function rings(kind: string, width: number, happens: (one: Open, you: Open) => GameEvent, times = 1): number[] {
  const bodies = createBodies(), you = Object.assign(make(1, "you", kind === "you" ? width : 0.6 * width, 0), { pearls: 3, row: 0, rush: 0, safe: 0, sockOf: 0, sock: 0, dash: 0, breath: 0 }), one = kind === "you" ? you : make(2, kind, width, 5 * width), sea = tidePool(7), creatures = kind === "you" ? [] : [one];
  const truth = { phase: "running", depth: 0, since: 0, sea, place: 0, borders: [], tall: 115, you, creatures, inside: null, trail: [], giant: { id: 0, state: "far", since: 0, side: 1 }, view: { x: one.x, y: 30, wide: 30 * width, tall: 20 * width } } as unknown as Truth, { radius } = skinOf(shapeOf(kind));
  /** Where along it the body is highest. */
  const i = Array.from({ length: 32 }, (_, at) => at).reduce((most, at) => (radius[12 * at]! + radius[12 * at + 6]! > radius[12 * most]! + radius[12 * most + 6]! ? at : most), 0);
  const high = (): number => {
    const { rows } = bodies, first = 128 * BODY_ROWS * bodies.solved.get(one.id)!.row, at = (row: number, k: number): number => rows[first + 128 * row + 4 * i + k]!, taller = 1 + rows[first + 128 * 3 + 4 * 2 + 1]!;
    const reach = (k: number): number => { const r = radius[12 * i + k]! + at(4 + k, 0); return (taller * r * at(0, 3) * Math.abs(at(1, 1)) + (k ? -1 : 1) * at(4 + k, 2) * r * (1 + (r / 0.62) ** 4) ** -0.25) / width; };
    return reach(0) + reach(6);
  };
  let rest = 0;
  const all: number[] = [];
  for (let n = 0; n < 240; n++) bodies.step(DT, truth, []), n >= 180 && (rest += high() / 60);
  for (let n = 0; n < 60 * 5; n++) bodies.step(DT, truth, n % 6 || n >= 6 * times ? [] : [happens(one, you)]), all.push(high() - rest);
  return all;
}
/** The tops and bottoms of it that are at least 0.015 widths, and seconds between them. */
function swings(all: readonly number[]): { most: number; often: number; count: number } {
  const most = Math.max(...all.map(Math.abs)), tops: [number, number][] = [];
  for (let i = 1; i < all.length - 1; i++) if (Math.abs(all[i]!) > 0.015 && (all[i]! - all[i - 1]!) * (all[i + 1]! - all[i]!) <= 0) { const last = tops.at(-1); if (last && Math.sign(all[last[0]]!) === Math.sign(all[i]!)) { if (Math.abs(all[i]!) > Math.abs(last[1])) last[0] = i, last[1] = all[i]!; } else tops.push([i, all[i]!]); }
  return { most, often: tops.length > 1 ? (tops.length - 1) / 2 / ((tops.at(-1)![0] - tops[0]![0]) * DT) : 0, count: tops.length / 2 };
}
const gulps = (one: Open, _: Open, wide = 0.8): GameEvent => ({ kind: "gulp", id: 9, of: "bean", colour: 2, x: one.x + 0.6 * one.width, y: one.y, width: wide * one.width, row: 0, weight: 0.6, isFeast: false });
const bumps = (one: Open, you: Open): GameEvent => ({ kind: "bump", id: one.id, x: one.x + 0.1 * one.width, y: one.y + 0.5 * one.width, speed: 5 * you.width });

test("a usual meal does not press all of you, nor do many quickly, only a great one does", () => {
  const meal = (one: Open, you: Open): GameEvent => gulps(one, you, 0.4), usual = swings(rings("you", 2, meal)).most, great = swings(rings("you", 2, gulps)).most, many = swings(rings("you", 2, meal, 6)).most;
  expect(usual).toBeLessThan(0.5 * great), expect(usual).toBeLessThan(0.1), expect(many, "six, ten a second").toBeLessThan(1.4 * usual);
});
for (const [kind, width, happens, what] of [["you", 1, gulps, "a great gulp"], ["you", 5, gulps, "a great gulp"], ["gummy", 3, bumps, "a bump"], ["shark", 5, bumps, "a bump"], ["whale", 10, bumps, "a bump"]] as const)
  test(`${kind}, ${width} wide, swings by its clock after ${what}, two or three times`, () => {
    const { most, often, count } = swings(rings(kind, width, happens)), clock = clockOf(width);
    expect(most).toBeGreaterThan(0.04), expect(often).toBeGreaterThan(0.65 * clock), expect(often).toBeLessThan(1.35 * clock), expect(count).toBeGreaterThanOrEqual(1.5), expect(count).toBeLessThanOrEqual(3.5);
  });
test("a step of no time, back in time or of no number does nothing to the juice, and a place that is no number still shows", () => {
  const bodies = createBodies(), juice = bodies.juice as Juice, you = Object.assign(make(1, "you", 1, 0), { pearls: 3, row: 0, rush: 0, safe: 0, sockOf: 0, sock: 0, dash: 0, breath: 0 }), sea = tidePool(1), code = juice["code"], own = [1, 0.6, 0.2] as const;
  const truth = { phase: "running", sea, place: 0, borders: [], tall: 115, you, creatures: [], inside: null, trail: [], giant: { id: 0, state: "far", since: 0, side: 1 }, view: { x: 0, y: 30, wide: 30, tall: 20 } } as unknown as Truth, feels = juice.feels.bind(juice);
  let body: Parameters<typeof feels>[0] | undefined;
  juice.feels = (one, dt, dye) => (body = one, feels(one, dt, dye));
  for (let i = 0; i < 60; i++) you.x += 0.05 * Math.sin(0.2 * i), bodies.step(DT, truth, []);
  // With air in it: that is where it once stopped.
  juice.pop(0.6, 0, 0.5, own), feels(body!, DT, own);
  const state = (): string => JSON.stringify([Object.entries(juice).filter(([, v]) => typeof v === "number" || typeof v === "boolean"), juice.up, juice.front]), memory = (): Uint8Array => new Uint8Array(code.memory.buffer).slice(), was = state(), kept = memory();
  for (const dt of [0, -0, -DT, -Infinity, NaN]) feels(body!, dt, own), code.juice_step(dt, 1), expect(state(), `${dt}`).toBe(was), expect(Buffer.compare(memory(), kept), `${dt}`).toBe(0);
  feels(body!, DT, own), expect(Buffer.compare(memory(), kept)).not.toBe(0), expect(juice["forces"].every(Number.isFinite)).toBe(true);
  // Without air nothing stops, but the fault is to be seen.
  juice.bubbles.fill(0), feels(Object.create(body!, { place: { value: () => [NaN, NaN, 0] } }), DT, own), expect(juice["forces"][0]).toBeNaN();
});
