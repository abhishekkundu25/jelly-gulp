/** Seconds of one step of the rules. */
export const TICK = 1 / 120;

/** Numbers by chance, the same for the same seed. */
export function dice(seed: number): () => number {
  let state = (Math.imul(seed, 2654435761) ^ 0x9e3779b9) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (x: number, low = 0, high = 1): number => Math.max(low, Math.min(high, x));
export const smooth = (from: number, to: number, x: number): number => ((t) => t * t * (3 - 2 * t))(clamp((x - from) / (to - from)));
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** What part of the way something goes in `dt` that needs about `time` seconds for most of it. The same for any steps. */
export const ease = (dt: number, time: number): number => 1 - Math.exp(-dt / time);
/** An angle from -PI to PI. */
export const wrap = (angle: number): number => angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI));
/** Where the nose of somebody points as one sees it, with a length of 1 but for the time in which it turns past whoever looks. */
export const noseX = ({ roll, pitch }: { readonly roll: number; readonly pitch: number }): number => roll * Math.cos(pitch);
export const noseY = ({ pitch }: { readonly pitch: number }): number => Math.sin(pitch);
