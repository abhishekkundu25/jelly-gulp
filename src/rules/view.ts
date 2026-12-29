import { clamp, ease, mix } from "../core.ts";

export const VIEW = {
  /** Units along the shorter side when you are 1 wide, at least so many along the longer one, and how that grows with you: a little less than you do, so that one sees it. */
  short: 9.3, long: 14.5, grows: 0.8,
  /** So much more one sees when you are quick, and when somebody large is near, and how softly that comes. */
  quick: 0.08, near: 0.30, softly: 0.55,
  /** So far ahead of you it looks, in seconds of your way, and how softly it comes along. */
  ahead: 0.42, soft: 0.34, zooms: 1.1, closes: 0.3,
  /** How long it is on its way to the next sea, and how much of that you swell before it goes. */
  pulls: 4.4, swells: 0.8,
  /** Never more than this part of the picture is ground. */
  ground: 0.16,
} as const;

/** What one sees, which follows you softly. */
export function createView() {
  const view = { x: 0, y: 0, wide: 1, tall: 1 };
  let aspect = 1.6, leadX = 0, leadY = 0, size = 1, close = 1, starts = 0, more = 0, kick = 0;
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
      size = width, close = 1, starts = more = kick = 0, leadX = leadY = 0, view.x = x;
      lay(y, tall);
    },
    /** A little closer for a moment, by so much. */
    push(by: number): void { kick = Math.max(kick, by); },
    /** From what one saw to what one sees at the start of a sea in which you, `to` wide, are 1. Gives how large the old one still is. */
    pull(part: number, you: { readonly x: number; readonly y: number }, to: number, tall: number): number {
      const before = (starts ||= view.tall), seen = before * ((to * high(1)) / before) ** part;
      leadX *= 1 - part, leadY *= 1 - part, view.x = mix(view.x, you.x, part);
      lay(mix(view.y, you.y, part), Math.max(tall, 3 * seen * part), seen);
      return before / seen;
    },
    /** All is so many times smaller from now on. */
    shrink(by: number): void { size = 1, starts = more = kick = 0, close = 1, leadX = leadY = 0, view.x /= by, view.y /= by, view.wide /= by, view.tall /= by; },
    follow(you: { readonly x: number; readonly y: number; readonly width: number; readonly vx: number; readonly vy: number }, tall: number, dt: number, seen = 0, closer = 1, near = 0): void {
      more += (VIEW.quick * clamp(Math.hypot(you.vx, you.vy) / (7 * you.width) - 0.3) + VIEW.near * near - more) * ease(dt, VIEW.softly), kick *= 1 - ease(dt, 0.09);
      size = mix(size, you.width, ease(dt, VIEW.zooms));
      const part = ease(dt, VIEW.soft);
      leadX += (you.vx * VIEW.ahead - leadX) * part, leadY += (you.vy * VIEW.ahead - leadY) * part;
      view.x += (you.x + leadX - view.x) * part;
      // On a narrow page a whole body has to fit across it.
      if (seen) seen = Math.max(seen, (1.15 * seen) / aspect);
      // Closer when somebody wants to see something `seen` high, whatever the picture shows otherwise. On a phone all is small, so it comes closer still.
      close *= ((seen ? Math.min(1, seen / high(size)) : aspect < 1 ? closer ** 2 : closer) / close) ** ease(dt, VIEW.closes);
      lay(view.y + (you.y + 0.7 * leadY - view.y) * part, tall, close * (1 + (seen ? 0 : more)) * (1 - kick) * high(size));
    },
  };
}
