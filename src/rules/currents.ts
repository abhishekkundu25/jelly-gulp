import type { Current, GameEvent, Sea, Song, Truth } from "../contract.ts";
import { clamp, ease, smooth } from "../core.ts";
import { lookIn } from "../seas/ground.ts";
import { bedOf } from "../seas/stands.ts";
import { quick } from "./numbers.ts";
import { SWIM } from "./swim.ts";
import type { World } from "./world.ts";

/** Lengths in units, a picture is 11 high; seconds. */
export const CURRENTS = {
  /** So far apart they lie one over the other, so long is a stretch of the sea that has one of each, and so much of that it fills. */
  apart: 12, cell: 96, fills: [0.62, 0.86],
  /** How wide they are, how far they swing up and down, and over what length. */
  wide: [3.2, 4.6], high: [0.8, 2.2], long: [8, 14],
  /** In its middle it goes so many times as fast as you swim. Less than 1: whoever swims against it still gets on. */
  fast: 0.85,
  /** It begins and ends softly over so much, and there it goes to where it leads. */
  ends: 14, leads: 0.45,
  /** So far before the whale the one to it ends, and from so far away it goes there. */
  before: 7, from: 420,
  /** How much of it the others feel: those as small as food all, and who is larger than you hardly any. That is why one can get away in it. */
  others: 0.9, large: 0.2,
} as const;
export const SONG = { /** About so often, up to so much later, and how long a ring is to be seen and how fast it spreads. */ each: 19, late: 6, lasts: 13, spreads: 15 } as const;

const some = (n: number): number => { const v = Math.sin(127.1 * n + 11.7) * 43758.5; return v - Math.floor(v); }, of = ([low, high]: readonly [number, number], part: number): number => low + (high - low) * part;

/** Where the great fish of a sea is at home, seen from a place: at its bed, and in a sea without beds at a place of its own in each long stretch. */
export function homeOf(sea: Sea, x: number): readonly [x: number, y: number] {
  const look = lookIn(sea, sea.places.length - 1), high = 0.42 * sea.places.at(-1)!.tall, beds = [bedOf(look, x, 1), bedOf(look, x, -1)].filter((one) => one !== null), near = beds.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  if (near) return [near.x, Math.max(near.y + 4, 6)];
  const each = 260, c = Math.floor(x / each);
  return [(c + 0.3 + 0.4 * some(c + 0.61 * sea.seed)) * each, high];
}
/** How high the middle of a current is at a place, and how it goes up or down there. */
export function lineAt(one: Current, x: number): readonly [y: number, slope: number] { return [middleOf(one, x), (middleOf(one, x + 0.05) - middleOf(one, x - 0.05)) / 0.1]; }
function middleOf({ y, high, long, phase, from, to, way, ends }: Current, x: number): number {
  const line = y + high * Math.sin(x / long + phase);
  return line + (ends - line) * smooth(3 * CURRENTS.ends, 0.3 * CURRENTS.ends, way > 0 ? to - x : x - from);
}
/** All currents between two places. They come out of the seed and the place alone. `home` is where the great fish is. */
export function currentsOf(sea: Sea, from: number, to: number, tall: number, home: readonly [number, number]): Current[] {
  const all: Current[] = [], { apart, cell, fills, wide, high, long, leads, before, from: far } = CURRENTS;
  if (!sea.currents) return all;
  const lanes = Math.max(1, Math.floor((tall - 5) / apart));
  for (let c = Math.floor(from / cell); c <= to / cell; c++) for (let lane = 0; lane < lanes; lane++) {
    const own = 31 * c + 7.3 * lane + 0.59 * sea.seed, reach = cell * of(fills, some(own)), begins = c * cell + (cell - reach) * some(own + 0.2), swing = of(high, some(own + 0.3)), y = 4.2 + swing + lane * apart + 0.35 * apart * some(own + 0.4);
    all.push({ id: 100 * c + lane, from: begins, to: begins + reach, y, high: swing, long: of(long, some(own + 0.5)), phase: 6.283 * some(own + 0.6), wide: of(wide, some(own + 0.7)), way: (lane + (some(0.59 * sea.seed) < 0.5 ? 1 : 0)) % 2 ? 1 : -1, ends: y, leads: some(own + 0.8) < leads ? "food" : null });
  }
  // One from each side always goes to the whale.
  const [homeX, homeY] = home, y = clamp(homeY + 9, 7, tall - 6);
  for (const way of [1, -1] as const) { const one: Current = { id: way, from: way > 0 ? homeX - far : homeX + before, to: way > 0 ? homeX - before : homeX + far, y, high: 1.8, long: 13, phase: 1 + way, wide: 5, way, ends: homeY, leads: "giant" }; if (one.to > from && one.from < to) all.push(one); }
  // Where one lies in the way of that to the whale it is not there.
  return all.filter((one) => one.leads === "giant" || Math.abs(one.y - y) > 0.62 * apart || one.to < homeX - far || one.from > homeX + far);
}
/** How strongly it runs at a place, 0 beside it to 1 in its middle. */
export function runsAt(one: Current, x: number, y: number, room = 0): number {
  if (x < one.from || x > one.to) return 0;
  const { ends } = CURRENTS, off = Math.abs(y - lineAt(one, x)[0]) / (0.5 * one.wide + room);
  return off >= 1 ? 0 : (1 - off * off) ** 1.5 * smooth(0, 0.5 * ends, x - one.from) * smooth(0, 0.5 * ends, one.to - x);
}
const drift: [number, number] = [0, 0];
/** Where the water goes at a place, in units a second for somebody so wide, all currents together. */
export function driftAt(all: readonly Current[], x: number, y: number, width: number, out: [number, number] = drift): number {
  let most = 0;
  out[0] = out[1] = 0;
  for (const one of all) {
    const much = runsAt(one, x, y, 0.2 * width);
    if (much <= 0) continue;
    const slope = lineAt(one, x)[1], fast = (CURRENTS.fast * SWIM.fast * quick(width) * much * one.way) / Math.hypot(1, slope);
    out[0] += fast, out[1] += fast * slope, most = Math.max(most, much);
  }
  return most;
}
/** Takes somebody along. It is the water that moves: one swims in it as always, so there is a way out to every side. Gives how strongly, 0 to 1. */
export function carry(one: { x: number; y: number; readonly width: number }, all: readonly Current[], dt: number, share = 1): number {
  const much = driftAt(all, one.x, one.y, one.width);
  if (much) one.x += drift[0] * share * dt, one.y += drift[1] * share * dt;
  return much;
}
/** How much of it somebody else feels who is so many times as wide as you. */
export const feels = (ratio: number): number => CURRENTS.large + (CURRENTS.others - CURRENTS.large) * smooth(1.5, 0.9, ratio);

