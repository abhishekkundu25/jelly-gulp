import { clamp, ease, mix } from "../core.ts";
import { short } from "./numbers.ts";

export const VIEW = {
  /** Along the longer side one sees at least so many times as much as along the shorter one. */
  long: 1.5,
  /** So far ahead of you it looks, in seconds of your way, and how softly it comes along: a calm point, not your head. */
  ahead: 0.42, soft: 0.34,
  /** How long it is on its way to the next sea, and how much of that you swell before it goes. */
  pulls: 4.4, swells: 0.8,
  /** Never more than this part of the picture is ground. */
  ground: 0.16,
} as const;

/** What one sees. It follows you softly, and is as high all through a sea: only a swallowed giant pulls it back. */
export function createView() {
  const view = { x: 0, y: 0, wide: 1, tall: 1 };
  let aspect = 1.6, leadX = 0, leadY = 0, starts = 0;
  const high = (): number => { const ratio = Math.max(aspect, 1 / aspect), least = Math.max(short(), (VIEW.long * short()) / ratio); return aspect > 1 ? least : least * ratio; };
  function lay(y: number, tall: number, seen = high()): void {
    view.tall = seen, view.wide = view.tall * aspect;
    // The ground and the light above are the ends of the sea.
    view.y = clamp(y, (0.5 - VIEW.ground) * view.tall, Math.max((0.5 - VIEW.ground) * view.tall, tall - 0.42 * view.tall));
  }
  return {
    view,
    shape(to: number): void { aspect = clamp(to, 0.4, 3.4); },
    /** At once, without going there. */
    put(x: number, y: number, tall: number): void { starts = leadX = leadY = 0, view.x = x, lay(y, tall); },
    /** From what one saw to what one sees at the start of a sea in which you, `to` wide, are 1. Gives how large the old one still is. */
    pull(part: number, you: { readonly x: number; readonly y: number }, to: number, tall: number): number {
      const before = (starts ||= view.tall), seen = before * ((to * high()) / before) ** part;
      leadX *= 1 - part, leadY *= 1 - part, view.x = mix(view.x, you.x, part);
      lay(mix(view.y, you.y, part), Math.max(tall, 3 * seen * part), seen);
      return before / seen;
    },
    /** All is so many times smaller from now on. */
    shrink(by: number): void { starts = leadX = leadY = 0, view.x /= by, view.y /= by, view.wide /= by, view.tall /= by; },
    follow(you: { readonly x: number; readonly y: number; readonly vx: number; readonly vy: number }, tall: number, dt: number): void {
      const part = ease(dt, VIEW.soft);
      leadX += (you.vx * VIEW.ahead - leadX) * part, leadY += (you.vy * VIEW.ahead - leadY) * part;
      view.x += (you.x + leadX - view.x) * part, lay(view.y + (you.y + 0.7 * leadY - view.y) * part, tall);
    },
  };
}
