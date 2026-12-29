import type { Lives, Place, Scale, Sea, SeaLook } from "../contract.ts";
import { great } from "./great.ts";

/** From the second sea on each has the same scale: the picture is 11 units high, and you grow 1.95 times. */
export const SCALE: Scale = { start: 0.09, end: 0.1674, grows: 1.95 };
/** Nothing stands here but what its look names. */
export const BARE = { weed: 0, blades: 2, high: 0.5, near: 0, stones: 0, rocks: 0, pairs: 0, corals: 0 } as const;
type More = Partial<Place>;
/**
 * Two places, as almost all seas have them: in the first one somebody hunts you who is food in the second, and there somebody who stays larger than you.
 * What is not said is as usual.
 */
export const pair = (first: More & Pick<Place, "id" | "lives" | "fears">, second: More & Pick<Place, "id" | "lives" | "fears">, shadow: string): readonly Place[] => [
  { from: 0, least: 0.9, tall: 24, shadow, rests: 40, hunters: 1, calm: 0.9, feeds: 0.47, ground: BARE, ...first },
  { from: 1.35, least: 1.35, tall: 34, shadow, rests: 60, hunters: 1, meets: 16, calm: 1.6, feeds: 0.6, ground: BARE, ...second },
];
/** The hunter of a first place, hardly larger than you, that makes itself large, and the great one of a second place. */
export const first = (kind: string, eats: readonly string[], more: Partial<Lives> = {}): Lives => ({ kind, sizes: [1.07, 1.12], shoal: [1, 1], often: 2, hunts: true, habit: "lurks", eats, blows: 1.5, half: 1.0, later: { shoal: [2, 3] }, ...more });
export const second = (kind: string, eats: readonly string[], more: Partial<Lives> = {}): Lives => ({ kind, sizes: [2.4, 2.5], shoal: [1, 1], often: 2, hunts: true, habit: "patrols", eats, half: 1.6, ...more });
/** Everyday food. */
export const food = (kind: string, size: number, shoal: readonly [number, number], more: Partial<Lives> = {}): Lives => ({ kind, sizes: [0.95 * size, 1.05 * size], shoal, often: 3, flees: 0.4, habit: "schools", ...more });
export const sea = (id: string, name: string, places: readonly Place[], fish: Omit<Sea["giant"], "width" | "way"> & { readonly way?: string }, look: SeaLook, more: Partial<Sea> = {}) => (seed: number): Sea => ({ id, name, seed, places, scale: SCALE, giant: { way: "From behind", width: great(SCALE), ...fish }, look, ...more });
