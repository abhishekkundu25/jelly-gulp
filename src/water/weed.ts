import type { Truth, Weed } from "../contract.ts";
import { clamp } from "../core.ts";
import { groundAt, grovesIn, lookIn, placeAt, STRETCH, tuftOf } from "../seas/ground.ts";

/** Never more blades than so many are worked out. */
const MOST = 160;
/** How hard a blade is to bend, below and at its tip, in swings a second, how soon it rests, and how it takes on the water around it. */
const STIFF = [0.85, 0.55] as const, RESTS = 0.42, TAKES = [2.6, 3.6] as const;
/** How far it makes way for whoever swims through, in seconds of their way. */
const PARTS = 13;

export interface Pusher { readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; readonly width: number }
type Blade = { -readonly [K in keyof Weed]: Weed[K] } & { goesMiddle: number; goesTip: number; seen: number };

/** Weed grows out of its place and the seed of the sea, so it is there again when one comes back. Each blade is two joints that the water bends. */
export function createWeeds(flow: (x: number, y: number, out: [number, number]) => void) {
  const stands = new Map<number, { readonly place: number; readonly blades: Blade[] }>(), shown: Blade[] = [], water: [number, number] = [0, 0];
  let seed = -1, round = 0;
  function grow(sea: Truth["sea"], place: number, stretch: number, isBed: boolean, isGrove: boolean): Blade[] {
    const tuft = tuftOf(sea, place, stretch), { random, x: middle } = tuft, many = isGrove ? 12 : isBed ? 9 : tuft.many, large = isBed || isGrove ? 1.15 : tuft.large, ground = isGrove ? { high: 1.9, near: 0.25 } : isBed ? { high: 0.9, near: 0.12 } : sea.places[place]!.ground, close = many > 7 ? 0.36 : 0.55;
    return Array.from({ length: many }, (_, i) => {
      const x = middle + close * (i - 0.5 * (many - 1)) + 0.4 * (random() - 0.5), high = 9.5 * ground.high * large * (0.55 + 0.6 * random());
      // Hardly any stands before the creatures, and only a low thin blade: one has to see oneself and one's food.
      if (random() < ground.near) return { x, y: groundAt(x) - 0.2, high: 0.34 * high, wide: 0.02 * high + 0.05, middle: 0, tip: 0, goesMiddle: 0, goesTip: 0, near: true, seed: random(), place, seen: 0 };
      return { x, y: groundAt(x) - 0.2, high, wide: 0.055 * high * (0.8 + 0.5 * random()) + 0.10, middle: 0, tip: 0, goesMiddle: 0, goesTip: 0, near: false, seed: random(), place, seen: 0 };
    });
  }
  return {
    shown: shown as readonly Weed[],
    step(dt: number, { sea, view, place: now, borders, giant: { bed } }: Truth, pushers: readonly Pusher[]): void {
      if (sea.seed !== seed) seed = sea.seed, stands.clear();
      shown.length = 0, round++;
      // So small that nobody would see them, or none of the ground is in the picture.
      if (view.tall > 130 || view.y - 0.5 * view.tall > 12) return;
      const from = Math.floor((view.x - 0.5 * view.wide - 4) / STRETCH), to = Math.ceil((view.x + 0.5 * view.wide + 4) / STRETCH);
      const groves = grovesIn({ sea, place: now, borders }, from * STRETCH, to * STRETCH);
      for (let n = from; n <= to; n++) {
        // Out of the picture another place may have come.
        const place = placeAt({ place: now, borders }, (n + 0.5) * STRETCH);
        // Around the bed of the great fish it is tall, whatever stands elsewhere: but for where a throne is its bed.
        const off = bed === undefined || lookIn(sea, sea.places.length - 1).stands?.some(({ kind }) => kind === "throne") ? 99 : Math.abs((n + 0.5) * STRETCH - bed), isBed = off > 0.6 * STRETCH && off < 2.4 * STRETCH, isGrove = !isBed && groves.some(({ x, half }) => Math.abs((n + 0.5) * STRETCH - x) < half), key = isBed ? -1 - place : isGrove ? 100 + place : place;
        let tuft = stands.get(n);
        if (tuft?.place !== key) stands.set(n, (tuft = { place: key, blades: grow(sea, place, n, isBed, isGrove) }));
        const { blades } = tuft;
        for (const one of blades) {
          if (shown.length >= MOST) return;
          one.seen = round, shown.push(one);
          for (const [k, part] of [0.52, 1].entries()) {
            const at = k ? one.tip : one.middle, x = one.x + at, y = one.y + part * one.high;
            flow(x, y, water);
            let push = TAKES[k]! * water[0];
            for (const { x: px, y: py, vx, vy, width } of pushers) {
              const dx = (x - px) / width, dy = (y - py) / (0.8 * width + 0.25 * one.high), far = dx * dx + dy * dy;
              if (far < 2.2) push += (dx >= 0 ? 1 : -1) * PARTS * Math.exp(-1.6 * far) * width * (0.5 + clamp(Math.hypot(vx, vy) / (3 * width))) + 1.4 * vx * Math.exp(-2 * far);
            }
            const w = 6.2832 * STIFF[k]! * clamp(1.5 - 0.06 * one.high, 0.7, 1.5), rest = k ? 1.9 * one.middle : 0.42 * one.tip, sways = 0.045 * one.high * Math.sin(0.9 * round * dt + 6.28 * one.seed + 0.5 * one.x) * (k ? 1.4 : 0.5);
            const goes = (k ? one.goesTip : one.goesMiddle) + (w * w * (rest * 0.55 + sways - at) + push) * dt, speed = goes * Math.exp(-dt / RESTS), most = (k ? 0.92 : 0.46) * one.high, next = clamp(at + speed * dt, -most, most);
            if (k) one.goesTip = speed, one.tip = next;
            else one.goesMiddle = speed, one.middle = next;
          }
        }
      }
      if (stands.size > 90) for (const n of stands.keys()) if (n < from - 20 || n > to + 20) stands.delete(n);
    },
  };
}
