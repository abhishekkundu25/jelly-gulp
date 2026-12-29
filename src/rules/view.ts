import { clamp, ease, mix } from "../core.ts";

export const VIEW = {
  /** Units wide times units high, when you are 1 wide, and how that grows with you: a little less than you do, so that one sees it. */
  area: 350, grows: 0.93,
  /** So far ahead of you it looks, in seconds of your way, and how softly it comes along. */
  ahead: 0.42, soft: 0.34, zooms: 1.1,
  /** How long it is on its way to the next sea, and how much of that you swell before it goes. */
  pulls: 3.4, swells: 0.8,
  /** Never more than this part of the picture is ground. */
  ground: 0.16,
} as const;

/** What one sees, which follows you softly. */
export function createView() {
  const view = { x: 0, y: 0, wide: 1, tall: 1 };
  let aspect = 1.6, leadX = 0, leadY = 0, size = 1;
  const high = (width: number): number => Math.sqrt((VIEW.area * width ** (2 * VIEW.grows)) / aspect);
  function lay(y: number, tall: number, seen = high(size)): void {
    view.tall = seen, view.wide = view.tall * aspect;
    // The ground and the light above are the ends of the sea.
    view.y = clamp(y, (0.5 - VIEW.ground) * view.tall, Math.max((0.5 - VIEW.ground) * view.tall, tall - 0.42 * view.tall));
  }
  return {
    view,
    shape(to: number): void { aspect = clamp(to, 0.4, 3.4); },
    /** At once, without going there. */
    put(x: number, y: number, width: number, tall: number): void {
      size = width, leadX = leadY = 0, view.x = x;
      lay(y, tall);
    },
    /** From what one saw when you were `from` wide to what one sees at the start of a sea in which you, `to` wide, are 1. Gives how large the old one still is. */
    pull(part: number, you: { readonly x: number; readonly y: number }, from: number, to: number, tall: number): number {
      const before = high(from), seen = before * ((to * high(1)) / before) ** part;
      leadX *= 1 - part, leadY *= 1 - part, view.x = mix(view.x, you.x, part);
      lay(mix(view.y, you.y, part), Math.max(tall, 3 * seen * part), seen);
      return before / seen;
    },
    /** All is so many times smaller from now on. */
    shrink(by: number): void { size = 1, leadX = leadY = 0, view.x /= by, view.y /= by, view.wide /= by, view.tall /= by; },
    follow(you: { readonly x: number; readonly y: number; readonly width: number; readonly vx: number; readonly vy: number }, tall: number, dt: number): void {
      size = mix(size, you.width, ease(dt, VIEW.zooms));
      const part = ease(dt, VIEW.soft);
      leadX += (you.vx * VIEW.ahead - leadX) * part, leadY += (you.vy * VIEW.ahead - leadY) * part;
      view.x += (you.x + leadX - view.x) * part;
      lay(view.y + (you.y + 0.7 * leadY - view.y) * part, tall);
    },
  };
}
