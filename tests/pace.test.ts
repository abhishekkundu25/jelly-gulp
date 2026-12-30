import { expect, it } from "vitest";
import { dice } from "../src/core.ts";
import { pace } from "../src/picture/pace.ts";

type Gap = (share: number, time: number) => number;
/** Plays for so many seconds with pictures that take as long as told, on a screen that is sharp with 2 points for each one of the page. Gives each change of sharpness and when it came. */
function plays(quick: ReturnType<typeof pace>, seconds: number, gap: Gap, isCalm: (time: number) => boolean = () => true): readonly (readonly [time: number, share: number])[] {
  const told: [number, number][] = [];
  for (let time = 0; time < seconds; ) { const one = gap(quick.share, time); time += one; if (quick.took(one, isCalm(time), 2)) told.push([time, quick.share]); }
  return told;
}
/** Now and then one is late: such a part of them, more with more points. */
const some = (part: (share: number, time: number) => number, seed: number, rhythm = 1 / 60): Gap => { const random = dice(seed); return (share, time) => (random() < part(share, time) ? 2 : 1) * rhythm * (0.99 + 0.02 * random()); };
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

it("leaves a picture sharp that is late now and then", () => {
  for (const seed of SEEDS) expect(plays(pace(), 300, some(() => 0.01, seed)), `seed ${seed}`).toEqual([]);
});

it("is less sharp within some seconds on a phone that has a little too much to do, and no less than that takes", () => {
  // As the iPhone 15 was at 860 x 1442: one in ten late, and with a quarter fewer points hardly any.
  for (const seed of SEEDS) {
    const quick = pace(), told = plays(quick, 40, some((share) => (share > 0.95 ? 0.10 : 0.01), seed));
    expect(told[0]![0], `seed ${seed}`).toBeLessThan(8), expect(told.length).toBe(1), expect(quick.share).toBeCloseTo(0.87);
  }
});

it("goes step by step as a phone gets warmer, never below the least, and comes back no sooner than after a minute", () => {
  for (const seed of SEEDS) {
    const quick = pace(), warm = plays(quick, 120, some((share, time) => 0.12 * Math.max(0, share ** 2 - 0.9 + time / 200), seed));
    for (const [i, [, share]] of warm.entries()) expect(share / (warm[i - 1]?.[1] ?? 1), `seed ${seed}`).toBeCloseTo(0.87);
    expect(quick.share).toBeLessThan(0.8), expect(quick.share).toBeGreaterThanOrEqual(0.375);
    const share = quick.share, cool = plays(quick, 200, some(() => 0, seed));
    expect(cool[0]![0]).toBeGreaterThan(45), expect(cool[0]![1]).toBeGreaterThan(share);
  }
});

it("tries to be sharper once, and stays where it was when that is late again", () => {
  for (const seed of SEEDS) {
    const quick = pace(), told = plays(quick, 600, some((share) => (share > 0.95 ? 0.15 : 0), seed));
    expect(told.map(([, share]) => Number(share.toFixed(2))), `seed ${seed}`).toEqual([0.87, 1, 0.87]);
  }
});

it("is sharp again some minutes after something else has kept a computer busy", () => {
  for (const seed of SEEDS) {
    const quick = pace(), told = plays(quick, 320, some((_, time) => (time > 10 && time < 14 ? 0.4 : 0.005), seed));
    expect(told.length, `seed ${seed}`).toBeGreaterThan(0), expect(quick.share).toBe(1);
  }
});

it("stays sharp when fewer points do not help", () => {
  for (const seed of SEEDS) {
    const quick = pace(), told = plays(quick, 50, some(() => 0.3, seed));
    expect(told.length, `seed ${seed}`).toBeLessThanOrEqual(5), expect(quick.share).toBe(1);
  }
});

it("takes the rhythm of the screen for what it is", () => {
  const calm = (rhythm: number, seed = 3): Gap => some(() => 0, seed, rhythm);
  for (const rhythm of [1 / 48, 1 / 60, 1 / 75, 1 / 90, 1 / 120, 1 / 144]) expect(plays(pace(), 60, calm(rhythm)), `${Math.round(1 / rhythm)} a second`).toEqual([]);
  // One of 120 that shows only every second of them, now and then or always.
  for (const part of [0.2, 0.5, 0.9]) for (const seed of SEEDS) expect(plays(pace(), 60, some(() => part, seed, 1 / 120)), `${part}, seed ${seed}`).toEqual([]);
});

it("never takes a step while something great goes on", () => {
  for (const seed of SEEDS) {
    const quick = pace(), isCalm = (time: number): boolean => time % 20 > 6, told = plays(quick, 60, some((share) => 0.3 * share ** 2, seed), isCalm);
    expect(told.length, `seed ${seed}`).toBeGreaterThan(0);
    for (const [time] of told) expect(isCalm(time)).toBe(true);
  }
});

it("asks a phone once that shows a regular 30 a second, and leaves it sharp when it saves its battery", () => {
  const shares = (told: ReturnType<typeof plays>): number[] => told.map(([, share]) => Number(share.toFixed(2)));
  const always = pace(), told = plays(always, 900, some(() => 0.002, 3, 1 / 30));
  expect(shares(told)).toEqual([0.76, 1]), expect(told[0]![0]).toBeLessThan(6), expect(told[1]![0] - told[0]![0]).toBeLessThan(4);
  // From some moment on, back again, and once more.
  for (const seed of SEEDS) {
    const slow = some(() => 0.002, seed, 1 / 30), usual = some(() => 0.002, seed + 50);
    expect(shares(plays(pace(), 400, (share, time) => ((time > 20 && time < 100) || time > 200 ? slow : usual)(share, time))), `seed ${seed}`).toEqual([0.76, 1]);
  }
  // It saves its battery and has too much to do as well.
  const both = pace();
  plays(both, 120, some((share) => (share > 0.95 ? 0.2 : 0), 3, 1 / 30)), expect(both.share).toBeCloseTo(0.87);
});

it("is less sharp and quicker on a weak phone that shows a regular 30 a second", () => {
  // The chip takes so many milliseconds for a sharp picture, and the screen waits for its next beat.
  for (const cost of [20, 24, 28]) {
    const quick = pace(), gap: Gap = (share) => (cost * share ** 2 > 1000 / 60 ? 1 / 30 : 1 / 60), told = plays(quick, 900, gap);
    expect(told[0]![0], `${cost} ms`).toBeLessThan(6), expect(gap(quick.share, 0)).toBe(1 / 60);
    // It tries now and then whether it can be sharper, finds its limit, and stays below that.
    expect(told.filter(([time]) => time > 300)).toEqual([]);
  }
});

it("asks a phone only at a calm moment", () => {
  const quick = pace(), isCalm = (time: number): boolean => time % 20 > 9, told = plays(quick, 60, some(() => 0, 5, 1 / 30), isCalm);
  expect(told.length).toBe(2);
  for (const [time] of told) expect(isCalm(time)).toBe(true);
});
