import type { Sea, Spring } from "../contract.ts";
import { clamp, smooth } from "../core.ts";
import { lookIn } from "../seas/ground.ts";
import { bedOf } from "../seas/stands.ts";
import { HALF } from "./numbers.ts";

/** Lengths in your widths, seconds. */
export const SPRINGS = {
  /** How wide they are for whoever is 1 wide, and how that grows with you. */
  wide: [2.4, 1.6], grows: 0.7,
  /** How fast the water rises in a column and in a jet. */
  column: 6.5, jet: 25,
  /** How soon that takes one along, and draws one to its middle. */
  takes: [0.22, 0.07], draws: 1.6,
  /** At the very top it spreads like a fountain: whoever does not leap out is carried off to the side so fast, or one would hang there. */
  spreads: 5, top: 1.5,
  /** A jet rests, gathers and blows. */
  rests: 2.3, gathers: 0.9, blows: 1.1,
  /** So far beyond nose and tail of whoever sleeps in a bed none rises: it would push you away from there. */
  free: 4,
} as const;
const some = (n: number): number => { const v = Math.sin(91.7 * n + 7.3) * 43758.5; return v - Math.floor(v); };

const beds = new WeakMap<Sea, Map<number, boolean>>();
/** Whether the bed of the great fish is near there. */
function isAtBed(sea: Sea, c: number, x: number): boolean {
  const known = beds.get(sea) ?? new Map<number, boolean>(), { half = HALF, width } = sea.giant, far = half * width + SPRINGS.free;
  beds.set(sea, known);
  if (!known.has(c)) known.set(c, (bedOf(lookIn(sea, sea.places.length - 1), x - far, 1)?.x ?? Infinity) < x + far);
  return known.get(c)!;
}
/** All springs of a sea between two places. They come out of their place and the time alone, so they are there again when one comes back. */
export function springsOf(sea: Sea, from: number, to: number, time: number, width: number): Spring[] {
  const { seed, springs } = sea;
  const all: Spring[] = [];
  if (!springs) return all;
  const { apart, jets } = springs, { wide, grows, rests, gathers, blows } = SPRINGS;
  for (let c = Math.floor(from / apart); c <= to / apart; c++) {
    const own = c + 0.37 * seed, x = (c + 0.2 + 0.6 * some(own)) * apart, isJet = some(own + 0.31) < jets, size = (wide[0] + wide[1] * some(own + 0.57)) * width ** grows;
    if (isAtBed(sea, c, x)) continue;
    if (!isJet) { all.push({ x, wide: size, isJet, blows: 1, gathers: 0 }); continue; }
    const turn = (time + 9 * some(own + 0.83)) % (rests + gathers + blows), left = turn - rests - gathers;
    all.push({ x, wide: 0.8 * size, isJet, gathers: left < 0 ? clamp((turn - rests) / gathers) : 0, blows: left < 0 ? 0 : smooth(0, 0.16, left) * smooth(blows, blows - 0.45, left) });
  }
  return all;
}

type Rides = { x: number; y: number; vx: number; vy: number; readonly width: number };
/** Whoever swims in one is taken along. Not above the water. */
export function ride(one: Rides, springs: readonly Spring[], tall: number, dt: number): void {
  if (one.y > tall) return;
  for (const { x, wide, isJet, blows } of springs) {
    const off = (one.x - x) / (0.5 * wide + 0.25 * one.width), much = blows * smooth(1.25, 0.55, Math.abs(off));
    if (much <= 0) continue;
    const { column, jet, takes, draws, spreads, top } = SPRINGS, over = one.vy < 3.4 * one.width ? smooth(tall - top * one.width, tall - 0.3 * one.width, one.y) : 0, rises = (isJet ? jet : column) * one.width * much * (1 - over);
    if (over > 0) { const side = Math.sign(off) || 1; one.vx += (side * spreads * one.width - one.vx) * (1 - Math.exp((-dt * over) / 0.18)); }
    if (rises > one.vy) one.vy += (rises - one.vy) * (1 - Math.exp((-dt * much) / takes[isJet ? 1 : 0]));
    one.vx -= off * draws * one.width * much * (1 - over) * dt * 6;
  }
}
