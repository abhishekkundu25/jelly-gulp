import { CROWD } from "./numbers.ts";
import { wander } from "./mind.ts";
import { between, fitOf, kindFor, type Shoal, type World } from "./world.ts";

type Role = "food" | "even" | "large" | "hunter";
/** How wide they are beside you. */
const WIDE: Record<Role, readonly [number, number]> = { food: [0.3, 0.68], even: [0.86, 1.15], large: [1.34, 1.62], hunter: [1.35, 2.3] };

/** Sees to it that there is always something, and never a crowd: shoals with quiet water between. */
export function createCrowd(world: World) {
  let shoals: Shoal[] = [];
  const since: Record<Role, number> = { food: 9, even: 9, large: 9, hunter: 9 };
  /** Brings some in just outside of the picture, rather from where you swim to. */
  function come(role: Role): void {
    const { truth: { view, sea }, you, random, creatures } = world, wide = 0.5 * view.wide, tall = 0.5 * view.tall, w = you.width;
    const size = w * between(random, WIDE[role]) ** 1, lives = kindFor(sea.lives, size, role === "hunter", random);
    const many = role === "food" ? Math.round(between(random, lives.shoal)) : role === "even" && random() < 0.4 ? 2 : 1, room = role === "food" ? 2.2 * w : 2 * size;
    let x = 0, y = 0, best = -1;
    for (let i = 0; i < 5; i++) {
      const isAhead = random() < 0.75, goes = Math.hypot(you.vx, you.vy) > 1.5 * w, isAcross = !goes || Math.abs(you.vx) * tall > Math.abs(you.vy) * wide * 0.7 || random() < 0.3;
      const side = goes && isAhead ? Math.sign(isAcross ? you.vx : you.vy) || 1 : random() < 0.5 ? -1 : 1;
      const atX = isAcross ? view.x + side * (wide + room) : view.x + (2 * random() - 1) * wide, atY = isAcross ? view.y + (2 * random() - 1) * 0.85 * tall : view.y + side * (tall + room);
      if (atY < 0.7 * size + 0.3 * room || atY > sea.tall - 0.7 * size - 0.3 * room) continue;
      let free = 30 * w;
      for (const one of creatures) free = Math.min(free, Math.hypot(one.x - atX, one.y - atY) - one.width);
      if (free > best) best = free, x = atX, y = atY;
    }
    if (best < 1.5 * w) return;
    // Across the picture, not at you.
    const heading = x > view.x + 0.6 * wide ? Math.PI : x < view.x - 0.6 * wide ? 0 : random() < 0.5 ? 0 : Math.PI, colours = sea.look.juices.length, colour = Math.floor(random() * colours), other = Math.floor(random() * colours);
    const shoal: Shoal = { x, y, heading, toHeading: heading, speed: (role === "food" ? 0.9 : role === "hunter" ? 2 : 1.2) * w * (0.8 + 0.5 * random()), next: 2 + 2 * random() };
    shoals.push(shoal), (since[role] = 0);
    for (let i = 0; i < many; i++) {
      // On rings, so that nobody lies on somebody else.
      const width = role === "food" ? size * (0.85 + 0.3 * random()) : size * (0.96 + 0.08 * random()), a = 2.4 * i + random(), out = (many > 1 ? 0.95 : 0) * Math.sqrt(i + 0.3) * 1.5 * size;
      const offX = 1.25 * out * Math.cos(a), offY = 0.8 * out * Math.sin(a);
      creatures.push(world.make({ kind: lives.kind, x: x + offX, y: y + offY, heading, roll: Math.cos(heading), width, colour: role === "food" && random() < 0.3 ? other : colour, vx: Math.cos(heading) * shoal.speed, shoal, offX, offY, hunts: role === "hunter", flees: lives.flees ?? 0, fit: fitOf(width / w, "even"), calm: 0.5 }));
    }
  }
  return {
    clear(): void { shoals = [], since.food = since.even = since.large = since.hunter = 9; },
    /** All is so many times smaller from now on. */
    empty(): void { shoals = [], since.food = since.even = 9, since.large = since.hunter = 0; },
    come,
    /** One single meal before you, to begin with. */
    first(): void {
      const { you, sea } = { you: world.you, sea: world.truth.sea }, shoal: Shoal = { x: you.x + 5.2, y: you.y + 0.6, heading: 0, toHeading: 0, speed: 0.5, next: 3 };
      shoals.push(shoal);
      world.creatures.push(world.make({ kind: sea.lives[0]!.kind, x: shoal.x, y: shoal.y, width: 0.5, colour: 1, shoal, fit: "food" }));
    },
    step(dt: number, isCalm: boolean): void {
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
      if (isCalm) return;
      const isFirst = depth === 0, { from, gap } = CROWD, late = (role: Exclude<Role, "food">): boolean => !isFirst || time > from[role];
      if (since.food > gap.food && time > (isFirst ? 1.2 : 0) && (count.food < CROWD.food || (seen < 5 && count.food < CROWD.most))) come("food");
      if (since.even > gap.even && late("even") && count.even < CROWD.even) come("even");
      if (since.large > gap.large && late("large") && count.large < CROWD.large) come("large");
      if (since.hunter > gap.hunter && late("hunter") && count.hunter < (you.width > CROWD.second || depth > 0 ? 2 : 1)) come("hunter");
    },
  };
}
