import type { Creature, KindId, Place } from "../contract.ts";
import { PLACES } from "./numbers.ts";
import { fitOf, type Swimmer, type World } from "./world.ts";
import type { createCrowd } from "./crowd.ts";

export const hereOf = ({ truth }: Pick<World, "truth">): Place => truth.sea.places[truth.place]!;
/** You never get narrower than this just now. */
export const leastOf = (world: Pick<World, "truth">): number => hereOf(world).least;
/** Whether that is a kind that you have feared in an earlier place. */
export const isPast = ({ truth: { sea, place } }: Pick<World, "truth">, kind: KindId): boolean => { for (let i = 0; i < place; i++) if (sea.places[i]!.fears === kind) return true; return false; };
/** What somebody is to you. That goes by how large it is, but for the one whom you fear in a place: it is no toy until you have outgrown it, and from then on it can always be had from behind. */
export function fitTo(world: Pick<World, "truth" | "you">, kind: KindId, width: number, was: Creature["fit"]): Creature["fit"] {
  const fit = fitOf(width / world.you.width, was);
  return fit === "large" || fit === "sock" ? fit : hereOf(world).fears === kind ? "sock" : fit === "even" && isPast(world, kind) ? "sock" : fit;
}

/** You grow out of one part of the sea into the next: without a cut, a word or another picture. What is in the picture stays, and all around it is the next place already. */
export function createPlaces(world: World, crowd: ReturnType<typeof createCrowd>) {
  const { truth } = world;
  return {
    /** At the place for somebody so wide, with none before it to be seen. */
    begin(width: number): void {
      const { places } = truth.sea;
      truth.place = Math.max(0, places.findLastIndex(({ from }) => from <= width)), truth.borders = Array.from({ length: truth.place }, () => [1, -1] as const), truth.tall = hereOf(world).tall;
    },
    step(dt: number, isFree: boolean): void {
      const { you, creatures } = world, { view, sea: { places } } = truth;
      // The tide comes in, quickly only where nobody sees it.
      truth.tall = Math.min(hereOf(world).tall, truth.tall + dt * PLACES.rises * (view.y + view.tall < truth.tall ? 5 : 1));
      // What has gone out of the picture of an earlier place is gone: who turns back finds the next one there.
      const reach = 0.5 * view.wide + PLACES.beyond, isWider = ([from, to]: readonly [number, number]): boolean => from <= to && (from < view.x - reach || to > view.x + reach);
      if (truth.borders.some(isWider)) truth.borders = truth.borders.map((one) => (isWider(one) ? [Math.max(one[0], view.x - reach), Math.min(one[1], view.x + reach)] : one));
      const next = places[truth.place + 1];
      if (!next || !isFree || you.full < next.from) return;
      const of = hereOf(world).fears ?? "";
      truth.borders = [...truth.borders, [view.x - reach, view.x + reach]], truth.place++;
      you.full *= PLACES.grows, you.swell = PLACES.swells, world.rest = Math.max(world.rest, PLACES.rests);
      let isThere = false;
      for (const one of creatures) if (one.kind === of && !one.heldBy) outgrow(one), isThere ||= one.shown > 0;
      world.told.push({ kind: "cross", to: truth.place, of, x: you.x, y: you.y });
      if (!isThere) crowd.come("past", "ahead");
    },
  };
}
/** It does not hunt any more. As soon as one sees it, it startles (mind.ts). */
export function outgrow(one: Swimmer): void { one.hunts = false, one.isPast = true, one.prey = 0; if (one.mood === "hunts" || one.mood === "winds" || one.mood === "rushes") one.mood = "swims", one.part = 0; }
