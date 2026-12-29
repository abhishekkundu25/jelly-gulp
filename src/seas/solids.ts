import type { KindId } from "../contract.ts";

/** A bar that nobody gets through, round at its ends: from here to there along the ground, how high its middle is, and half as thick as it is. All in heights of the thing it belongs to, with its foot in the middle. */
export interface Bar { readonly from: number; readonly to: number; readonly y: number; readonly half: number }
/**
 * What is solid of the things that stand around: roofs, under which only the small fit. Between the ground and the lower side of the bar there is room for
 * whoever is lower than that. Feet, fans, arches and all else stand behind everybody, one swims past before them. As one sees it in src/looks/lands.
 */
export const SOLIDS: Readonly<Record<KindId, readonly Bar[]>> = {
  table: [{ from: -1.38, to: 1.38, y: 0.865, half: 0.10 }],
  hollow: [{ from: -1.02, to: 1.02, y: 0.74, half: 0.26 }],
};
/** How much room there is under the roof of one that is so high. */
export const roomUnder = (kind: KindId, high: number): number => { const bar = SOLIDS[kind]?.[0]; return bar ? high * (bar.y - bar.half) : Infinity; };
