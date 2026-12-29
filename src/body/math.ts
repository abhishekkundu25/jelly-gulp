export const clamp = (x: number, low = 0, high = 1): number => (x < low ? low : x > high ? high : x);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (from: number, to: number, x: number): number => { const t = clamp((x - from) / (to - from)); return t * t * (3 - 2 * t); };
/** An angle as the short way round, from -π to π. */
export const wrap = (a: number): number => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
