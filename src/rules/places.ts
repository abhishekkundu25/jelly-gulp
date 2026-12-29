import { clamp } from "../core.ts";
import type { Creature, KindId, Place } from "../contract.ts";
import { PLACES } from "./numbers.ts";
import { fitOf, type Swimmer, type World } from "./world.ts";
import type { createCrowd } from "./crowd.ts";

export const hereOf = ({ truth }: Pick<World, "truth">): Place => truth.sea.places[truth.place]!;
/** You never get narrower than this just now. */
export const leastOf = (world: Pick<World, "truth">): number => hereOf(world).least;
/**
 * What somebody is to you. That goes by how large it is, and what fits you once fits you always: whom you fear here, and whoever hunted you before or was a great
 * fish, can be had from behind until it goes in whole. Whom you fear goes in whole only in the next place. Only those who never were a danger are toys when they
 * are about as large as you.
 */
export function fitTo(world: Pick<World, "truth" | "you">, kind: KindId, width: number, was: Creature["fit"]): Creature["fit"] {
  const fit = fitOf(width / world.you.like, was), { lives, fears } = hereOf(world), isFeared = fears === kind && world.truth.sea.places.length > 1;
  return (fit === "even" && (was === "sock" || isFeared || lives.some((one) => one.kind === kind && one.wasFeared))) || (fit === "food" && isFeared) ? "sock" : fit;
}

/** You grow out of one part of the sea into the next: without a cut, a word or another picture. What is in the picture stays, and all around it is the next place already. */
export function createPlaces(world: World, crowd: ReturnType<typeof createCrowd>, high: () => number) {
  const { truth } = world;
  /** How high the water stands here. On an upright page one sees twice as high, and there is to be water, too. */
  const tallOf = (place: Place): number => Math.max(place.tall, PLACES.sees * high() + PLACES.over);
  return {
    /** At the place for somebody so wide, with none before it to be seen. */
    begin(width: number): void {
      const { places } = truth.sea;
      truth.place = Math.max(0, places.findLastIndex(({ from }) => from <= width)), truth.borders = Array.from({ length: truth.place }, () => [1, -1] as const), truth.tall = tallOf(hereOf(world));
    },
    step(dt: number, isFree: boolean): void {
      const { you, creatures } = world, { view, sea: { places } } = truth;
      // The tide comes in or goes out, softly, and quickly only where nobody sees it.
      const to = tallOf(hereOf(world)), most = dt * PLACES.rises * (view.y + view.tall < Math.min(to, truth.tall) ? 5 : 1);
      truth.tall += clamp(to - truth.tall, -most, most);
      // What has gone out of the picture of an earlier place is gone: who turns back finds the next one there.
      const reach = 0.5 * view.wide + PLACES.beyond, isWider = ([from, to]: readonly [number, number]): boolean => from <= to && (from < view.x - reach || to > view.x + reach);
      if (truth.borders.some(isWider)) truth.borders = truth.borders.map((one) => (isWider(one) ? [Math.max(one[0], view.x - reach), Math.min(one[1], view.x + reach)] : one));
      const next = places[truth.place + 1];
      if (!next || !isFree || you.full < next.from) return;
      if (!world.leads("place")) return void (truth.waits += dt);
      truth.waits = 0;
      const of = hereOf(world).fears ?? "";
      truth.borders = [...truth.borders, [view.x - reach, view.x + reach]], truth.place++;
      you.full *= PLACES.grows, you.swell = PLACES.swells, world.rest = Math.max(world.rest, PLACES.rests), crowd.meets();
      // The first one is a treat: close by, and slower than usual. Who is in the picture already startles before.
      let treat: Swimmer | null = null, least = Infinity;
      for (const one of creatures) if (one.kind === of && !one.heldBy) {
        const far = Math.hypot(one.x - you.x, one.y - you.y);
        outgrow(one);
        if (one.shown > 0) one.shock = PLACES.startles, far < least && ((least = far), (treat = one));
      }
      world.told.push({ kind: "cross", to: truth.place, of, x: you.x, y: you.y });
      if (!treat) { const id = crowd.come("past", "ahead"); treat = creatures.find((one) => one.id === id) ?? null; }
      if (treat) treat.flees = PLACES.treat, treat.shock = Math.min(treat.shock, 0.6);
    },
  };
}
/** It does not hunt any more. */
function outgrow(one: Swimmer): void { one.hunts = false, one.isPast = true, one.flees = 0.6, one.prey = 0, one.eats = []; if (one.mood === "hunts" || one.mood === "winds" || one.mood === "rushes") one.mood = "swims", one.part = 0; }
