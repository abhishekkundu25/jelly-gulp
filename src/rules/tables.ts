import type { Creature } from "../contract.ts";
import { clamp, ease, smooth } from "../core.ts";
import { grovesIn, type Grove } from "../seas/ground.ts";
import { WALLS } from "../seas/solids.ts";
import { solidsIn, type Solid } from "../seas/stands.ts";
import { quick, SHADE } from "./numbers.ts";
import type { Swimmer, World } from "./world.ts";

/** What one gets into: walls with caves, and the rooms of a wreck, with windows in their ends and hatches in their decks. */
const OPENS: ReadonlySet<string> = new Set([...WALLS, "cabin"]), isDeck = ({ kind, long, thick }: Solid): boolean => !WALLS.has(kind) && 2 * long > thick;
/** Whoever holds against one of these is drawn along it to an opening: after so many seconds, fully after so many more, and at most so fast, in units a second. */
const CAVES = { after: 0.3, /** Out of a cave, against whose roof or floor they hold: later, since there may be something on that floor. */ out: 1.2, grows: 0.6, fast: 2.6 } as const;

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
function shuts({ x, long }: Solid, one: Swimmer, dt: number, softly: number): void {
  const off = one.x - x, least = long + 0.42 * one.width;
  if (Math.abs(off) < least) one.x += (Math.sign(off) || 1) * (least - Math.abs(off)) * ease(dt, 0.05 + softly), one.vx *= off * one.vx < 0 ? 0.5 : 1;
}
/** Under the lowest block of a wall there is only the ground. */
const isFootOf = (table: Solid, near: readonly Solid[]): boolean => WALLS.has(table.kind) && !near.some(({ id, under }) => id === table.id && under < table.under);
/** Keeps them out of what is solid. `fitOf` tells what somebody is to you, or null for whom it does not hold. The larger `softly`, the more seconds that takes. */
export function parts(near: readonly Solid[], creatures: readonly Swimmer[], fitOf: (one: Swimmer) => Creature["fit"] | null, dt: number, softly: number): void {
  for (const table of near) {
    const isWall = WALLS.has(table.kind), isFoot = isFootOf(table, near);
    for (const one of creatures) {
      const fit = one.heldBy || one.habit === "hangs" ? null : fitOf(one);
      if (fit && (!table.shelters || one.hunts || fit === "large" || fit === "sock")) isWall && fit !== "food" ? shuts(table, one, dt, softly) : keepsOut(table, one, isFoot || table.shelters, dt, softly);
    }
  }
}

