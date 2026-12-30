import { clamp, ease, smooth } from "../core.ts";
import type { Sea } from "../contract.ts";
import { short } from "./numbers.ts";

export const VIEW = {
  /** Along the longer side one sees at least so many times as much as along the shorter one. */
  long: 1.5,
  /** So far ahead of you it looks, in seconds of your way, and how softly it comes along: a calm point, not your head. */
  ahead: 0.42, soft: 0.34, dashes: 1.0,
  /**
   * How long it is on its way to the next sea. You swell in the first part of that, while it goes back all the time: one movement, in which you get a little larger
   * on the screen and then tiny, and never fill more than two thirds of its height. Meanwhile you come to its middle.
   */
  pulls: 2.6, /** Before a great form it stays near for such a part of that, until what is new has opened. */ waits: 0.34, swells: 0.61, there: 0.95, centres: 0.4,
  /** Never more than this part of the picture is ground. */
  ground: 0.16,
} as const;

/** What one sees. It follows you softly, and is as high all through a sea: only a swallowed giant pulls it back. */
export function createView() {
  const view = { x: 0, y: 0, wide: 1, tall: 1 };
  let aspect = 1.6, leadX = 0, leadY = 0, starts = 0, offX = 0, offY = 0;
  const high = (units = short()): number => { const ratio = Math.max(aspect, 1 / aspect), least = Math.max(units, (VIEW.long * units) / ratio); return aspect > 1 ? least : least * ratio; };
  function lay(y: number, tall: number, seen = high()): void {
    view.tall = seen, view.wide = view.tall * aspect;
    // The ground and the light above are the ends of the sea.
    view.y = clamp(y, (0.5 - VIEW.ground) * view.tall, Math.max((0.5 - VIEW.ground) * view.tall, tall - 0.42 * view.tall));
  }
  return {
    view,
    /** How high the picture is in this shape of the page. */
    high: () => high(),
    shape(to: number): void { aspect = clamp(to, 0.4, 3.4); },
    /** At once, without going there. */
    put(x: number, y: number, tall: number): void { starts = leadX = leadY = 0, view.x = x, lay(y, tall); },
    /** `way`, 0 to 1, from what one saw to what one sees at the start of a sea `next` in which you, `to` wide, are 1. Gives how large the old one still is. */
    pull(way: number, you: { readonly x: number; readonly y: number }, to: number, tall: number, next: Sea): number {
      // The surface goes up as the picture grows, or you would slide about in it.
      if (!starts) (starts = view.tall), (offX = (view.x - you.x) / view.wide), (offY = (view.y - you.y) / view.tall), (leadX = leadY = 0);
      const part = smooth(0, VIEW.there, way), seen = starts * ((to * high(1 / next.scale.start)) / starts) ** part, aside = 1 - smooth(0, VIEW.centres, way);
      view.x = you.x + offX * aside * seen * aspect, lay(you.y + offY * aside * seen, tall * to ** part, seen);
      return starts / seen;
    },
    /** All is so many times smaller from now on. */
    shrink(by: number): void { starts = leadX = leadY = 0, view.x /= by, view.y /= by, view.wide /= by, view.tall /= by; },
    follow(you: { readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; readonly dash: number }, tall: number, dt: number): void {
      const part = ease(dt, VIEW.soft);
      // Not farther ahead when you dash, or it would shoot past you, and back again after.
      const ahead = VIEW.ahead / (1 + VIEW.dashes * you.dash);
      leadX += (you.vx * ahead - leadX) * part, leadY += (you.vy * ahead - leadY) * part;
      view.x += (you.x + leadX - view.x) * part, lay(view.y + (you.y + 0.7 * leadY - view.y) * part, tall);
    },
  };
}
