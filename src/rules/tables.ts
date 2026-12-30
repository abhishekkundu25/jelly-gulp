import { clamp, ease, smooth } from "../core.ts";
import { grovesIn, type Grove } from "../seas/ground.ts";
import { WALLS } from "../seas/solids.ts";
import { solidsIn, type Solid } from "../seas/stands.ts";
import { quick, SHADE } from "./numbers.ts";
import type { Swimmer, World } from "./world.ts";

/** Whoever holds against a wall is drawn along it to a cave: after so many seconds, fully after so many more, and at most so fast, in units a second. */
const CAVES = { after: 0.3, grows: 0.6, fast: 2.6 } as const;

/** Roofs over the ground. You slip in below as long as you are small enough, and there nobody gets you. Whoever hunts or is large has to go over it. */
export function createTables(world: World) {
  let near: Solid[] = [], groves: Grove[] = [], left = 0, holds = 0, cave: number | null = null;
  const { truth } = world;
  /** Pushes somebody softly out of a roof, or, when there is no way below it for them, out of all that lies under it too. */
  function keepsOut({ x, under, long, thick }: Solid, one: Swimmer, isShut: boolean, dt: number, softly = 0): void {
    const half = 0.42 * one.width, low = isShut ? Math.min(-1, under) : under, high = under + thick, alongX = clamp(one.x, x - long, x + long), alongY = clamp(one.y, low, high), dx = one.x - alongX, dy = one.y - alongY, far = Math.hypot(dx, dy);
    if (far >= half) return;
    const part = ease(dt, 0.05 + softly);
    if (far > 1e-6) return void (one.x += (dx / far) * (half - far) * part, one.y += (dy / far) * (half - far) * part, one.vy -= dy * one.vy < 0 ? 0.5 * one.vy * part : 0);
    // In the middle of it: the shortest way out.
    const up = high + half - one.y, side = long + half - Math.abs(one.x - x), down = isShut ? Infinity : one.y - under + half;
    if (up <= side && up <= down) one.y += up * part;
    else if (down <= side) one.y -= down * part;
    else one.x += (Math.sign(one.x - x) || 1) * side * part;
  }
  /** Whoever is too large or hunts does not get into a wall at all, neither through its caves. */
  function shuts({ x, long }: Solid, one: Swimmer, dt: number): void {
    const off = one.x - x, least = long + 0.42 * one.width;
    if (Math.abs(off) < least) one.x += (Math.sign(off) || 1) * (least - Math.abs(off)) * ease(dt, 0.05), one.vx *= off * one.vx < 0 ? 0.5 : 1;
  }
  /** Nobody has to know that there are caves: who only holds towards what is behind the wall gets to one. Who swims up or down along it goes where they want. */
  function guides(dt: number): void {
    const { you } = world, wall = near.find(({ kind, x, long, under, thick }) => WALLS.has(kind) && you.y > under - 0.42 * you.width && you.y < under + thick + 0.42 * you.width && Math.abs(you.x - x) > long && Math.abs(you.x - x) < long + 0.6 * you.width && you.vx * (x - you.x) > 0 && Math.abs(you.vx) > Math.max(0.4 * quick(you.width), 0.8 * Math.abs(you.vy)));
    holds = wall ? holds + dt : Math.max(0, holds - 3 * dt);
    if (!holds) cave = null;
    if (!wall) return;
    if (cave === null) {
      const bars = near.filter(({ kind, x }) => WALLS.has(kind) && Math.abs(x - wall.x) < 0.1).sort((a, b) => a.under - b.under), caves = bars.slice(1).map(({ under }, i) => 0.5 * (bars[i]!.under + bars[i]!.thick + under));
      if (!caves.length) return;
      // The one that lies the way they lean, also when another is nearer: what they are after may be in it.
      const leans = Math.abs(you.vy) > 0.1 * Math.abs(you.vx) ? Math.sign(you.vy) : 0, ahead = caves.filter((one) => leans * (one - you.y) > -0.5 * you.width);
      cave = (ahead.length ? ahead : caves).reduce((best, one) => (Math.abs(one - you.y) < Math.abs(best - you.y) ? one : best));
    }
    const fast = CAVES.fast * quick(you.width);
    you.y += (clamp(4 * (cave - you.y), -fast, fast) - you.vy) * smooth(CAVES.after, CAVES.after + CAVES.grows, holds) * dt;
  }
  return {
    /** What is solid near the picture. */
    get near(): readonly Solid[] { return near; },
    /** `fresh`: how new you are in this sea, 1 to 0. Where something of it stands just where you are, it takes you out of there softly. */
    step(dt: number, isAmong: boolean, fresh = 0): void {
      const { you, creatures } = world, { view } = truth;
      if ((left -= dt) < 0) left = 0.25, near = solidsIn(truth, view.x - 0.5 * view.wide - 12, view.x + 0.5 * view.wide + 12), groves = grovesIn(truth, view.x - 0.5 * view.wide, view.x + 0.5 * view.wide);
      // Between the stems one is out of sight, unless one darts about there.
      const isCalm = Math.hypot(you.vx, you.vy) < SHADE.calm * quick(you.width) && you.dash < 0.3, isIn = isCalm && groves.some(({ x, half }) => Math.abs(you.x - x) < half - 0.3 * you.width);
      let isUnder = false;
      for (const table of near) {
        // Under the lowest block of a wall there is only the ground.
        const isWall = WALLS.has(table.kind), isFoot = isWall && !near.some(({ id, under }) => id === table.id && under < table.under);
        if (!truth.inside && !you.sockOf) keepsOut(table, you, isFoot || (table.shelters && 0.92 * you.width > table.room), dt, 1.2 * fresh);
        if ((table.shelters && Math.abs(you.x - table.x) < table.long && you.y < table.under) || (isWall && Math.abs(you.x - table.x) < table.long - 0.2 * you.width)) isUnder = true;
        for (const one of creatures) if (!one.heldBy && one.habit !== "hangs" && (!table.shelters || one.hunts || one.fit === "large" || one.fit === "sock") && one.id !== truth.giant.id && one.id !== you.sockOf && one.id !== truth.inside?.by) isWall && one.fit !== "food" ? shuts(table, one, dt) : keepsOut(table, one, isFoot || table.shelters, dt);
      }
      if (!truth.inside && !you.sockOf) guides(dt);
      truth.shade += ((isIn || isUnder ? 1 : 0) - truth.shade) * ease(dt, SHADE.takes), world.isHidden = world.isOut || isAmong || isUnder || truth.shade > SHADE.hides;
    },
  };
}
