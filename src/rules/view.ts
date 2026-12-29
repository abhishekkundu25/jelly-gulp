import { clamp, ease, mix } from "../core.ts";

export const VIEW = {
  /** Units along the shorter side when you are 1 wide, at least so many along the longer one, and how that grows with you: a little less than you do, so that one sees it. */
  short: 9.3, long: 14.5, grows: 0.8,
  /** So much more one sees when the giant is near. */
  near: 0.18,
  /** While one plays the picture never grows or shrinks by more than this part in a second, and it comes to that softly. For a belly and the stretch over the giant it goes as quickly as `large`. */
  most: 0.09, large: 1.6, softly: 0.35,
  /** So far ahead of you it looks, in seconds of your way, and how softly it comes along: a calm point, not your head. */
  ahead: 0.42, soft: 0.34, zooms: 1.1,
  /** How long it is on its way to the next sea, and how much of that you swell before it goes. */
  pulls: 4.4, swells: 0.8,
  /** Never more than this part of the picture is ground. */
  ground: 0.16,
} as const;

/** What one sees, which follows you softly. */
export function createView() {
  const view = { x: 0, y: 0, wide: 1, tall: 1 };
  let aspect = 1.6, leadX = 0, leadY = 0, size = 1, starts = 0, seenTall = 0, rate = 0, isLarge = false;
  const high = (width: number): number => { const ratio = Math.max(aspect, 1 / aspect), short = Math.max(VIEW.short, VIEW.long / ratio) * width ** VIEW.grows; return aspect > 1 ? short : short * ratio; };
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
      size = width, starts = seenTall = rate = 0, isLarge = false, leadX = leadY = 0, view.x = x;
      lay(y, tall);
    },
    /** From what one saw to what one sees at the start of a sea in which you, `to` wide, are 1. Gives how large the old one still is. */
    pull(part: number, you: { readonly x: number; readonly y: number }, to: number, tall: number): number {
      const before = (starts ||= view.tall), seen = before * ((to * high(1)) / before) ** part;
      leadX *= 1 - part, leadY *= 1 - part, view.x = mix(view.x, you.x, part);
      lay(mix(view.y, you.y, part), Math.max(tall, 3 * seen * part), seen);
      return before / seen;
    },
    /** All is so many times smaller from now on. */
    shrink(by: number): void { size = 1, starts = seenTall = rate = 0, isLarge = false, leadX = leadY = 0, view.x /= by, view.y /= by, view.wide /= by, view.tall /= by; },
    /** Comes along. `seen`: something so high has to be seen as a whole, however far that is from what one sees while one plays. */
    follow(you: { readonly x: number; readonly y: number; readonly width: number; readonly vx: number; readonly vy: number }, tall: number, dt: number, seen = 0, near = 0): void {
      size = mix(size, you.width, ease(dt, VIEW.zooms));
      const part = ease(dt, VIEW.soft);
      leadX += (you.vx * VIEW.ahead - leadX) * part, leadY += (you.vy * VIEW.ahead - leadY) * part;
      view.x += (you.x + leadX - view.x) * part;
      // On a narrow page a whole body has to fit across it.
      const usual = high(size) * (1 + VIEW.near * near), wanted = seen ? Math.min(usual, Math.max(seen, (1.15 * seen) / aspect)) : usual, off = Math.log(wanted / (seenTall ||= wanted));
      if (seen) isLarge = true;
      else if (Math.abs(off) < 0.04) isLarge = false;
      const most = isLarge ? VIEW.large : VIEW.most;
      rate += (clamp(off / VIEW.softly, -most, most) - rate) * ease(dt, isLarge ? 0.12 : 0.3), seenTall *= Math.exp(rate * dt);
      lay(view.y + (you.y + 0.7 * leadY - view.y) * part, tall, seenTall);
    },
  };
}
