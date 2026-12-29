import { clamp, dice, ease, wrap } from "../core.ts";
import { HALF, quick, THICK } from "./numbers.ts";
import { hereOf } from "./places.ts";
import { face } from "./swim.ts";
import { between, type Swimmer, type World } from "./world.ts";

/** A great shoal that turns as one. Lengths in units, seconds. */
export const SWARM = {
  /** How far it reaches along and up, and how fast it goes. */
  long: 5.2, high: 3.0, fast: 1.25,
  /** Room that they leave around you and around hunters, in widths: along the body and across. */
  parts: [2.3, 1.45],
  /** Whoever is calmer than this (widths a second) in its midst for so long is hidden there, and takes it along. */
  calm: 4.6, takes: 0.5, follows: 0.8,
  /** Whoever darts about in it or eats of it startles it: it bursts apart, and is together again after so many seconds. */
  darts: 6.4, scares: 2.6, wide: 1.7, /** So much of that is one bite. */ bites: 0.24, /** So often one more joins it from beyond the edge. */ joins: 0.35,
  /** It turns after so many seconds, and that runs through it from its head to its tail. */
  turns: [5, 9], ripple: 0.09,
} as const;

/** The great shoal of a place (`habit: "swarms"`): there is always one about. It makes room for you, and in its midst nobody finds you. */
export function createSwarm(world: World) {
  let x = 0, y = 0, side = 1, toSide = 1, next = 5, scare = 0, calm = 0, wave = 0, many = 0, joins = 0, own = dice(1);
  const { truth } = world, all = (): Swimmer[] => world.creatures.filter(({ habit, heldBy }) => habit === "swarms" && !heldBy);
  /** Fills it up as long as nobody sees it. */
  function fill(members: readonly Swimmer[], dt: number): void {
    const lives = hereOf(world).lives.find(({ habit }) => habit === "swarms");
    if (!lives || !world.knows(lives.kind)) return;
    const { view, sea } = truth, { creatures, random } = world, most = lives.shoal[1], wide = 0.5 * view.wide + SWARM.long + 2;
    if (!members.length) side = toSide = random() < 0.5 ? 1 : -1, x = view.x - side * wide, y = clamp(world.you.y + between(random, [-2, 2]), 4, truth.tall - 4), many = 0, wave = 9;
    const isSeen = Math.abs(x - view.x) < wide - 1;
    if (isSeen && (joins -= dt) > 0) return;
    joins = SWARM.joins;
    const colour = Math.floor(random() * sea.look.juices.length);
    for (let i = members.length; i < (isSeen ? Math.min(most, members.length + 1) : most); i++) {
      const n = many++ % most, r = Math.sqrt((n + 0.5) / most), a = 2.39996 * n, offX = SWARM.long * r * Math.cos(a), offY = SWARM.high * r * Math.sin(a);
      creatures.push(world.make({ kind: lives.kind, x: isSeen ? view.x + Math.sign(x - view.x || 1) * (0.5 * view.wide + 1.5) : x + offX, y: y + offY, offX, offY, width: between(random, lives.sizes), colour: random() < 0.7 ? colour : Math.floor(random() * sea.look.juices.length), heading: side > 0 ? 0 : Math.PI, roll: side, habit: "swarms", eats: [], flees: lives.flees ?? 0, half: lives.half ?? HALF, thick: THICK, fit: "food" }));
    }
  }
  return {
    /** Whether you are hidden in its midst. */
    get hides(): boolean { return calm > SWARM.takes; },
    begin(): void { const left = all(); own = dice(truth.sea.seed + 11), scare = calm = 0, many = left.length, x = left.reduce((sum, one) => sum + one.x, 0) / (left.length || 1), y = left.reduce((sum, one) => sum + one.y, 0) / (left.length || 1); },
    step(dt: number): void {
      const { you, creatures } = world, { view, tall } = truth, members = all();
      if (!truth.inside && truth.phase === "running") fill(members, dt);
      if (!members.length) return void (calm = 0);
      const speed = Math.hypot(you.vx, you.vy), w = you.width, isIn = Math.hypot((you.x - x) / SWARM.long, (you.y - y) / SWARM.high) < 0.75 && members.length > 9 && !truth.inside && !you.sockOf;
      if (isIn && (speed > SWARM.darts * quick(w) || you.dash > 0.4)) scare = 1;
      scare = Math.max(0, scare - dt / SWARM.scares), calm = isIn && scare < 0.35 && speed < SWARM.calm * quick(w) ? calm + dt : Math.max(0, Math.min(calm, SWARM.takes + 0.2) - 2 * dt);
      // It goes to and fro through the picture, and with you as long as you are in it.
      const isWith = calm > SWARM.takes;
      if ((next -= dt) < 0 || (toSide * (x - view.x) > 0.42 * view.wide && next < 4)) next = between(own, SWARM.turns), toSide = toSide * (x - view.x) > 0 ? -toSide : toSide, wave = 0;
      if (isWith && Math.abs(you.vx) > 0.8 && Math.sign(you.vx) !== toSide) toSide = Math.sign(you.vx), wave = 0, next = 5;
      wave += dt, side += (toSide - side) * ease(dt, 0.35);
      const goes = SWARM.fast * quick(1), toY = clamp(you.y + 2.6 * Math.sin(0.31 * truth.time), 3.6, tall - 3.6);
      x += (isWith ? you.vx : side * goes) * dt + (isWith ? (you.x - x) * ease(dt, SWARM.follows) : 0), y += isWith ? you.vy * dt + (you.y - y) * ease(dt, SWARM.follows) : clamp(0.25 * (toY - y), -0.9, 0.9) * dt;
      const large = [you as Swimmer, ...creatures.filter(({ hunts, heldBy, fit }) => hunts && !heldBy && fit !== "food")].filter((one) => Math.abs(one.x - x) < SWARM.long + 5);
      for (const one of members) {
        const wide = 1 + (SWARM.wide - 1) * scare, sways = 1.7 * one.age + 6.28 * one.seed;
        let toX = x + wide * one.offX + 0.14 * Math.sin(0.8 * sways), up = y + wide * one.offY + 0.12 * Math.sin(sways);
        for (const { x: atX, y: atY, width, heading } of large) {
          const dx = toX - atX, dy = up - atY, cos = Math.cos(heading), sin = Math.sin(heading), along = (dx * cos + dy * sin) / (SWARM.parts[0] * width), across = (dy * cos - dx * sin) / (SWARM.parts[1] * width), far = Math.hypot(along, across) || 1e-3;
          if (far < 1) { const more = 1 / far; toX = atX + (cos * along * SWARM.parts[0] - sin * across * SWARM.parts[1]) * width * more, up = atY + (sin * along * SWARM.parts[0] + cos * across * SWARM.parts[1]) * width * more; }
        }
        const k = 3.2, most = (scare > 0.2 ? 6.5 : 4.2) * quick(one.width), baseX = isWith ? you.vx : side * goes, baseY = isWith ? you.vy : 0;
        one.vx += (baseX + clamp(k * (toX - one.x), -most, most) - one.vx) * ease(dt, 0.16), one.vy += (baseY + clamp(k * (up - one.y), -most, most) - one.vy) * ease(dt, 0.16);
        one.x += one.vx * dt, one.y = clamp(one.y + one.vy * dt, 0.6 * one.width, tall - 0.6 * one.width), one.speed = Math.hypot(one.vx, one.vy);
        // The turn runs through it from its head to its tail.
        const isTurned = wave > SWARM.ripple * (SWARM.long - toSide * -one.offX), to = isTurned ? toSide : -toSide, tilt = clamp(0.35 * one.vy, -0.5, 0.5);
        face(one, to > 0 ? tilt : wrap(Math.PI - tilt), dt);
        one.mood = scare > 0.5 ? "flees" : "swims", one.part = scare;
      }
    },
    /** One of it was eaten. */
    startles(): void { scare = Math.min(1, scare + SWARM.bites); },
  };
}
