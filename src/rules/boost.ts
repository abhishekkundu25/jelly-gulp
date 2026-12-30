import type { Drop, Wish } from "../contract.ts";
import { clamp, ease, mix, noseX, noseY, smooth, wrap } from "../core.ts";
import { BELLY, quick, short } from "./numbers.ts";
import { leastOf } from "./places.ts";
import { SWIM, turn } from "./swim.ts";
import type { Open, Swimmer, World } from "./world.ts";

// A dash: you shoot forward on a jet of your own juice. What you squirt out is what you are made of, so you get smaller, and it stays in the water behind you.

export const BOOST = {
  /** So many times as fast, but never more than so many heights of the picture a second. */
  faster: 1.75, most: 0.98,
  /** Seconds until it drives with all its might, and until that is over. The shortest press gives so much. */
  up: 0.12, down: 0.5, least: 0.16,
  /** The way of a fast one bends at most by so many radians a second. */
  turns: 5.2,
  /** Such a part of your width it costs, a second: with a full breath, and at the end of it. So a short one is cheap, and a long one dear. */
  costs: [0.035, 0.10],
  /**
   * Its breath is over after so many seconds, and back after so many without holding. Whoever holds on has only so much of the jet from then on: whoever holds
   * by habit still gets on.
   */
  breath: 1.7, fills: 2.2, weak: 0.02,
  /** So much of what it costs hangs in the water, for so many seconds, one pearl in each of so many. After so many seconds one can have them, from so far off, in your widths. */
  worth: 0.5, stays: 6, every: 0.044, fresh: 0.5, near: 0.85, drawn: 1.6,
  /** At most so many pearls. */
  drops: 80,
  /** Which of the juices of the sea they are full of, one after the other: raspberry, mint, blue, violet, orange. Never yellow. */
  colours: [0, 3, 4, 5, 1],
  /** A hunter that comes upon one stops for so many seconds, but then not again for so many. */
  sips: 1.3, again: 6,
  /** One that has rushed past you because you dashed stays in your juice for so long, and shows its tail. So long after a dash that counts. */
  misses: 3, soon: 1.3,
  /** What flees from it straight on draws a rush along behind it: after so many seconds it is so many times as fast, and lasts so many seconds longer at most. */
  wake: { from: 0.35, faster: 1.42, longer: 1.3, aside: 0.4 },
} as const;

type Hangs = Open<Drop> & { /** By area, and seconds. */ gives: number; age: number; /** The middle of your way there, and how far aside it began. */ midX: number; midY: number; readonly offX: number; readonly offY: number; readonly stays: number; readonly isLost?: boolean };
/** They come from behind the fins at your sides: so far behind your middle and so far aside, in your widths. Behind you the two rows close to so much of that, within so many seconds. */
export const SIDES = { behind: 0.12, aside: 0.40, closes: 0.45, within: 0.38 } as const;
/** How much of that is left of it after so many seconds. */
export const closing = (age: number): number => 1 - (1 - SIDES.closes) * smooth(0, SIDES.within, age);

