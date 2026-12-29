/**
 * How often a body of this width swings by itself, in swings a second. All that is soft in it goes by that: a small one is quick, the whale takes a whole second.
 * Nothing in a body may swing faster than its clock allows.
 */
export const clockOf = (width: number): number => Math.max(0.9, Math.min(3.0, 2.8 * width ** -0.42));

/** Something that swings. */
export interface Swing { at: number; speed: number }
/** Swings on around `to`: `often` a second, and so much of each is lost (0.1: about three that one sees). In the open form, so that it is the same for any steps. */
export function swing(one: Swing, to: number, often: number, damp: number, dt: number): void {
  const w = 6.2832 * often, far = one.at - to, quick = w * Math.sqrt(1 - damp * damp), fades = Math.exp(-damp * w * dt), c = Math.cos(quick * dt), s = Math.sin(quick * dt), more = (one.speed + damp * w * far) / quick;
  one.at = to + fades * (far * c + more * s), one.speed = fades * (one.speed * c - ((damp * w * one.speed + w * w * far) / quick) * s);
}
/** Goes to `to` as quickly as it can without ever swinging over: about 0.35 / `often` seconds for most of it. */
export function follow(one: Swing, to: number, often: number, dt: number): void {
  const w = 6.2832 * often, far = one.at - to, more = one.speed + w * far, fades = Math.exp(-w * dt);
  one.at = to + (far + more * dt) * fades, one.speed = (one.speed - w * more * dt) * fades;
}
