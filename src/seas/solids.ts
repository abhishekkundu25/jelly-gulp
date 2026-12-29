import type { KindId } from "../contract.ts";

/**
 * A bar that nobody gets through, round at its ends: from here to there along the ground, how high its middle is, and half as thick as it is. All in heights of the thing
 * it belongs to, with its foot in the middle; of one that hangs, from the surface, so what is below that is less than 0. A bar may as well be a wall: then it is narrow and thick.
 */
export interface Bar { readonly from: number; readonly to: number; readonly y: number; readonly half: number; /** Below it the small are safe: no hunter and nobody large gets in there. */ readonly shelters?: boolean }
/** What is solid in the levels that are here (src/seas/bars.ts): nothing is in the first one. */
export const SOLIDS: Record<KindId, readonly Bar[]> = {};
/** Walls with caves through them: for whoever hunts, and for the great, they are shut. */
export const WALLS: ReadonlySet<KindId> = new Set(["wall"]);
/** How much room there is under the roof of one that is so high. */
export const roomUnder = (kind: KindId, high: number): number => { const bar = SOLIDS[kind]?.find(({ shelters }) => shelters); return bar ? high * (bar.y - bar.half) : Infinity; };
