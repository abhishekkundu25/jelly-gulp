import { clamp, ease, mix, noseX, noseY, smooth } from "../core.ts";
import type { Sea } from "../contract.ts";
import { solidsIn, type Solid } from "../seas/stands.ts";
import { FIT, quick } from "./numbers.ts";
import { parts } from "./tables.ts";
import type { Shoal, Swimmer, World } from "./world.ts";

/** You arrive in a new sea: so many widths around you are free of whoever is too large for your mouth, and they go there in about so many seconds. */
const FREE = { far: 3, takes: 0.6 } as const;

/** On the way to the next sea whatever they are at home in goes: they come out and swim on like all others. */
export function leaves({ creatures, you, random }: World, goes: (shoal: Shoal) => Shoal): void {
  for (const one of creatures) if (one.home) {
    const heading = one.x < you.x ? Math.PI : 0;
    Object.assign(one, { home: null, habit: undefined, isBehind: false, offX: 0, offY: 0, shoal: goes({ x: one.x, y: one.y, heading, toHeading: heading, speed: 0.6 * quick(one.width), next: 3 * random(), low: 1.2 * one.width, high: 1e9, scare: 0 }) });
  }
}
/**
 * What swells pushes the water aside, and that takes along whoever is too large for your mouth: so nobody lies before it when you are there, `by` wide, and for the
 * first second in the new sea all around you is free. Not the great fish that is in you.
 */
export function clears({ creatures, you }: World, giant: Swimmer | null, by: number, much: number, dt: number): void {
  for (const one of creatures) {
    if (one.heldBy || one.isLed || one === giant || one.width < FIT.food * by) continue;
    const dx = one.x - you.x, dy = one.y - you.y, far = Math.hypot(dx, dy) || 1e-6, goes = (Math.max(0, FREE.far * by + one.half * one.width - far) * much * ease(dt, FREE.takes)) / far;
    one.x += dx * goes, one.y = Math.max(one.y + dy * goes, 0.6 * one.width);
    if (one.shoal) one.shoal.x += dx * goes, one.shoal.y += dy * goes;
  }
}
/** What is solid in the next sea around where one comes, in the lengths of the old one, in which you are `by` wide then. */
export const awaits = (sea: Sea, x: number, by: number): Solid[] => solidsIn({ sea, place: 0, borders: [], tall: sea.places[0]!.tall }, x / by - 30, x / by + 30).map((one) => ({ ...one, x: one.x * by, under: one.under * by, room: one.room * by, long: one.long * by, thick: one.thick * by }));
/** While the picture goes back, `way` 0 to 1, all go to where there is room for them in the next sea: nobody is thrown out of a wall when that is there. */
export function drifts(world: World, giant: Swimmer | null, solids: readonly Solid[], by: number, way: number, dt: number): void {
  clears(world, giant, by, smooth(0, 0.5, way), dt);
  parts(solids, world.creatures, (one) => (one === giant || one.isLed ? null : one.width > FIT.food * by ? "large" : "food"), dt, mix(4, 0.3, smooth(0, 0.6, way)));
}

/** Everybody else hardly swims meanwhile. Who hangs about where a great fish is just going in is pressed aside with the water, or it would look out of your face for seconds. */
export function pressesAside({ creatures, truth }: World, great: Swimmer, dt: number): void {
  const cos = noseX(great), sin = noseY(great);
  for (const one of creatures) if (one !== great && !one.heldBy && !one.home && !one.isLed && one.width < great.width) {
    const dx = one.x - great.x, dy = one.y - great.y, along = clamp(dx * cos + dy * sin, -great.half * great.width, great.half * great.width), x = dx - along * cos, y = dy - along * sin, far = Math.hypot(x, y) || 1e-6, lacks = 0.55 * great.width + (0.35 + 0.65 * one.half) * one.width - far;
    if (lacks <= 0) continue;
    const by = Math.min(lacks * ease(dt, 0.45), 1.6 * dt);
    one.x += (x / far) * by, one.y = clamp(one.y + (y / far) * by, 0.6 * one.width, truth.tall - 0.6 * one.width);
    if (one.shoal) one.shoal.x += (x / far) * by, one.shoal.y += (y / far) * by;
  }
}
