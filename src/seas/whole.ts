import type { Lives, Place } from "../contract.ts";

/** A sea that is one place from its beginning to its end. */
export const whole = (tall: number, lives: readonly Lives[], shadow: string, fears?: string): readonly Place[] => [{ id: "all", from: 0, least: 0.9, tall, lives, fears, shadow, rests: 16, hunters: 1, calm: 1, feeds: 1, ground: { weed: 0.58, blades: 7, high: 1, near: 0.1, stones: 0.42, rocks: 0.5, pairs: 0, corals: 0 } }];