/** When the so many-th song of a sea begins. */
const beginsAt = (seed: number, n: number): number => SONG.each * (n + 0.35) + SONG.late * some(n + 0.37 * seed);
/** The songs that are on their way just now, out of the time alone: where from, and how long ago. */
export function songsAt(sea: Sea, time: number, [x, y]: readonly [number, number]): Song[] {
  const all: Song[] = [];
  if (!sea.currents) return all;
  for (let n = Math.floor((time - SONG.lasts) / SONG.each) - 1; n <= time / SONG.each; n++) { const since = time - beginsAt(sea.seed, n); if (n >= 0 && since >= 0 && since < SONG.lasts) all.push({ x, y, since }); }
  return all;
}
/** Whether one has begun between two times. */
export const beginsBetween = (sea: Sea, was: number, now: number): boolean => { for (let n = Math.max(0, Math.floor(was / SONG.each) - 1); n <= now / SONG.each; n++) { const at = beginsAt(sea.seed, n); if (at > was && at <= now) return true; } return false; };
/** All of it for one step of the truth. A song that is on its way keeps the place where it began. */
export function watersOf(truth: Pick<Truth, "sea" | "view" | "tall" | "time" | "giant" | "creatures" | "songs">): Pick<Truth, "currents" | "songs"> {
  const { sea, view, tall, time, giant, creatures } = truth;
  if (!sea.currents) return { currents: undefined, songs: undefined };
  const body = giant.state === "rests" ? creatures.find(({ id }) => id === giant.id) : undefined, home = body ? [body.x, body.y] as const : homeOf(sea, view.x);
  return { currents: currentsOf(sea, view.x - 1.2 * view.wide, view.x + 1.2 * view.wide, tall, home), songs: songsAt(sea, time, home).map((one) => { const old = truth.songs?.find(({ since }) => one.since >= since && one.since - since < 0.5); return old ? { ...one, x: old.x, y: old.y } : one; }) };
}

/** What one hears of them. */
export function createWaters({ truth }: World, tell: (event: GameEvent) => void) {
  let isCarried = false, sung = 0;
  return {
    /** How strongly a current has you, softly, and when that begins and ends. */
    rides(much: number, dt: number): void {
      const { you } = truth, carried = (truth.carried ?? 0) + (much - (truth.carried ?? 0)) * ease(dt, 0.12);
      truth.carried = carried;
      if (isCarried ? carried < 0.2 : carried > 0.45) isCarried = !isCarried, tell({ kind: "ride", state: isCarried ? "begins" : "ends", x: you.x, y: you.y });
    },
    /** The great fish of a sea with currents sings now and then. */
    sings(): void {
      const { songs, sea, time } = truth;
      if (truth.phase === "running" && songs?.length && time > sung && beginsBetween(sea, sung, time)) { const newest = songs.reduce((a, b) => (b.since < a.since ? b : a)); tell({ kind: "song", x: newest.x, y: newest.y }); }
      sung = time;
    },
  };
}
