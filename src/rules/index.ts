import { PULL } from "../contract.ts";
import type { Creature, GameEvent, Giant, Inside, Phase, Rules, Truth, Wish, You } from "../contract.ts";
import { clamp, dice, ease, smooth, TICK } from "../core.ts";
import { seaOf } from "../seas/index.ts";
import { swim, turn } from "./swim.ts";
import { createView, VIEW } from "./view.ts";

type Open<T> = { -readonly [K in keyof T]: T[K] };
type Swimmer = Open<Creature> & { vx: number; vy: number; toX: number; toY: number; age: number };

/** The game, without any picture. */
export function createRules({ seed, aspect, best = 0, width = 1 }: { readonly seed: number; readonly aspect: number; readonly best?: number; /** To begin larger, for a look at what comes late. */ readonly width?: number }): Rules {
  let random = dice(seed), ids = 0, left = 0, told: GameEvent[] = [], next = 0, before = 1;
  const lens = createView();
  const fresh = (more: Partial<Swimmer>): Swimmer => ({
    id: ++ids, kind: "bean", x: 0, y: 0, heading: 0, roll: 1, width: 1, speed: 0, bend: 0, colour: 0, fit: "food", mood: "swims", part: 0, heldBy: 0, held: 0, mouth: 0, seed: random(),
    vx: 0, vy: 0, toX: 0, toY: 0, age: 0, ...more,
  });
  let you: Swimmer & Open<You>;
  const creatures: Swimmer[] = [], truth = { phase: "waiting" as Phase, time: 0, since: 0, depth: 0, unit: 0.003, inside: null as Inside | null, giant: { id: 0, state: "far", since: 0 } as Open<Giant>, pull: 1, size: 0, best, view: lens.view, creatures } as unknown as Open<Truth>;

  function begin(from: number): void {
    random = dice(from), creatures.length = 0, told = [], next = 0;
    truth.sea = seaOf(0, from), truth.phase = "waiting", truth.time = truth.since = truth.depth = 0, truth.next = null, truth.unit = 0.003, truth.pull = 1;
    you = Object.assign(fresh({ kind: "you", colour: 4, y: 9, width }), { pearls: 3, row: 0, rush: 0, sockOf: 0, sock: 0 });
    truth.you = you;
    lens.put(you.x, you.y, you.width, truth.sea.tall);
  }

  /** The giant is in: you swell, and the picture goes back. */
  function pull(): void {
    truth.phase = "pulling", truth.since = 0, truth.next = seaOf(truth.depth + 1, truth.sea.seed), before = you.width, you.mouth = 0;
    told.push({ kind: "pull", sea: truth.next });
  }
  function pulling(): void {
    const { since } = truth;
    you.width = before * PULL ** smooth(0, VIEW.swells, since);
    swim(you, null, TICK);
    truth.size = you.width * truth.unit;
    truth.pull = lens.pull(smooth(0.6 * VIEW.swells, VIEW.pulls, since), you, before, before * PULL, truth.sea.tall);
    if (since < VIEW.pulls) return;
    // One is there: all numbers become small again, and the picture stays.
    const by = you.width;
    for (const one of [you, ...creatures]) one.x /= by, one.y /= by, one.vx /= by, one.vy /= by, one.speed /= by, one.width /= by;
    lens.shrink(by), creatures.length = 0;
    truth.unit *= by, truth.sea = truth.next!, truth.next = null, truth.depth++, truth.pull = 1, truth.phase = "running", truth.since = 0, next = 0.4;
    told.push({ kind: "arrived" });
  }

  /** A shoal comes in from just outside of what one sees. */
  function shoal(): void {
    const { sea, view } = truth, lives = sea.lives[0]!, side = random() < 0.5 ? -1 : 1, many = Math.round(lives.shoal[0] + random() * (lives.shoal[1] - lives.shoal[0]));
    const x = view.x + side * (0.5 * view.wide + 3), y = clamp(view.y + (random() - 0.5) * 0.8 * view.tall, 2, sea.tall - 2), colour = Math.floor(random() * sea.look.juices.length), way = side > 0 ? Math.PI : 0;
    for (let i = 0; i < many; i++) {
      const width = you.width * (lives.sizes[0] + random() * (lives.sizes[1] - lives.sizes[0]));
      creatures.push(fresh({ kind: lives.kind, x: x + side * 3 * random() * you.width, y: Math.max(1, y + 3 * (random() - 0.5) * you.width), heading: way, roll: Math.cos(way), width, colour, vx: Math.cos(way) * 1.2 }));
    }
  }

  function tick(wish: Wish | null): void {
    truth.time += truth.phase === "running" ? TICK : 0, truth.since += TICK;
    if (truth.phase === "pulling") return pulling();
    swim(you, wish, TICK);
    you.y = clamp(you.y, 0.8 * you.width, truth.sea.tall - you.width);
    if ((next -= TICK) < 0 && creatures.filter(({ heldBy }) => !heldBy).length < 14) next = 1.6, shoal();
    let near = 0;
    for (let i = creatures.length - 1; i >= 0; i--) {
      const one = creatures[i]!;
      one.age += TICK;
      if (one.heldBy) {
        // It goes in, floats and melts.
        one.held += TICK / (one.held < 1 ? 0.16 : 2.2);
        if (one.held >= 2) creatures.splice(i, 1);
        continue;
      }
      const drift = Math.sin(1.3 * one.age + 6.28 * one.seed);
      one.vx += (Math.sign(one.vx || 1) * 1.2 * you.width - one.vx) * ease(TICK, 0.5), one.vy = 0.5 * drift * one.width;
      one.x += one.vx * TICK, one.y += one.vy * TICK, turn(one, TICK, 0.2);
      if (Math.abs(one.x - truth.view.x) > 0.8 * truth.view.wide + 6) { creatures.splice(i, 1); continue; }
      const dx = one.x - you.x, dy = one.y - you.y, far = Math.hypot(dx, dy), ahead = (dx * Math.cos(you.heading) + dy * Math.sin(you.heading)) / (far || 1);
      if (ahead > 0.2) near = Math.max(near, clamp(1 - (far - 0.9 * you.width) / (1.6 * you.width)));
      if (far > 0.75 * you.width + 0.5 * one.width || ahead < 0.1) continue;
      (one.heldBy = you.id), (one.held = 0), (you.width *= (1 + 0.25 * (one.width / you.width) ** 2) ** (1 / 2));
      told.push({ kind: "gulp", id: one.id, of: one.kind, colour: one.colour, x: one.x, y: one.y, width: one.width, row: 0 });
    }
    // As long as there is no giant: whoever is so large has swallowed it.
    if (truth.phase === "running" && you.width > 4) return pull();
    you.mouth += (near - you.mouth) * ease(TICK, 0.05);
    truth.size = you.width * truth.unit;
    lens.follow(you, truth.sea.tall, TICK);
  }

  lens.shape(aspect), begin(seed);
  return {
    truth,
    step(dt, wish) {
      told = [];
      for (left = Math.min(0.25, left + dt); left > 0; left -= TICK) tick(wish);
      return told;
    },
    press() { if (truth.phase === "waiting") (truth.phase = "running"), told.push({ kind: "start" }); },
    shape: (to) => lens.shape(to),
    restart: begin,
  };
}
