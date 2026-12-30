import type { Wish } from "../contract.ts";
import { clamp, noseX, noseY, smooth } from "../core.ts";
import { quick } from "./numbers.ts";
import type { Swimmer, World } from "./world.ts";

/**
 * Whoever holds against the great fish that rests is drawn along it to its tail and round that: after so many seconds, fully after so many more, and at most so fast, in
 * units a second. So near to its skin that begins, in your widths, and not farther ahead on it than so much of its width: at its face nobody is held. It lets go so far
 * behind its tail and so far beside its line, in your widths, or when what you want points less than so much to it.
 */
const TAIL = { after: 0.3, grows: 0.6, fast: 3.4, near: 0.62, ahead: 0.3, behind: 0.95, beside: 0.25, wants: 0.5 } as const;

/** Nobody has to know that one can only get at it from behind: who aims at the middle of it comes to lie there. It is you who bites, and who swims by, or away from it, is not held. */
export function createTail(world: World) {
  let holds = 0, still = 0;
  return (one: Swimmer | null, wish: Wish | null, dt: number): void => {
    const { you, truth } = world, w = you.width;
    let isHeld = false;
    if (one && wish && truth.giant.state === "rests" && !truth.inside && !you.sockOf) {
      // So far along it, its nose ahead, and so far beside it. And what you want, along it and towards it.
      const cos = noseX(one), sin = noseY(one), dx = you.x - one.x, dy = you.y - one.y, long = one.half * one.width, along = dx * cos + dy * sin, aside = dy * cos - dx * sin, goes = wish.x * cos + wish.y * sin, into = -Math.sign(aside) * (wish.y * cos - wish.x * sin);
      const isBehind = along < -long - 0.2 * w, isNear = along < TAIL.ahead * one.width && along > -long - 1.6 * w && Math.abs(aside) < 0.5 * one.width + (TAIL.near + (holds > TAIL.after ? 0.3 : 0)) * w;
      isHeld = isNear && (holds > TAIL.after ? -(wish.x * dx + wish.y * dy) > TAIL.wants * Math.hypot(wish.x, wish.y) * Math.hypot(dx, dy) && !(isBehind && along < -long - (TAIL.behind - 0.15) * w && Math.abs(aside) < TAIL.beside * w) : into > Math.max(0.25, 0.8 * Math.abs(goes)));
      if (isHeld) {
        holds += dt, still = holds > TAIL.after && isBehind ? 2 : still;
        const fast = TAIL.fast * quick(w), much = smooth(TAIL.after, TAIL.after + TAIL.grows, holds) * dt, ahead = (clamp(4 * (-long - TAIL.behind * w - along), -fast, fast) - you.vx * cos - you.vy * sin) * much, off = isBehind ? (clamp(-4 * aside, -fast, fast) - you.vy * cos + you.vx * sin) * much : 0;
        you.x += ahead * cos - off * sin, you.y += ahead * sin + off * cos;
      }
    }
    world.isDrawn = (still = Math.max(0, still - dt)) > 0;
    // It has let go behind the tail: from there on you swim.
    if (!isHeld) holds = holds > TAIL.after ? 0 : Math.max(0, holds - 3 * dt);
  };
}
