import { clamp, ease } from "../core.ts";
import { tablesIn, type Table } from "../seas/ground.ts";
import type { Swimmer, World } from "./world.ts";

/** Roofs over the ground. You slip in below as long as you are small enough, and there nobody gets you. Whoever hunts or is large has to go over it. */
export function createTables(world: World) {
  let near: Table[] = [], left = 0;
  const { truth } = world;
  /** Pushes somebody softly out of a roof, or, when nobody of that kind gets in below, out of all that lies under it too. */
  function keepsOut({ x, room, long, thick }: Table, one: Swimmer, isShut: boolean, dt: number): void {
    const half = 0.42 * one.width, low = isShut ? -1 : room, high = room + thick, alongX = clamp(one.x, x - long, x + long), alongY = clamp(one.y, low, high), dx = one.x - alongX, dy = one.y - alongY, far = Math.hypot(dx, dy);
    if (far >= half) return;
    const part = ease(dt, 0.05);
    if (far > 1e-6) return void (one.x += (dx / far) * (half - far) * part, one.y += (dy / far) * (half - far) * part, one.vy -= dy * one.vy < 0 ? 0.5 * one.vy * part : 0);
    // In the middle of it: the shortest way out.
    const up = high + half - one.y, side = long + half - Math.abs(one.x - x), down = isShut ? Infinity : one.y - room + half;
    if (up <= side && up <= down) one.y += up * part;
    else if (down <= side) one.y -= down * part;
    else one.x += (Math.sign(one.x - x) || 1) * side * part;
  }
  return {
    step(dt: number): void {
      const { you, creatures } = world, { view } = truth;
      if ((left -= dt) < 0) left = 0.25, near = tablesIn(truth, view.x - 0.5 * view.wide - 12, view.x + 0.5 * view.wide + 12);
      world.isHidden = false;
      for (const table of near) {
        if (!truth.inside && !you.sockOf) keepsOut(table, you, 0.92 * you.width > table.room, dt);
        if (Math.abs(you.x - table.x) < table.long && you.y < table.room) world.isHidden = true;
        for (const one of creatures) if (!one.heldBy && (one.hunts || one.fit === "large" || one.fit === "sock") && one.id !== truth.giant.id && one.id !== you.sockOf && one.id !== truth.inside?.by) keepsOut(table, one, true, dt);
      }
    },
  };
}
