import type { Scale } from "../contract.ts";

/** So wide is the great fish of a sea: it fits, from behind, just when you have grown as far as its scale says. */
export const great = ({ start, end }: Scale): number => (1.7 * end) / start;