export function createBoost(world: World) {
  const trail: Hangs[] = [], sipped = new WeakMap<Swimmer, number>(), drags = new WeakMap<Swimmer, number>();
  let time = 0, count = 0, sips = -9, dashed = -9, held = 0, isOn = false, isSpent = false, lost = 0, since = 0, waits = 1;
  const say = (state: "begins" | "ends" | "empty"): void => { const { you } = world; world.told.push({ kind: "dash", state, x: you.x - you.width * noseX(you), y: you.y - you.width * noseY(you) }); };

  /** What you have lost: you take it back, small ones eat it, hunters sip. */
  function hangs(dt: number): void {
    const { you, creatures, truth } = world, w = you.width, isFree = !truth.inside && !you.sockOf;
    for (let i = trail.length - 1; i >= 0; i--) {
      const one = trail[i]!;
      one.age += dt, one.left = 1 - one.age / one.stays;
      let isGone = one.left <= 0;
      { const aside = closing(one.age); one.x = one.midX + one.offX * aside, one.y = one.midY + one.offY * aside; }
      const dx = you.x - one.x, dy = you.y - one.y, far = Math.hypot(dx, dy);
      if (isFree && !isGone && one.age > BOOST.fresh && you.dash < 0.5) {
        if (far < BOOST.near * w) isGone = true, you.full = Math.sqrt(you.full ** 2 + one.gives), time - sips > 0.11 && ((sips = time), world.told.push({ kind: "sip", x: one.x, y: one.y, colour: one.colour, ...(one.isLost && { lost: true }) }));
        else if (far < BOOST.drawn * w) { const by = (4 * quick(w) * dt) / far; one.midX += dx * by, one.midY += dy * by; }
      }
      for (const other of creatures) {
        if (isGone || one.age < BOOST.fresh) break;
        if (other.heldBy || other.id === truth.giant.id || other.id === you.sockOf) continue;
        const off = Math.hypot(other.x - one.x, other.y - one.y);
        if (other.fit === "food") isGone = off < 0.5 * other.width + one.radius;
        else if (other.hunts && (other.mood === "hunts" || other.mood === "swims") && off < 0.75 * other.width + one.radius && time - (sipped.get(other) ?? -99) > BOOST.sips + BOOST.again) sipped.set(other, time), (isGone = true);
      }
      if (isGone) trail.splice(i, 1);
    }
  }
  /** Those that sip, and one that rushes behind somebody who only flees straight on. */
  function others(dt: number): void {
    const { you, creatures } = world;
    for (const one of creatures) {
      if (!one.hunts || one.heldBy) continue;
      const since = time - (sipped.get(one) ?? -99);
      if (since < BOOST.sips && one.mood !== "rushes") one.calm = Math.max(one.calm, 0.1), one.vx *= 1 - ease(dt, 0.15), one.vy *= 1 - ease(dt, 0.15), one.mouth += (0.5 + 0.5 * Math.sin(14 * since) - one.mouth) * ease(dt, 0.05);
      if (one.mood !== "rushes") {
        if (drags.delete(one) && one.mood === "sleepy" && time - dashed < BOOST.soon) one.left = BOOST.misses;
        continue;
      }
      const { from, faster, longer, aside } = BOOST.wake, way = Math.atan2(you.y - one.y, you.x - one.x), isBehind = isOn && !one.isBitten && Math.abs(wrap(way - one.heading)) < aside && Math.abs(wrap(Math.atan2(you.vy, you.vx) - way)) < aside;
      const long = (drags.get(one) ?? 0) + (isBehind ? dt : 0);
      drags.set(one, long);
      if (!isBehind || long < from) continue;
      one.x += one.vx * (faster - 1) * dt, one.y += one.vy * (faster - 1) * dt;
      if (long < from + longer) one.left += dt;
    }
  }

  return {
    trail,
    /** What somebody has kept of you hangs around the place to which you shoot out, so much by area. You can have all of it back. */
    spills(area: number): void {
      const { you, truth } = world, many = BELLY.pearls, x = you.x + 0.25 * you.vx, y = you.y + 0.25 * you.vy;
      if (area < 1e-6) return;
      for (let i = 0; i < many; i++) {
        const turn = 2.4 * i, far = (0.9 + 1.5 * Math.sqrt(i / many)) * you.width / SIDES.closes;
        if (trail.length >= BOOST.drops) trail.shift();
        const offX = far * Math.cos(turn), offY = clamp(0.7 * far * Math.sin(turn), (0.6 - y) / SIDES.closes, (truth.tall - 0.6 - y) / SIDES.closes);
        trail.push({ x, y, midX: x, midY: y, offX, offY, radius: (i % 2 ? 0.175 : 0.135) * you.width ** 0.65, colour: BOOST.colours[i % BOOST.colours.length]!, left: 1, seed: world.random(), gives: area / many, age: 0, stays: BELLY.stays, isLost: true });
      }
    },
    begin(): void { trail.length = 0, held = lost = since = 0, waits = 1, dashed = -9, isOn = false, isSpent = true, world.you.dash = 0, world.you.breath = 0; },
    /** `isFree`: you swim, and are in nobody. */
    step(wish: Wish | null, dt: number, isFree: boolean): void {
      const { you } = world, asks = !!wish?.dash, least = leastOf(world), has = clamp((you.full / least - 1.004) / 0.03);
      time += dt;
      // What was pressed before a run or in a belly has to be let go first.
      if (!asks) isSpent = false; else if (!isFree) isSpent = true;
      const holds = isFree && !isSpent && (asks || (isOn && held < BOOST.least));
      if (holds && !held) has > 0 ? ((isOn = true), /* The first pearl comes with the first push. */ (since = BOOST.every), say("begins")) : say("empty");
      held = holds ? held + dt : 0;
      if (isOn && !holds) isOn = false, say("ends");
      if (isOn && has <= 0) isOn = false, say("empty");
      if (isOn) waits = Math.max(0, waits - dt / BOOST.breath); else if (!asks) waits = Math.min(1, waits + dt / BOOST.fills);
      you.breath = has * waits;
      const to = isOn ? Math.sqrt(has) * mix(BOOST.weak, 1, smooth(0, 0.35, waits)) : 0;
      you.dash = to > you.dash ? Math.min(to, you.dash + dt / BOOST.up) : Math.max(to, you.dash - dt / BOOST.down);
      if (isOn) {
        if (you.dash > 0.5) dashed = time;
        const was = you.full, costs = mix(BOOST.costs[1], BOOST.costs[0], waits);
        you.full = Math.max(least, you.full * (1 - costs * you.dash * dt)), lost += was ** 2 - you.full ** 2;
        // As long as it only sputters on there are none.
        if (you.dash > 0.2 && (since += you.dash * dt) > BOOST.every) {
          const cos = noseX(you), sin = noseY(you), side = count % 2 ? 1 : -1, midX = you.x - SIDES.behind * you.width * cos, midY = you.y - SIDES.behind * you.width * sin, off = side * SIDES.aside * you.width, seed = world.random();
          if (trail.length >= BOOST.drops) trail.shift();
          // A large one, a small one, as on a string. Beside a small fish they are larger, or one would not see what they are.
          trail.push({ x: midX - off * sin, y: midY + off * cos, midX, midY, offX: -off * sin, offY: off * cos, radius: (count % 4 < 2 ? 0.175 : 0.120) * you.width ** 0.65, colour: BOOST.colours[count++ % BOOST.colours.length]!, left: 1, seed, gives: BOOST.worth * lost, age: 0, stays: BOOST.stays }), (lost = since = 0);
        }
      }
      hangs(dt), others(dt);
      // As wide as others take you for: at once when you grow, but late when a dash makes you smaller, so that what is food does not change with every one.
      you.like = time - dashed < BOOST.stays && you.width < you.like ? Math.min(1.1 * you.width, you.like + (you.width - you.like) * ease(dt, 4)) : you.width;
    },
    /** Moves you as long as it drives you: straight on when nothing else is wished. Tells whether it did. */
    swims(wish: Wish | null, dt: number, usual: number): boolean {
      const { you } = world, { dash } = you;
      if (dash < 0.02) return false;
      const x = wish?.x ?? 0, y = wish?.y ?? 0, asks = Math.hypot(x, y), own = SWIM.fast * quick(you.width), most = Math.max(usual, Math.min(usual * BOOST.faster, (BOOST.most * short()) / own));
      const much = smooth(0, 1, dash), speed = Math.hypot(you.vx, you.vy), way = asks > 0.35 ? Math.atan2(y, x) : Math.atan2(noseY(you), noseX(you)), from = speed > 0.3 * own ? Math.atan2(you.vy, you.vx) : way;
      const to = own * mix(usual * Math.min(1, asks), isOn ? most : usual * Math.min(1, asks) + (most - usual), much), goes = speed + (to - speed) * ease(dt, isOn ? 0.05 : 0.12), bends = mix(SWIM.most, BOOST.turns, much) / you.heavy * dt, now = from + clamp(wrap(way - from), -bends, bends);
      you.vx = goes * Math.cos(now), you.vy = goes * Math.sin(now), you.x += you.vx * dt, you.y += you.vy * dt, turn(you, dt);
      return true;
    },
  };
}
