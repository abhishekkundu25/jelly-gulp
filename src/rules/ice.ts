import type { Wish } from "../contract.ts";
import type { Solid } from "../seas/stands.ts";
import { quick } from "./numbers.ts";
import type { World } from "./world.ts";

/** Floes on the water. Lengths in your widths, seconds. */
export const ICE = {
  /** So near below one you slide, so many times as fast as you swim. */
  near: 0.22, slides: 1.5,
  /** Whoever comes up against it so fast cracks it, by so much, and a dash breaks it at once. Not again for so long. Whoever only presses straight up needs so many seconds for the same. */
  hits: 2.6, cracks: 0.5, again: 0.45, presses: 0.6, bounces: 0.45,
  /** What was frozen in it comes down so fast. */
  falls: 3.4,
} as const;

/** The ceiling of ice: one slides along below it, and whoever rushes up against it breaks it. */
export function createIce(world: World, near: () => readonly Solid[], frees: (id: number, falls: number) => void) {
  let cracks = new Map<number, number>(), isOn = false, away = 9, waits = 0, pressed = 0;
  const { truth } = world, tell = (state: "slide" | "crack" | "off"): void => { world.told.push({ kind: "ice", state, x: world.you.x }); };
  return {
    begin(): void { truth.cracks = cracks = new Map(), isOn = false, away = 9, waits = pressed = 0; },
    /** Before you swim. Gives how many times as fast as usual that is. */
    step(wish: Wish | null, dt: number): number {
      const { you } = world, w = you.width, top = you.y + 0.42 * w;
      const floe = near().find(({ id, kind, x, long, under }) => kind === "floe" && (cracks.get(id) ?? 0) < 1 && Math.abs(you.x - x) < long && under - top < ICE.near * w && under - top > -0.6 * w);
      waits -= dt;
      if (!floe) { away += dt, pressed = Math.max(0, pressed - dt); if (isOn && away > 0.25) isOn = false, tell("off"); return 1; }
      const isDash = you.dash > 0.5 && you.vy > 0.4 * ICE.hits * quick(w);
      pressed = wish && wish.y > 0.1 && Math.abs(wish.x) < 0.8 * wish.y ? pressed + dt : 0;
      if (waits <= 0 && (you.vy > ICE.hits * quick(w) || pressed > ICE.presses || isDash)) {
        const much = (cracks.get(floe.id) ?? 0) + (isDash ? 1 : ICE.cracks);
        waits = ICE.again, pressed = 0, tell("crack"), cracks.set(floe.id, Math.min(1, much)), much >= 1 && frees(floe.id, ICE.falls * quick(1)), you.vy = much >= 1 ? 0.6 * you.vy : -ICE.bounces * Math.max(you.vy, ICE.hits * quick(w));
      }
      away = 0;
      const slides = !!wish && Math.abs(wish.x) > 0.25 && wish.y > -0.3;
      if (slides !== isOn) isOn = slides, tell(slides ? "slide" : "off");
      return slides ? ICE.slides : 1;
    },
  };
}
