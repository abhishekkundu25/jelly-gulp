import type { Current } from "../contract.ts";

/** How a current winds: so much of an angle for each unit along it. The same in sea.frag.glsl. */
const WINDS = 0.11;
/** How high the middle of a current lies at a place, where the water stands `tall`. */
export const middleOf = ({ at, lift }: Current, x: number, tall: number): number => at * tall + lift * Math.sin(WINDS * x + 7 * at);
/** Where the water carries whoever is at a place, in units a second: quickest in the middle of a current, and along its bends. */
export function currentAt(currents: readonly Current[] | undefined, x: number, y: number, tall: number, out: [number, number]): [number, number] {
  out[0] = out[1] = 0;
  for (const one of currents ?? []) {
    const off = (y - middleOf(one, x, tall)) / one.half, much = Math.max(0, 1 - off * off) * one.pace;
    out[0] += much, out[1] += much * one.lift * WINDS * Math.cos(WINDS * x + 7 * one.at);
  }
  return out;
}
