import { clamp } from "../core.ts";
import { groundAt, homesIn } from "../seas/ground.ts";
import { solidsIn } from "../seas/stands.ts";
import { parts } from "./parts.ts";
import type { Habit, Lives } from "../contract.ts";
import type { Lesson } from "./lesson.ts";
import { CROWD, FIT, HALF, THICK, quick, short } from "./numbers.ts";
import { wander } from "./mind.ts";
import { fitTo, hereOf } from "./places.ts";
import { between, type Shoal, type World } from "./world.ts";

/** The first beans and the first shoal of a life have one colour, so the first row of five comes by itself. */
const TAUGHT = 1;
/** `past`: the one that you have just outgrown. */
type Role = "food" | "even" | "large" | "hunter" | "past";
/** How fast a shoal goes about, by what it does all day. */
const moves: [number, number] = [0, 0];
const GOES: Readonly<Record<Habit, number>> = { drifts: 0.28, hops: 0.7, schools: 1.5, peeks: 0, lurks: 0.6, lures: 0.3, patrols: 1.9, glides: 1.1, floats: 0.9, hangs: 0, swarms: 0 };
const middle = ({ sizes }: Lives): number => 0.5 * (sizes[0] + sizes[1]);

/** Sees to it that there is always something, and never a crowd: shoals with quiet water between. Everybody is as large as its kind is; which kinds come follows how large you are. */
export function createCrowd(world: World) {
  let shoals: Shoal[] = [];
  /** The last sea in which you have met the great fish of the one before. */
  let met = 0;
  const since: Record<Role, number> = { food: 9, even: 9, large: 9, hunter: 9, past: 9 };
  let looks = 0, hungry = 0, baits = 0;
  /** So many of the last great fish are about. */
  const greats = (): number => { const kinds = hereOf(world).lives.filter(({ wasGreat }) => wasGreat).map(({ kind }) => kind); return world.creatures.filter(({ kind, heldBy }) => !heldBy && kinds.includes(kind)).length; };
  /** The kinds of the place of your size that are that to you just now. Who hops comes only where one sees the ground, and who is at home somewhere comes by itself. */
  function kindsOf(role: Role, isTaught: boolean): { readonly one: Lives; readonly ratio: number }[] {
    const { truth: { view }, you: { width } } = world;
    if (role === "past") { const { sea, place } = world.truth; return hereOf(world).lives.filter(({ kind }) => kind === sea.places[place - 1]?.fears).map((one) => ({ one, ratio: 1 })); }
    const great = greats();
    return hereOf(world).lives.filter(({ wasGreat }) => !wasGreat || great < CROWD.great).filter(({ habit }) => habit !== "peeks" && habit !== "hangs" && habit !== "swarms" && (habit !== "hops" || view.y - 0.5 * view.tall < CROWD.low)).map((one) => ({ one, ratio: middle(one) / width })).filter(({ one, ratio }) => {
      const fit = fitTo(world, one.kind, middle(one), "food"), isLarge = fit === "large" || fit === "sock";
      return role === "hunter" ? !!one.hunts && isLarge && ratio <= CROWD.dares : role === "large" ? !one.hunts && isLarge && (!isTaught || ratio <= FIT.sock) : fit === role;
    });
  }
  /** One of them. Rather one that is worth something: the small ones stay, but come less often. */
  function kindOf(role: Role, isTaught: boolean): Lives | null {
    const some = kindsOf(role, isTaught).filter(({ one: { kind } }) => world.knows(kind)), hunters = world.creatures.filter((one) => one.eats.length && !one.isPast), worth = ({ one, ratio }: (typeof some)[number]): number => one.often * (role === "food" ? 0.25 + ratio : 1) * (role === "food" && hunters.some(({ eats }) => eats.includes(one.kind)) && !world.creatures.some(({ kind }) => kind === one.kind) ? CROWD.lures : 1);
    let at = world.random() * some.reduce((sum, one) => sum + worth(one), 0);
    return (some.find((one) => (at -= worth(one)) < 0) ?? some[0])?.one ?? null;
  }
  /** Brings some in just outside of the picture, rather from where you swim to. */
  function come(role: Role, how: "" | "ahead" | "slow" = "", bait?: { readonly lives: Lives; readonly side: number }): number {
    const { truth, truth: { view, sea }, you, random, creatures } = world, wide = 0.5 * view.wide, tall = 0.5 * view.tall, lives = bait?.lives ?? kindOf(role, !!how);
    if (!lives) return 0;
    // The more of them the larger you are: later one goes through a shoal and takes many at once.
    const { habit } = lives, isLow = habit === "hops", size = middle(lives), wants = role === "food" ? Math.round(between(random, lives.shoal) * clamp(0.55 / (size / you.width), 1, 1.8)) : role === "even" && !how && !habit && random() < 0.4 ? 2 : role === "large" ? between(random, lives.shoal) : 1, many = lives.wasGreat ? Math.min(Math.round(wants), CROWD.great - greats()) : wants, room = role === "food" ? 0.8 + 1.2 * size * Math.sqrt(many) : (Math.max(1.6, (lives.half ?? HALF) + 0.3) + (many > 1 ? 1.8 * Math.sqrt(many - 0.7) : 0)) * size;
    let x = 0, y = 0, best = -1;
    for (let i = 0; i < 5; i++) {
      const isAhead = random() < 0.75, goes = Math.hypot(you.vx, you.vy) > 1.5 * quick(you.width), isAcross = !goes || Math.abs(you.vx) * tall > Math.abs(you.vy) * wide * 0.7 || random() < 0.3;
      const side = goes && isAhead ? Math.sign(isAcross ? you.vx : you.vy) || 1 : random() < 0.5 ? -1 : 1;
      const atX = isAcross ? view.x + side * (wide + room) : view.x + (2 * random() - 1) * wide, atY = isAcross ? view.y + (2 * random() - 1) * 0.85 * tall : view.y + side * (tall + room);
      if (isLow ? !isAcross : (habit === "lurks" && atY > 10) || (habit === "lures" && atY > parts.later!.DARK.lure.high * truth.tall)) continue;
      if (!isLow && atY < 0.7 * size + 0.3 * room || atY > truth.tall - 0.7 * size - 0.3 * room) continue;
      let free = 30, y_ = atY;
      // Many come with a current that leads to where food is.
      if (role === "food" && truth.currents?.length && random() < 0.6) { const by = truth.currents.find((one) => one.leads === "food" && atX > one.from && atX < one.to); if (by) y_ = parts.later!.lineAt(by, atX)[0]; }
      for (const one of creatures) if (one.id !== world.truth.giant.id) free = Math.min(free, Math.hypot(one.x - atX, one.y - y_) - one.width);
      if (free > best) best = free, x = atX, y = isLow ? groundAt(atX) + 0.5 * size : y_;
    }
    const goes = you.vx < -0.5 ? -1 : you.vx > 0.5 ? 1 : Math.sign(Math.cos(you.heading)) || 1;
    // For the first run of a life: where you swim to, on your way.
    if (how) best = 9, x = view.x + goes * (wide + room), y = clamp(you.y + (role === "large" ? 0.2 : role === "hunter" ? 2.5 : role === "past" ? 1.2 : 0.4), 1.5 * size, truth.tall - 2 * size);
    if (bait?.side) best = 9, x = view.x + bait.side * (wide + room), y = groundAt(x) + 0.5 * size;
    if (best < (role === "food" ? 0.3 : 1.5)) return 0;
    // Across the picture, not at you.
    const isOn = how === "ahead" && role === "large", heading = isOn ? (goes > 0 ? 0 : Math.PI) : x > view.x + 0.6 * wide ? Math.PI : x < view.x - 0.6 * wide ? 0 : random() < 0.5 ? 0 : Math.PI, colours = sea.look.juices.length, colour = how && role === "food" ? TAUGHT : Math.floor(random() * colours), other = Math.floor(random() * colours);
    const shoal: Shoal = { x, y, heading, toHeading: heading, low: habit === "hops" ? 0 : 1.2 * size + 1, high: isLow ? 2 : habit === "lurks" ? 5.5 : habit === "drifts" ? 9 : 1e9, scare: 0, speed: isOn ? 2.4 * quick(size) : habit ? GOES[habit] * quick(size) * (0.8 + 0.4 * random()) : (role === "food" ? 0.9 : role === "hunter" ? 2 : 1.2) * quick(size) * (0.8 + 0.5 * random()), next: how ? 20 : 2 + 2 * random() };
    shoals.push(shoal), (since[role] = 0);
    let first = 0;
    for (let i = 0; i < many; i++) {
      // On rings, so that nobody lies on somebody else.
      const width = between(random, lives.sizes), a = 2.4 * i + random(), out = (many > 1 ? (habit === "schools" ? 0.85 : 0.95) : 0) * Math.sqrt(i + 0.3) * 1.5 * size;
      // Along the ground they sit beside each other.
      const offX = isLow ? 1.7 * size * (i - 0.5 * (many - 1)) + 0.6 * random() : 1.25 * out * Math.cos(a), offY = isLow ? 0 : 0.8 * out * Math.sin(a);
      const one = world.make({ kind: lives.kind, x: x + offX, y: y + offY, heading, roll: Math.sign(Math.cos(heading)), width, colour: role === "food" && !how && random() < 0.12 ? other : colour, isSlow: how === "slow", vx: Math.cos(heading) * shoal.speed, shoal, offX, offY, ...ways(lives), ...(habit === "lures" && { lit: 0 }), hunts: !!lives.hunts, isPast: !!lives.wasFeared, flees: lives.flees ?? 0, half: lives.half ?? HALF, fit: fitTo(world, lives.kind, width, "food"), calm: habit && !how ? 2 + 3 * random() : 0.5 });
      creatures.push(one), first ||= one.id;
    }
    return first;
  }
  const ways = ({ habit, eats = [], blows = 1, stands = 0, thick = THICK }: Lives) => ({ habit, eats, blows, stands, thick });
  /** Over each spring some sweets hang in the air, and come again after a while. In two of three floes some are frozen, until it breaks. */
  function hang(): void {
    const { truth, creatures, random } = world, { view, sea, springs = [] } = truth, lives = hereOf(world).lives.find(({ kind, habit }) => habit === "hangs" && world.knows(kind));
    if (lives && !springs.length) for (const { id, kind, x, under, long } of solidsIn(truth, view.x - view.wide, view.x + view.wide)) {
      // Through each cave of a wall a row of them.
      if (kind === "wall") {
        // Below each of its two upper blocks there is a cave, 0.16 of its height high, and it is as high as four times what it goes to one side.
        const high = 4 * long, cave = under - 0.08 * high, at = id * 10 + (under > 0.5 * high ? 1 : 2);
        if (under < 0.2 * high || Math.abs(x - view.x) < 0.5 * view.wide + long || creatures.some(({ home }) => home?.id === at)) continue;
        const colour = Math.floor(random() * sea.look.juices.length);
        for (let i = 0; i < lives.shoal[1]; i++) { const on = x + long * 1.5 * (i / (lives.shoal[1] - 1) - 0.5), y = cave + 0.3 * Math.sin(1.9 * i); creatures.push(world.make({ kind: lives.kind, x: on, y, width: between(random, lives.sizes), colour, home: { id: at, x: on, y, side: random() < 0.5 ? 1 : -1 }, half: lives.half ?? HALF, ...ways(lives), fit: "food" })); }
        continue;
      }
      if (kind !== "floe" || id % 3 === 0 || truth.cracks?.has(id) || Math.abs(x - view.x) < 0.5 * view.wide + long || creatures.some(({ home }) => home?.id === id)) continue;
      const many = lives.shoal[0] + Math.floor(random() * (lives.shoal[1] - lives.shoal[0] + 1)), high = truth.tall - under;
      for (let i = 0; i < many; i++) { const at = x + (i - 0.5 * (many - 1)) * Math.min(1.2, (1.5 * long) / many), y = under + high * (0.5 + 0.18 * (i % 2 ? 1 : -1)); creatures.push(world.make({ kind: lives.kind, x: at, y, width: between(random, lives.sizes), colour: Math.floor(random() * sea.look.juices.length), home: { id, x: at, y, side: random() < 0.5 ? 1 : -1 }, half: lives.half ?? HALF, ...ways(lives), fit: "food" })); }
    }
    if (lives) for (const { x, isJet } of springs) {
      const id = Math.round(x);
      if (Math.abs(x - view.x) < 0.5 * view.wide + 2 || creatures.some(({ home }) => home && Math.abs(home.x - x) < 3)) continue;
      const colour = Math.floor(random() * sea.look.juices.length);
      for (let i = 0; i < lives.shoal[1]; i++) { const width = between(random, lives.sizes), at = x + 1.1 * (i - 0.5 * (lives.shoal[1] - 1)), y = truth.tall + (isJet ? 3.4 : 1.6) - 0.5 * Math.abs(i - 0.5 * (lives.shoal[1] - 1)); creatures.push(world.make({ kind: lives.kind, x: at, y, width, colour, home: { id, x: at, y, side: 1 }, half: lives.half ?? HALF, ...ways(lives), fit: "food" })); }
    }
  }
  /** Whoever is at home between two stones is there before one sees them. */
  function settle(): void {
    hang();
    const { truth, creatures, random } = world, { view, sea } = truth, lives = hereOf(world).lives.find(({ habit }) => habit === "peeks");
    if (!lives || !world.knows(lives.kind)) return;
    for (const { id, x } of homesIn(truth, view.x - 0.5 * view.wide - 6.8, view.x + 0.5 * view.wide + 6.8)) {
      if (Math.abs(x - view.x) < 0.5 * view.wide + 5.6 || creatures.some(({ home }) => home?.id === id)) continue;
      const width = between(random, lives.sizes), side = id % 2 ? 1 : -1, y = groundAt(x) + 1.5 + 0.8 * random(), shoal: Shoal = { x, y, heading: 0, toHeading: 0, speed: 0, next: 99, low: 0, high: 1e9, scare: 0 };
      creatures.push(world.make({ kind: lives.kind, x, y, heading: side > 0 ? 0 : Math.PI, roll: side, width, colour: Math.floor(random() * sea.look.juices.length), shoal, home: { id, x, y, side }, isBehind: true, flees: lives.flees ?? 0, half: lives.half ?? HALF, ...ways(lives), fit: fitTo(world, lives.kind, width, "even") }));
    }
  }
  return {
    /** Whether anybody lives here who is that to you now. */
    has: (role: Role): boolean => kindsOf(role, true).length > 0,
    /** In a new place its hunter is soon there. */
    meets(): void { since.hunter = CROWD.gap.hunter - (hereOf(world).meets ?? 0); },
    clear(): void { met = 0, shoals = [], since.food = since.even = since.large = since.hunter = 9, looks = 0; },
    /** One more way that somebody goes. */
    goes(shoal: Shoal): Shoal { shoals.push(shoal); return shoal; },
    /** All is so many times smaller from now on. */
    shrink(by: number): void { for (const shoal of shoals) shoal.x /= by, shoal.y /= by, shoal.speed /= by ** 0.2, shoal.low /= by, shoal.high /= by; since.food = since.even = since.large = 99, since.hunter = 0; },
    come,
    /** One single meal before you, to begin with, or some one after the other. */
    first(many = 1): void {
      const { you } = world, all = hereOf(world).lives, lives = all.find(({ kind, hunts, habit }) => !hunts && habit !== "peeks" && world.knows(kind)) ?? all[0]!;
      for (let i = 0; i < many; i++) {
        const shoal: Shoal = { x: you.x + 0.36 * short() + 5.2 * i, y: you.y + (i % 2 ? -0.7 : 0.6), heading: Math.PI, toHeading: Math.PI, speed: 0.1, next: 30, low: 0, high: 1e9, scare: 0 };
        shoals.push(shoal), world.creatures.push(world.make({ kind: lives.kind, x: shoal.x, y: shoal.y, width: middle(lives), colour: TAUGHT, shoal, ...ways(lives), fit: "food" }));
      }
    },
    /** `only`: in a lesson nobody else comes but food. */
    step(dt: number, isCalm: boolean, only: Lesson): void {
      const { truth, truth: { view, sea, time, depth }, you, creatures, random } = world, w = you.width, wide = 0.5 * view.wide, tall = 0.5 * view.tall;
      for (const shoal of shoals) {
        wander(shoal, truth.tall, 1, random, dt);
        // The middle of a shoal goes with the water as they do, or they would swim back all the time.
        if (truth.currents?.length && parts.later!.driftAt(truth.currents, shoal.x, shoal.y, w, moves)) shoal.x += parts.later!.CURRENTS.others * moves[0] * dt, shoal.y += parts.later!.CURRENTS.others * moves[1] * dt;
      }
      if ((looks -= dt) < 0) looks = 0.4, settle();
      for (const role of ["food", "even", "large", "hunter"] as const) since[role] += dt;
      const count = { food: 0, even: 0, large: 0, hunter: 0 };
      let seen = 0;
      for (let i = creatures.length - 1; i >= 0; i--) {
        const one = creatures[i]!;
        if (one.heldBy || one.isLed || one.id === world.truth.giant.id || you.sockOf === one.id || world.truth.inside?.by === one.id) continue;
        const x = Math.abs(one.x - view.x) - wide, y = Math.abs(one.y - view.y) - tall, off = Math.max(x, y);
        // Whoever is far off is gone.
        if (off > (one.home ? (one.habit === "hangs" ? 16 : 7) : 9 + 1.5 * one.width)) { creatures.splice(i, 1); continue; }
        // Who is at home behind the stones, or in a great shoal, and whoever you once feared, is somebody besides.
        if (one.home || one.habit === "swarms") { if (off < 0 && one.habit === "swarms") seen++; continue; }
        const role = one.fit === "food" ? "food" : one.fit === "even" ? "even" : one.hunts ? "hunter" : "large";
        // A small one is not much of a meal any more.
        if (off < 5 && !(y > 0 && one.habit === "hops")) count[role] += role === "food" ? clamp(one.width / (0.4 * w), 0.25, 1) : 1;
        if (off < 0 && role === "food") seen++;
        if (one.shown > 0.6 && met < depth && hereOf(world).lives.some(({ kind, wasGreat, since }) => wasGreat && since === 1 && kind === one.kind)) met = depth;
      }
      if (shoals.length > 24) shoals = shoals.filter((shoal) => creatures.some((one) => one.shoal === shoal));
      if (isCalm || only === "beans" || only === "shoal") return;
      // Nothing to eat in sight: some come in where you see them, whatever waits beyond the edge.
      hungry = seen ? 0 : hungry + dt;
      if (hungry > CROWD.hungry && since.food > CROWD.hungry && creatures.length < CROWD.full) come("food");
      const isFirst = depth === 0 && sea.places.length === 1, { from, gap } = CROWD, late = (role: Exclude<Role, "food" | "past">): boolean => isFirst ? time > from[role] : depth > 0 || time > CROWD.meets;
      // Whoever lurks here is to be seen at its own hunt: when there is nobody for it some hop in on its side.
      if ((baits -= dt) < 0) {
        baits = 1;
        const lurks = creatures.find((one) => one.habit === "lurks" && one.hunts && one.shown > 0.5 && !one.prey), lives = lurks && kindsOf("food", true).find(({ one }) => lurks.eats.includes(one.kind) && world.knows(one.kind))?.one;
        if (lurks && lives && !creatures.some((one) => one.kind === lives.kind && one.shown)) come("food", "", { lives, side: Math.sign(lurks.x - view.x) || 1 }), baits = CROWD.baits, lurks.meal = 0;
      }
      if (since.food > gap.food && time > (isFirst ? 1.2 : 0) && (count.food < CROWD.food || (seen < 4 && count.food < CROWD.most))) come("food");
      if (only) return;
      if (since.even > gap.even && late("even") && count.even < (sea.places.length > 1 ? 1 : CROWD.even)) come("even");
      if (since.large > (depth ? gap.past : gap.large) && late("large") && count.large < (depth ? CROWD.past : CROWD.large)) {
        // The great fish that you have just swallowed you meet again in the next sea: until you have seen one, it comes on your way and shows you its tail.
        const great = met < depth && hereOf(world).lives.find(({ kind, wasGreat, since }) => wasGreat && since === 1 && world.knows(kind));
        great ? come("large", "ahead", { lives: great, side: 0 }) : come("large");
      }
      if (since.hunter > gap.hunter - CROWD.sooner * Math.min(1.5, world.much) && late("hunter") && count.hunter < (world.much > CROWD.second && sea.places.length === 1 ? 2 : hereOf(world).hunters)) come("hunter");
    },
  };
}
