import { dice } from "../core.ts";
import type { Lives, Place, Sea } from "../contract.ts";
import { LANDS } from "./lands.ts";
import { BARE, SCALE } from "./place.ts";

/** Whoever has won is so large that all goes slowly from then on: what makes one so many times as wide makes one truly larger only to this power. */
export const SLOW = 0.07;
/** After the last level: an evening with nobody who hunts. */
export const evening = (seed: number): Sea => ({
  id: "evening", name: "Evening", seed, scale: { ...SCALE, slow: SLOW }, look: LANDS.evening, isOpen: true,
  places: [{ id: "evening", from: 0, least: 0.9, tall: 13, fears: "", shadow: "calf", rests: 1e9, calm: 1, feeds: 0, hunters: 0, lives: [], ground: BARE }],
  giant: { kind: "calf", name: "calf", way: "", width: 99 },
});
const hunterOf = ({ fears, lives }: Place): Lives => lives.find(({ kind }) => kind === fears)!;
/** Who may hunt anywhere: neither whoever needs the dark for its light, nor whoever is part of a fight. */
const isFree = ({ kind, habit }: Lives): boolean => habit !== "lures" && kind !== "arm";
/**
 * Then the levels come round, all but the first and the last, each lap in another order, and with others who hunt there: whom one knows from one sea one meets in
 * another. All these seas have one scale, so everybody fits everywhere.
 */
export function roundOf(seas: readonly ((seed: number) => Sea)[], lap: number, seed: number): Sea {
  const { length } = seas, turn = Math.floor(lap / length), order = [...seas.keys()], by = dice(seed + 97 * turn);
  for (let i = length - 1; i > 0; i--) { const j = Math.floor(by() * (i + 1)); [order[i], order[j]] = [order[j]!, order[i]!]; }
  const own = order[lap % length]!, sea = seas[own]!(seed + 7919 * lap + 13), all = seas.filter((_, i) => i !== own).map((one) => one(seed)), some = dice(seed + 7919 * lap + 5);
  const places = sea.places.map((place, i): Place => {
    const was = hunterOf(place), others = all.map((one) => one.places[Math.min(i, one.places.length - 1)]!).map(hunterOf).filter((one) => isFree(one) && !sea.places.some(({ lives }) => lives.some(({ kind }) => kind === one.kind)) && one.kind !== sea.giant.kind);
    // The dark keeps its false light.
    if (!isFree(was) || !others.length) return place;
    const now = others[Math.floor(some() * others.length)]!, food = place.lives.filter((one) => one !== was).map(({ kind }) => kind);
    return { ...place, fears: now.kind, lives: place.lives.map((one) => (one === was ? { ...now, eats: food.length ? food : now.eats } : one)) };
  });
  return { ...sea, places, scale: { ...sea.scale, slow: SLOW } };
}