/** Roofs over the ground. You slip in below as long as you are small enough, and there nobody gets you. Whoever hunts or is large has to go over it. */
export function createTables(world: World) {
  let near: Solid[] = [], groves: Grove[] = [], left = 0, holds = 0, holding = "", opening: number | null = null;
  const { truth } = world;
  /**
   * Nobody has to know that there are caves, windows and hatches: who only holds towards what is behind a wall or a deck gets to an opening. Who swims along it goes where
   * they want: so nobody is drawn into a room who only passes by. And whoever hides from a hunter stays there.
   */
  function guides(dt: number): void {
    const { you } = world, w = you.width, fits = 0.42 * w, all = near.filter(({ kind }) => OPENS.has(kind)), fast = CAVES.fast * quick(w);
    /** Whether they swim against this side of it: `at`, `goes` and `half` are across it, `from`, `to`, `by` and `along` on its way. */
    const holdsAt = (at: number, goes: number, middle: number, half: number, by: number, along: number, from: number, to: number): boolean => by > from - fits && by < to + fits && Math.abs(at - middle) > half && Math.abs(at - middle) < half + 0.6 * w && goes * (middle - at) > 0 && Math.abs(goes) > Math.max(0.4 * quick(w), 0.8 * Math.abs(along));
    const wall = all.find((one) => !isDeck(one) && holdsAt(you.x, you.vx, one.x, one.long, you.y, you.vy, one.under, one.under + one.thick)), isSide = !!wall, deck = wall ? undefined : all.find((one) => (isDeck(one) || (WALLS.has(one.kind) && all.some(({ id, under }) => id === one.id && under < one.under))) && holdsAt(you.y, you.vy, one.under + 0.5 * one.thick, 0.5 * one.thick, you.x, you.vx, one.x - one.long, one.x + one.long)), it = world.isHidden && world.creatures.some(({ mood }) => mood === "winds" || mood === "rushes") ? undefined : (wall ?? deck), isCave = !!it && !isSide && WALLS.has(it.kind);
    // The other side of the same wall, or another one, is another way.
    if (it && holding !== `${it.id} ${isSide} ${isSide ? it.x : it.under}`) holding = `${it.id} ${isSide} ${isSide ? it.x : it.under}`, holds = 0, opening = null;
    holds = it ? holds + dt : Math.max(0, holds - 3 * dt);
    if (!holds) opening = null, holding = "";
    world.isGuided = !!it && holds > CAVES.after;
    if (!it) return;
    const at = wall ? you.y : you.x, along = wall ? you.vy : you.vx, across = wall ? you.vx : you.vy;
    if (opening === null) {
      if (isCave) { const ends = [it.x - it.long - 0.8 * w, it.x + it.long + 0.8 * w], leans = Math.abs(you.vx) > 0.1 * Math.abs(you.vy) ? Math.sign(you.vx) : Math.sign(at - it.x) || 1; opening = ends[leans < 0 ? 0 : 1]!; }
    }
    if (opening === null) {
      const own = all.filter(({ id }) => id === it.id), parts = own.filter((one) => isDeck(one) === !wall && Math.abs(wall ? one.x - it.x : one.under - it.under) < 0.1).map((one): readonly [number, number] => (wall ? [one.under, one.under + one.thick] : [one.x - one.long, one.x + one.long])).sort((a, b) => a[0] - b[0]), last = parts.at(-1)![1];
      const openings = parts.slice(1).filter(([from], i) => from - parts[i]![1] > 2 * fits).map(([from], i) => 0.5 * (parts[i]![1] + from));
      if (wall && truth.tall - last > 1.4 * w) openings.push(last + 0.7 * w);
      // Not one behind a deck or a wall that is in between.
      const isFree = (to: number): boolean => !own.some((one) => isDeck(one) === !!wall && (wall ? Math.abs(you.x - one.x) < one.long + fits && (one.under - at) * (one.under - to) < 0 : you.y > one.under - fits && you.y < one.under + one.thick + fits && (one.x - at) * (one.x - to) < 0)), free = openings.filter(isFree);
      if (!free.length) return;
      // The one that lies the way they lean, also when another is nearer: what they are after may be in it.
      const leans = Math.abs(along) > 0.1 * Math.abs(across) ? Math.sign(along) : 0, ahead = free.filter((one) => leans * (one - at) > -0.5 * w);
      opening = (ahead.length ? ahead : free).reduce((best, one) => (Math.abs(one - at) < Math.abs(best - at) ? one : best));
    }
    const after = isCave ? CAVES.out : CAVES.after, more = (clamp(4 * (opening - at), -fast, fast) - along) * smooth(after, after + CAVES.grows, holds) * dt;
    if (wall) you.y += more; else you.x += more;
  }
  return {
    /** What is solid near the picture. */
    get near(): readonly Solid[] { return near; },
    /** Whether you have room there. */
    isFree(atX: number, atY: number): boolean {
      const w = world.you.width;
      return near.every((one) => { const low = isFootOf(one, near) || (one.shelters && 0.92 * w > one.room) ? -9 : one.under; return Math.hypot(atX - clamp(atX, one.x - one.long, one.x + one.long), atY - clamp(atY, low, one.under + one.thick)) >= 0.4 * w; });
    },
    /** `fresh`: how new you are in this sea, 1 to 0. Where something of it stands just where you are, it takes you out of there softly, and all others too. */
    step(dt: number, isAmong: boolean, fresh = 0): void {
      const { you, creatures } = world, { view } = truth;
      if ((left -= dt) < 0) left = 0.25, near = solidsIn(truth, view.x - 0.5 * view.wide - 12, view.x + 0.5 * view.wide + 12), groves = grovesIn(truth, view.x - 0.5 * view.wide, view.x + 0.5 * view.wide);
      // Between the stems one is out of sight, unless one darts about there.
      const isCalm = Math.hypot(you.vx, you.vy) < SHADE.calm * quick(you.width) && you.dash < 0.3, isIn = isCalm && groves.some(({ x, half }) => Math.abs(you.x - x) < half - 0.3 * you.width);
      let isUnder = false;
      for (const table of near) {
        const isWall = WALLS.has(table.kind);
        if (!truth.inside && !you.sockOf) keepsOut(table, you, isFootOf(table, near) || (table.shelters && 0.92 * you.width > table.room), dt, 1.2 * fresh);
        if ((table.shelters && Math.abs(you.x - table.x) < table.long && you.y < table.under) || (isWall && Math.abs(you.x - table.x) < table.long - 0.2 * you.width)) isUnder = true;
      }
      parts(near, creatures, (one) => (one.id === truth.giant.id || one.id === you.sockOf ? null : one.fit), dt, 1.2 * fresh);
      if (!truth.inside && !you.sockOf) guides(dt); else world.isGuided = false;
      truth.shade += ((isIn || isUnder ? 1 : 0) - truth.shade) * ease(dt, SHADE.takes), world.isHidden = world.isOut || isAmong || isUnder || truth.shade > SHADE.hides;
    },
  };
}
