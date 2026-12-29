import { clamp } from "../core.ts";
import type { Lesson } from "./lesson.ts";
import { CROWD, HALF, PACE } from "./numbers.ts";
import { wander } from "./mind.ts";
import { between, fitOf, kindFor, type Shoal, type World } from "./world.ts";

type Role = "food" | "even" | "large" | "hunter";
/** How wide they are beside you. */
const WIDE: Record<Role, readonly [number, number]> = { food: [0.44, 0.70], even: [0.86, 1.15], large: [1.34, 1.62], hunter: [1.35, 2.3] };

/** Sees to it that there is always something, and never a crowd: shoals with quiet water between. */
export function createCrowd(world: World) {
  let shoals: Shoal[] = [];
  const since: Record<Role, number> = { food: 9, even: 9, large: 9, hunter: 9 };
  /** Brings some in just outside of the picture, rather from where you swim to. */
  function come(role: Role, how: "" | "ahead" | "slow" = ""): number {
    const { truth: { view, sea }, you, random, creatures } = world, wide = 0.5 * view.wide, tall = 0.5 * view.tall, w = you.width;
    const size = w * (how && role !== "food" && role !== "even" ? 1.38 : between(random, WIDE[role])), lives = kindFor(sea.lives, size, role === "hunter", random, role === "large" && how === "");
    const many = role === "food" ? Math.round(between(random, lives.shoal)) : role === "even" && !how && random() < 0.4 ? 2 : 1, room = role === "food" ? 2.2 * w : Math.max(2, (lives.half ?? 0) + 0.3) * size;
    let x = 0, y = 0, best = -1;
    for (let i = 0; i < 5; i++) {
      const isAhead = random() < 0.75, goes = Math.hypot(you.vx, you.vy) > 1.5 * PACE * w, isAcross = !goes || Math.abs(you.vx) * tall > Math.abs(you.vy) * wide * 0.7 || random() < 0.3;
      const side = goes && isAhead ? Math.sign(isAcross ? you.vx : you.vy) || 1 : random() < 0.5 ? -1 : 1;
      const atX = isAcross ? view.x + side * (wide + room) : view.x + (2 * random() - 1) * wide, atY = isAcross ? view.y + (2 * random() - 1) * 0.85 * tall : view.y + side * (tall + room);
      if (atY < 0.7 * size + 0.3 * room || atY > sea.tall - 0.7 * size - 0.3 * room) continue;
      let free = 30 * w;
      for (const one of creatures) if (one.id !== world.truth.giant.id) free = Math.min(free, Math.hypot(one.x - atX, one.y - atY) - one.width);
      if (free > best) best = free, x = atX, y = atY;
    }
    const goes = you.vx < -0.5 * w ? -1 : you.vx > 0.5 * w ? 1 : Math.sign(Math.cos(you.heading)) || 1;
    // For the first run of a life: where you swim to, on your way.
    if (how) best = 9 * w, x = view.x + goes * (wide + room), y = clamp(you.y + (role === "large" ? 0.2 : role === "hunter" ? 2.5 : 0.4) * w, 1.5 * size, sea.tall - 2 * size);
    if (best < 1.5 * w) return 0;
    // Across the picture, not at you.
    const isOn = how === "ahead" && role === "large", heading = isOn ? (goes > 0 ? 0 : Math.PI) : x > view.x + 0.6 * wide ? Math.PI : x < view.x - 0.6 * wide ? 0 : random() < 0.5 ? 0 : Math.PI, colours = sea.look.juices.length, colour = Math.floor(random() * colours), other = Math.floor(random() * colours);
    const shoal: Shoal = { x, y, heading, toHeading: heading, speed: isOn ? 2.4 * PACE * w : (role === "food" ? 0.9 : role === "hunter" ? 2 : 1.2) * PACE * w * (0.8 + 0.5 * random()), next: how ? 20 : 2 + 2 * random() };
    shoals.push(shoal), (since[role] = 0);
    let first = 0;
    for (let i = 0; i < many; i++) {
      // On rings, so that nobody lies on somebody else.
      const width = role === "food" ? size * (0.85 + 0.3 * random()) : size * (0.96 + 0.08 * random()), a = 2.4 * i + random(), out = (many > 1 ? 0.95 : 0) * Math.sqrt(i + 0.3) * 1.5 * size;
      const offX = 1.25 * out * Math.cos(a), offY = 0.8 * out * Math.sin(a);
      const one = world.make({ kind: lives.kind, x: x + offX, y: y + offY, heading, roll: Math.sign(Math.cos(heading)), width, colour: role === "food" && !how && random() < 0.12 ? other : colour, isSlow: how === "slow", vx: Math.cos(heading) * shoal.speed, shoal, offX, offY, hunts: role === "hunter", flees: lives.flees ?? 0, half: lives.half ?? HALF, fit: fitOf(width / w, "even"), calm: 0.5 });
      creatures.push(one), first ||= one.id;
    }
    return first;
  }
  return {
    clear(): void { shoals = [], since.food = since.even = since.large = since.hunter = 9; },
    /** All is so many times smaller from now on. */
    empty(): void { shoals = [], since.food = since.even = 9, since.large = since.hunter = 0; },
    come,
    /** One single meal before you, to begin with, or some one after the other. */
    first(many = 1): void {
      const { you, truth: { sea } } = world, w = you.width;
      for (let i = 0; i < many; i++) {
        const shoal: Shoal = { x: you.x + (5.2 + 4.4 * i) * w, y: you.y + (i % 2 ? -0.7 : 0.6) * w, heading: Math.PI, toHeading: Math.PI, speed: 0.1 * w, next: 30 };
        shoals.push(shoal), world.creatures.push(world.make({ kind: sea.lives[0]!.kind, x: shoal.x, y: shoal.y, width: 0.55 * w, colour: 1, shoal, fit: "food" }));
      }
    },
    /** `only`: in a lesson nobody else comes but food. */
    step(dt: number, isCalm: boolean, only: Lesson): void {
      const { truth: { view, sea, time, depth }, you, creatures, random } = world, w = you.width, wide = 0.5 * view.wide, tall = 0.5 * view.tall;
      for (const shoal of shoals) wander(shoal, sea.tall, w, random, dt);
      for (const role of ["food", "even", "large", "hunter"] as const) since[role] += dt;
      const count = { food: 0, even: 0, large: 0, hunter: 0 };
      let seen = 0;
      for (let i = creatures.length - 1; i >= 0; i--) {
        const one = creatures[i]!;
        if (one.heldBy || one.id === world.truth.giant.id || you.sockOf === one.id || world.truth.inside?.by === one.id) continue;
        const x = Math.abs(one.x - view.x) - wide, y = Math.abs(one.y - view.y) - tall, off = Math.max(x, y) / w;
        // Whoever is far off, or too small to be worth a look, is gone.
        if (off > 9 + 1.5 * one.width / w || (off > 1 && one.width < 0.12 * w)) { creatures.splice(i, 1); continue; }
        if (one.width < 0.16 * w) continue;
        const role = one.fit === "food" ? "food" : one.fit === "even" ? "even" : one.hunts ? "hunter" : "large";
        if (off < 5) count[role]++;
        if (off < 0 && role === "food") seen++;
      }
      if (shoals.length > 24) shoals = shoals.filter((shoal) => creatures.some((one) => one.shoal === shoal));
      if (isCalm || only === "beans" || only === "shoal") return;
      const isFirst = depth === 0, { from, gap } = CROWD, late = (role: Exclude<Role, "food">): boolean => !isFirst || time > from[role];
      if (since.food > gap.food && time > (isFirst ? 1.2 : 0) && (count.food < CROWD.food || (seen < 4 && count.food < CROWD.most))) come("food");
      if (only) return;
      if (since.even > gap.even && late("even") && count.even < CROWD.even) come("even");
      if (since.large > gap.large && late("large") && count.large < CROWD.large) come("large");
      if (since.hunter > gap.hunter - CROWD.sooner * Math.min(1.5, world.much) && late("hunter") && count.hunter < (world.much > CROWD.second ? 2 : 1)) come("hunter");
    },
  };
}
