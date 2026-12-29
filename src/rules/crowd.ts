import { clamp } from "../core.ts";
import type { Lives } from "../contract.ts";
import type { Lesson } from "./lesson.ts";
import { CROWD, FIT, HALF, quick, short } from "./numbers.ts";
import { wander } from "./mind.ts";
import { between, fitOf, type Shoal, type World } from "./world.ts";

/** The first beans and the first shoal of a life have one colour, so the first row of five comes by itself. */
const TAUGHT = 1;
type Role = "food" | "even" | "large" | "hunter";
const middle = ({ sizes }: Lives): number => 0.5 * (sizes[0] + sizes[1]);

/** Sees to it that there is always something, and never a crowd: shoals with quiet water between. Everybody is as large as its kind is; which kinds come follows how large you are. */
export function createCrowd(world: World) {
  let shoals: Shoal[] = [];
  const since: Record<Role, number> = { food: 9, even: 9, large: 9, hunter: 9 };
  /** A kind of this sea that is that to you just now, or none. Rather one that is worth something: the small ones stay, but come less often. */
  function kindOf(role: Role, isTaught: boolean): Lives | null {
    const { truth: { sea }, you: { width }, random } = world;
    const some = sea.lives.map((one) => ({ one, ratio: middle(one) / width })).filter(({ one, ratio }) => role === "food" ? ratio <= FIT.food : role === "even" ? ratio > FIT.food && ratio <= FIT.even : role === "large" ? !one.hunts && ratio > FIT.even && (!isTaught || ratio <= FIT.sock) : !!one.hunts && ratio > FIT.even && ratio <= CROWD.dares);
    const worth = ({ one, ratio }: (typeof some)[number]): number => one.often * (role === "food" ? 0.25 + ratio : 1);
    let at = random() * some.reduce((sum, one) => sum + worth(one), 0);
    return (some.find((one) => (at -= worth(one)) < 0) ?? some[0])?.one ?? null;
  }
  /** Brings some in just outside of the picture, rather from where you swim to. */
  function come(role: Role, how: "" | "ahead" | "slow" = ""): number {
    const { truth: { view, sea }, you, random, creatures } = world, wide = 0.5 * view.wide, tall = 0.5 * view.tall, lives = kindOf(role, !!how);
    if (!lives) return 0;
    // The more of them the larger you are: later one goes through a shoal and takes many at once.
    const size = middle(lives), many = role === "food" ? Math.round(between(random, lives.shoal) * clamp(0.55 / (size / you.width), 1, 1.8)) : role === "even" && !how && !lives.hunts && random() < 0.4 ? 2 : 1, room = role === "food" ? 0.8 + 1.2 * size * Math.sqrt(many) : Math.max(1.6, (lives.half ?? HALF) + 0.3) * size;
    let x = 0, y = 0, best = -1;
    for (let i = 0; i < 5; i++) {
      const isAhead = random() < 0.75, goes = Math.hypot(you.vx, you.vy) > 1.5 * quick(you.width), isAcross = !goes || Math.abs(you.vx) * tall > Math.abs(you.vy) * wide * 0.7 || random() < 0.3;
      const side = goes && isAhead ? Math.sign(isAcross ? you.vx : you.vy) || 1 : random() < 0.5 ? -1 : 1;
      const atX = isAcross ? view.x + side * (wide + room) : view.x + (2 * random() - 1) * wide, atY = isAcross ? view.y + (2 * random() - 1) * 0.85 * tall : view.y + side * (tall + room);
      if (atY < 0.7 * size + 0.3 * room || atY > sea.tall - 0.7 * size - 0.3 * room) continue;
      let free = 30;
      for (const one of creatures) if (one.id !== world.truth.giant.id) free = Math.min(free, Math.hypot(one.x - atX, one.y - atY) - one.width);
      if (free > best) best = free, x = atX, y = atY;
    }
    const goes = you.vx < -0.5 ? -1 : you.vx > 0.5 ? 1 : Math.sign(Math.cos(you.heading)) || 1;
    // For the first run of a life: where you swim to, on your way.
    if (how) best = 9, x = view.x + goes * (wide + room), y = clamp(you.y + (role === "large" ? 0.2 : role === "hunter" ? 2.5 : 0.4), 1.5 * size, sea.tall - 2 * size);
    if (best < 1.5) return 0;
    // Across the picture, not at you.
    const isOn = how === "ahead" && role === "large", heading = isOn ? (goes > 0 ? 0 : Math.PI) : x > view.x + 0.6 * wide ? Math.PI : x < view.x - 0.6 * wide ? 0 : random() < 0.5 ? 0 : Math.PI, colours = sea.look.juices.length, colour = how && role === "food" ? TAUGHT : Math.floor(random() * colours), other = Math.floor(random() * colours);
    const shoal: Shoal = { x, y, heading, toHeading: heading, speed: isOn ? 2.4 * quick(size) : (role === "food" ? 0.9 : role === "hunter" ? 2 : 1.2) * quick(size) * (0.8 + 0.5 * random()), next: how ? 20 : 2 + 2 * random() };
    shoals.push(shoal), (since[role] = 0);
    let first = 0;
    for (let i = 0; i < many; i++) {
      // On rings, so that nobody lies on somebody else.
      const width = between(random, lives.sizes), a = 2.4 * i + random(), out = (many > 1 ? 0.95 : 0) * Math.sqrt(i + 0.3) * 1.5 * size;
      const offX = 1.25 * out * Math.cos(a), offY = 0.8 * out * Math.sin(a);
      const one = world.make({ kind: lives.kind, x: x + offX, y: y + offY, heading, roll: Math.sign(Math.cos(heading)), width, colour: role === "food" && !how && random() < 0.12 ? other : colour, isSlow: how === "slow", vx: Math.cos(heading) * shoal.speed, shoal, offX, offY, hunts: !!lives.hunts, flees: lives.flees ?? 0, half: lives.half ?? HALF, stands: lives.stands ?? 0, pitch: lives.stands ?? 0, fit: fitOf(width / you.width, "even"), calm: 0.5 });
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
      const { you, truth: { sea } } = world, lives = sea.lives[0]!;
      for (let i = 0; i < many; i++) {
        const shoal: Shoal = { x: you.x + 0.36 * short() + 5.2 * i, y: you.y + (i % 2 ? -0.7 : 0.6), heading: Math.PI, toHeading: Math.PI, speed: 0.1, next: 30 };
        shoals.push(shoal), world.creatures.push(world.make({ kind: lives.kind, x: shoal.x, y: shoal.y, width: middle(lives), colour: TAUGHT, shoal, fit: "food" }));
      }
    },
    /** `only`: in a lesson nobody else comes but food. */
    step(dt: number, isCalm: boolean, only: Lesson): void {
      const { truth: { view, sea, time, depth }, you, creatures, random } = world, w = you.width, wide = 0.5 * view.wide, tall = 0.5 * view.tall;
      for (const shoal of shoals) wander(shoal, sea.tall, 1, random, dt);
      for (const role of ["food", "even", "large", "hunter"] as const) since[role] += dt;
      const count = { food: 0, even: 0, large: 0, hunter: 0 };
      let seen = 0;
      for (let i = creatures.length - 1; i >= 0; i--) {
        const one = creatures[i]!;
        if (one.heldBy || one.id === world.truth.giant.id || you.sockOf === one.id || world.truth.inside?.by === one.id) continue;
        const x = Math.abs(one.x - view.x) - wide, y = Math.abs(one.y - view.y) - tall, off = Math.max(x, y);
        // Whoever is far off is gone.
        if (off > 9 + 1.5 * one.width) { creatures.splice(i, 1); continue; }
        const role = one.fit === "food" ? "food" : one.fit === "even" ? "even" : one.hunts ? "hunter" : "large";
        // A small one is not much of a meal any more.
        if (off < 5) count[role] += role === "food" ? clamp(one.width / (0.4 * w), 0.25, 1) : 1;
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
