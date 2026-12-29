import type { Colour, SeaLook } from "../contract.ts";
import { mix } from "../core.ts";

/** From a colour as it is seen to light. */
export const light = (colour: Colour): Colour => colour.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as unknown as Colour;

/** The uniforms that a sea has for all shaders. */
export const SEA_NUMBERS = ["uHigh", "uMiddle", "uLow", "uGround", "uLight", "uSweets", "uWeed", "uWeedBefore", "uSky", "uClouds", "uFizz", "uTerraces", "uBeams", "uRise", "uSparks", "uStorm", "uSnow", "uAurora", "uFloor", "uRainbow"] as const;
/** What they are in a sea, `part` of the way to the next one. */
export function numbersOf(look: SeaLook, to: SeaLook | undefined, part: number): Record<(typeof SEA_NUMBERS)[number], number | readonly number[]> {
  const of = (get: (look: SeaLook) => readonly Colour[]): number[] => { const all = get(look).flatMap(light); return to ? get(to).flatMap(light).map((v, i) => mix(all[i]!, v, part)) : all; }, much = (get: (look: SeaLook) => number): number => (to ? mix(get(look), get(to), part) : get(look));
  return {
    uHigh: of(({ water }) => [water[0]]), uMiddle: of(({ water }) => [water[1]]), uLow: of(({ water }) => [water[2]]), uGround: of(({ ground }) => [ground]), uLight: of(({ light }) => [light]),
    uSweets: of(({ hills }) => hills), uWeed: to ? look.weed.flatMap((dye, i) => dye.map((v, k) => mix(v, to.weed[i]![k]!, part))) : look.weed.flat(), uWeedBefore: look.weed.flat(), uSky: of(({ sky }) => sky), uClouds: of(({ clouds }) => clouds), uFizz: much(({ fizz }) => fizz), uTerraces: much(({ terraces }) => terraces), uBeams: much(({ beams }) => beams), uRise: much(({ rise = 1 }) => rise), uSparks: much(({ sparks = 0 }) => sparks), uStorm: much(({ storm = 0 }) => storm), uSnow: much(({ snow = 0 }) => snow), uAurora: much(({ aurora = 0 }) => aurora), uFloor: much(({ floor = 1 }) => floor), uRainbow: much(({ rainbow = 0 }) => rainbow),
  };
}
