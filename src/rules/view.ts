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
  /** Never more than this part of the picture is ground, and never more than that is over the water, but for a leap: a fin's width of room above you at the surface. */
  ground: 0.16, over: 0.13,
  /** Before the ends of the sea it slows down, over some times this part of its height, instead of standing still at once. */
  slows: 0.06,
} as const;

/** What is below 0 comes to 0 softly, the larger `k` the sooner, and what is well above it stays. */
const above = (x: number, k: number): number => (x > 30 * k ? x : k * Math.log1p(Math.exp(x / k)));

/** What one sees. It follows you softly, and is as high all through a sea: only a swallowed giant pulls it back. */
export function createView() {
  const view = { x: 0, y: 0, wide: 1, tall: 1 };
  let aspect = 1.6, leadX = 0, leadY = 0, starts = 0, offX = 0, offY = 0;
  const high = (units = short()): number => { const ratio = Math.max(aspect, 1 / aspect), least = Math.max(units, (VIEW.long * units) / ratio); return aspect > 1 ? least : least * ratio; };
  /**
   * The ground and the light above are the ends of the sea: where it looks between them, when it would like to look at `y`. This is the one rule for all that it follows.
   * It is told where to go and not where it is, so it comes to an end as softly as to anything else, and leaves it with the speed that it has.
   */
  function between(y: number, tall: number, softly = 1): number {
    const low = (0.5 - VIEW.ground) * view.tall, room = tall - (0.5 - VIEW.over) * view.tall - low, k = Math.max(1e-6, Math.min(VIEW.slows * view.tall, room / 6) * softly);
    return room > 0 ? low + room - above(room - above(y - low, k), k) : low;
  }
  function opens(seen = high()): void { view.tall = seen, view.wide = view.tall * aspect; }
  return {
    view,
    /** How high the picture is in this shape of the page. */
    high: () => high(),
    shape(to: number): void { aspect = clamp(to, 0.4, 3.4); },
    /** At once, without going there. */
    put(x: number, y: number, tall: number): void { starts = leadX = leadY = 0, view.x = x, opens(), view.y = between(y, tall); },
    /** `way`, 0 to 1, from what one saw to what one sees at the start of a sea `next` in which you, `to` wide, are 1. Gives how large the old one still is. */
    pull(way: number, you: { readonly x: number; readonly y: number }, to: number, tall: number, next: Sea): number {
      // The surface goes up as the picture grows, or you would slide about in it.
      if (!starts) (starts = view.tall), (offX = (view.x - you.x) / view.wide), (offY = (view.y - you.y) / view.tall), (leadX = leadY = 0);
      const part = smooth(0, VIEW.there, way), seen = starts * ((to * high(1 / next.scale.start)) / starts) ** part, aside = 1 - smooth(0, VIEW.centres, way);
      view.x = you.x + offX * aside * seen * aspect, opens(seen), view.y = between(you.y + offY * aside * seen, tall * to ** part, 1 - aside);
      return starts / seen;
    },
    /** All is so many times smaller from now on. */
    shrink(by: number): void { starts = leadX = leadY = 0, view.x /= by, view.y /= by, view.wide /= by, view.tall /= by; },
    /** `hurries`: how much more quickly it comes along, 0 as usual. */
    follow(you: { readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; readonly dash: number }, tall: number, dt: number, hurries = 0): void {
      const part = ease(dt, VIEW.soft), soon = ease(dt, VIEW.soft / (1 + hurries));
      // Not farther ahead when you dash, or it would shoot past you, and back again after.
      const ahead = VIEW.ahead / (1 + VIEW.dashes * you.dash);
      leadX += (you.vx * ahead - leadX) * part, leadY += (you.vy * ahead - leadY) * part;
      view.x += (you.x + leadX - view.x) * part, opens(), view.y += (between(you.y + 0.7 * leadY, tall) - view.y) * soon;
    },
  };
}
