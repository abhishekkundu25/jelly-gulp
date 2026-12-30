import type { Wish } from "../contract.ts";
import { clamp } from "../core.ts";
import type { Solid } from "../seas/stands.ts";
import { quick } from "./numbers.ts";
import type { Shoal, World } from "./world.ts";

/** Floes on the water. Lengths in your widths, seconds. */
export const ICE = {
  /** So near below one you slide, so many times as fast as you swim. */
  near: 0.22, slides: 1.5,
  /** Whoever comes up against it so fast cracks it, by so much, and a dash breaks it at once. Not again for so long. Whoever only presses straight against it needs so many seconds for the same. */
  hits: 2.6, cracks: 0.5, again: 0.45, presses: 0.6, bounces: 0.45,
  /** What was frozen in it comes down so fast. */
  falls: 3.4,
} as const;

/** The ceiling of ice: one slides along below it, and whoever rushes up against it breaks it. */
export function createIce(world: World, near: () => readonly Solid[], goes: (shoal: Shoal) => Shoal) {
  let cracks = new Map<number, number>(), isOn = false, away = 9, waits = 0, pressed = 0;
  const { truth } = world, tell = (state: "slide" | "crack" | "off"): void => { world.told.push({ kind: "ice", state, x: world.you.x }); };
  /** Whoever was frozen in a floe comes down out of it, as a shoal. */
  function frees(id: number, falls: number): void {
    const { creatures, random } = world, all = creatures.filter(({ home, habit }) => home?.id === id && habit === "hangs"), first = all[0];
    if (!first) return;
    const x = all.reduce((sum, one) => sum + one.x, 0) / all.length, way = -Math.PI / 2 + (random() < 0.5 ? 0.5 : -0.5), shoal = goes({ x, y: first.y, heading: way, toHeading: way, speed: falls, next: 1.2, low: 2, high: 0.75 * truth.tall, scare: 0.8 });
    for (const one of all) Object.assign(one, { home: null, habit: "schools", shoal, offX: one.x - x, offY: one.y - first.y, vx: (one.x - x) * 1.2, vy: -falls * (0.8 + 0.5 * random()) });
  }
  return {
    begin(): void { truth.cracks = cracks = new Map(), isOn = false, away = 9, waits = pressed = 0; },
    /** Before you swim. Gives how many times as fast as usual that is. */
    step(wish: Wish | null, dt: number): number {
      const { you } = world, w = you.width, half = 0.42 * w;
      // The side of a floe that you touch: from there `inX`, `inY` go into the ice.
      let floe: Solid | null = null, inX = 0, inY = 0;
      for (const one of near()) {
        if (one.kind !== "floe" || (cracks.get(one.id) ?? 0) >= 1) continue;
        const dx = clamp(you.x, one.x - one.long, one.x + one.long) - you.x, dy = clamp(you.y, one.under, one.under + one.thick) - you.y, far = Math.hypot(dx, dy);
        if (far - half < ICE.near * w && far > 1e-6) { floe = one, inX = dx / far, inY = dy / far; break; }
      }
      waits -= dt;
      if (!floe) { away += dt, pressed = Math.max(0, pressed - dt); if (isOn && away > 0.25) isOn = false, tell("off"); return 1; }
      const comes = you.vx * inX + you.vy * inY, isDash = you.dash > 0.5 && comes > 0.4 * ICE.hits * quick(w), long = wish ? Math.hypot(wish.x, wish.y) : 0;
      pressed = wish && long > 0.1 && wish.x * inX + wish.y * inY > 0.75 * long ? pressed + dt : 0;
      if (waits <= 0 && (comes > ICE.hits * quick(w) || pressed > ICE.presses || isDash)) {
        const much = (cracks.get(floe.id) ?? 0) + (isDash ? 1 : ICE.cracks), isOpen = much >= 1, back = isOpen ? 0.4 * comes : comes + ICE.bounces * Math.max(comes, ICE.hits * quick(w));
        waits = ICE.again, pressed = 0, tell("crack"), cracks.set(floe.id, Math.min(1, much)), isOpen && frees(floe.id, ICE.falls * quick(1)), you.vx -= back * inX, you.vy -= back * inY;
      }
      away = 0;
      const slides = inY > 0.9 && !!wish && Math.abs(wish.x) > 0.25 && wish.y > -0.3;
      if (slides !== isOn) isOn = slides, tell(slides ? "slide" : "off");
      return slides ? ICE.slides : 1;
    },
  };
}
