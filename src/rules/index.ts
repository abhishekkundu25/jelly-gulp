import type { Solid } from "../seas/stands.ts";
import { FORMS, lasts } from "../contract.ts";
import { blames, guarded } from "../guard.ts";
import type { GameEvent, KindId, Kept, Rules, Truth, Wish, You } from "../contract.ts";
import { clamp, dice, ease, mix, noseX, noseY, smooth, TICK, wrap } from "../core.ts";
import { ALL, evening, seaOf } from "../seas/index.ts";
import { createBoost } from "./boost.ts";
import { createCrowd } from "./crowd.ts";
import { createGiant } from "./giant.ts";
import { createLesson } from "./lesson.ts";
import { parts } from "./parts.ts";
import { createPlaces, hereOf, leastOf } from "./places.ts";
import { createLevel } from "./level.ts";
import { think } from "./mind.ts";
import { BELLY, BUMP, EAT, FINDS, FIT, GIANT, HALF, THICK, HUNT, PLACES, LEVEL, quick, SOCK, within } from "./numbers.ts";
import { lies, swim, SWIM, turn } from "./swim.ts";
import { createView, VIEW } from "./view.ts";
import type { Me, Open, Swimmer, World } from "./world.ts";

/** Metres of one unit when a run begins: so long you are then. */
export const SMALL = 0.03;

/** The game, without any picture. */
export function createRules({ seed, aspect, best = 0, width = 1, runs = 9, kept, open = ALL, knows = () => true, leads = () => true }: { readonly seed: number; readonly aspect: number; readonly best?: number; /** To begin larger, for a look at what comes late. */ readonly width?: number; /** How many runs somebody has begun before: the very first one teaches. */ readonly runs?: number; /** A run that goes on. */ readonly kept?: Kept | null; /** So many seas are finished: after the last one the run rests. */ readonly open?: number; /** Which kinds may come already. */ readonly knows?: (kind: KindId) => boolean; /** Whether the next place or the next sea is ready. */ readonly leads?: (to: "place" | "sea", truth: Truth) => boolean }): Rules {
  /** Seconds of one step: about TICK, and always so that whole steps fill exactly the time of a picture. With a rest left over some pictures would get a step more or less than others, and everything would stutter. */
  let h = TICK as number;
  let ids = 0, before = 1, after = 1, size = 0, last = 0, quickly = 0, lastMeal = -9, bumped = -9, fromX = 0, carries = 0, fromY = 0, now = seed, isPressed = false, pressed = -9, fails = 0;
  const lens = createView(), flow: [number, number] = [0, 0];
  const world = { creatures: [], random: dice(seed), told: [] as GameEvent[] } as unknown as World;
  const make = (more: Partial<Swimmer>): Swimmer => ({
    pitch: 0, side: Math.cos(more.heading ?? 0) < 0 ? -1 : 1, turning: 9, heavy: 1, tipping: 0, pushX: 0, pushY: 0, aims: 0, isSet: false,
    id: ++ids, kind: "bean", x: 0, y: 0, heading: 0, roll: 1, width: 1, speed: 0, bend: 0, colour: 0, fit: "food", mood: "swims", part: 0, heldBy: 0, held: 0, mouth: 0, seed: world.random(),
    rests: more.width ?? 1, blows: 1, habit: undefined, eats: [], prey: 0, isLucky: false, meal: 2 + 4 * world.random(), isPast: false, shock: 0, hop: 0, cover: null, hasLooked: false, looks: 0, isBehind: false, isLed: false, blown: 0, lured: 0, stands: 0, home: null,
    vx: 0, vy: 0, age: 0, shoal: null, offX: 0, offY: 0, left: 0, long: 1, calm: 0, rushes: 0, hunts: false, flees: 0, half: HALF, thick: THICK, shown: 0, isSlow: false, isDrawn: false, ...more,
  });
  const { creatures } = world, truth = { inside: null, giant: { id: 0, state: "far", since: 0, side: 1, of: "" }, best, view: lens.view, creatures } as unknown as Open<Truth>;
  Object.assign(world, { truth, make, knows, leads: (to: "place" | "sea") => leads(to, truth), flow: (x: number, y: number, out: [number, number]) => giant.push(x, y, out) });
  const crowd = createCrowd(world), giant = createGiant(world), level = createLevel(world), places = createPlaces(world, crowd, lens.high), lesson = createLesson(world, crowd), boost = createBoost(world), tell = (event: GameEvent): void => { world.told.push(event), lesson.hears(event); };
  type Later = NonNullable<typeof parts.later>;
  let swarm: ReturnType<Later["createSwarm"]> | null = null, tables: ReturnType<Later["createTables"]> | null = null, ice: ReturnType<Later["createIce"]> | null = null, kraken: ReturnType<Later["createKraken"]> | null = null, waters: ReturnType<Later["createWaters"]> | null = null, tail: ReturnType<Later["createTail"]> | null = null;
  function joins(): void {
    const { later } = parts;
    if (!later || kraken) return;
    const roofs = (tables = later.createTables(world));
    tail = later.createTail(world), swarm = later.createSwarm(world), waters = later.createWaters(world, tell), ice = later.createIce(world, () => roofs.near, crowd.goes), kraken = later.createKraken(world, { tell, eats: (one) => (gulp(one), hold(EAT.greatHolds)), swallows: (one) => swallowed(one), beaten: (one) => giant.takes(one) });
  }
  let led = 0, looksTo = 0, looksFor = 0, looked = 0;
  let you: Me, bellies = 0, isLeft = false, fills = 0, holds = 0, holdsLong = 1, slowly = 1, sips = 0, rise = 0, newly = 0, hurries = 0, solids: readonly Solid[] | null = null;

  function begin(from: number): void {
    (now = from), (world.random = dice(from)), (creatures.length = 0), (last = quickly = 0), (lastMeal = bumped = pressed = -9), (isPressed = false), (world.rest = 0), (fails = 0);
    Object.assign(truth, { sea: seaOf(0, from), phase: "waiting", time: 0, since: 0, depth: 0, waits: 0, form: 0, next: null, unit: SMALL, pull: 1, pace: 1, juice: null, shade: 0, inside: null }), within(truth.sea), holds = sips = newly = 0;
    you = world.you = Object.assign(make({ kind: "you", colour: 2, y: 9, width, fit: "even" }), { pearls: 3, row: 0, rush: 0, safe: 0, sockOf: 0, sock: 0, dash: 0, breath: 0, full: width, like: width, swell: 0 } satisfies Partial<You> & { full: number; like: number; swell: number });
    boost.begin(), truth.trail = boost.trail, truth.you = you, truth.size = truth.now = you.width * SMALL;
    isLeft = false, bellies = runs, places.begin(width), crowd.clear(), giant.begin(), joins(), kraken?.begin(), ice?.begin(), swarm?.begin(), level.begin(), lesson.begin(runs === 0 && width === 1), crowd.first(lesson.now ? 3 : 1), lens.put(you.x, you.y, truth.tall);
  }
  /** Goes on where somebody has left. Who was near then is not, and for a moment nobody comes. */
  function goOn(from: Kept): void {
    begin(from.seed), lesson.begin(false), world.random = dice(from.seed + 31 * from.depth + Math.round(from.time)), creatures.length = 0;
    Object.assign(truth, { sea: seaOf(from.depth, from.seed), depth: from.depth, form: Math.min(FORMS, from.depth), unit: from.unit, time: from.time, size: from.size, now: from.unit * from.width ** (seaOf(from.depth, from.seed).scale.slow ?? 1) }), within(truth.sea), places.begin(from.width);
    you.width = you.full = you.like = Math.min(from.width, most()), you.y = clamp(from.y, 1.5 * from.width, truth.tall - 2 * from.width), you.pearls = from.pearls, you.colour = last = from.colour, you.row = from.row, you.safe = 3, world.rest = 6;
    crowd.clear(), giant.begin(), joins(), kraken?.begin(), ice?.begin(), swarm?.begin(), level.begin(from.hand), (isLeft = true), lens.put(you.x, you.y, truth.tall);
    if (open < ALL && from.depth >= open) rests();
  }

  /** There is no more sea yet, or that was the last one of all: one swims about in peace, and the run is kept. */
  function rests(): void { truth.phase = "rests", truth.since = 0, tell({ kind: "rests", isWon: open >= ALL, size: truth.size, time: truth.time }); }

  /** The beginning of the sea in which one is, as whoever has lost goes on: as large as one was then, in the form that one has, with all pearls. */
  /** Whoever has come as far as the last fight goes on where that begins. */
  const fresh = (): number => (truth.sea.isFight && truth.place === truth.sea.places.length - 1 ? 1.02 * hereOf(world).from : 1);
  const anew = (): Kept => ({ seed: now, depth: truth.depth, unit: truth.unit, time: truth.time, size: fresh() * truth.unit, width: fresh(), y: 9, pearls: 3, colour: you.colour, row: 0, hand: level.hand });
  function again(): void { runs++; if (truth.depth) goOn(anew()), start(); else begin((now + 1) | 0), start(); }

  /** Time runs slower for so many seconds. */
  const hold = (seconds: number): void => {
    if (seconds <= holds) return;
    // From as slow as it runs just now, without a jump.
    const part = holds > 0 ? Math.asin(Math.sin((Math.PI * holds) / holdsLong)) / Math.PI : 0;
    holdsLong = seconds, holds = seconds * (1 - part);
  };
  /** The most that a sea makes of you: a little more than its giant needs, and never more than you are after it. */
  const most = (): number => Math.min((EAT.full * truth.sea.giant.width) / FIT.sock, 0.99 * truth.sea.scale.grows);
  /** As wide as this from now on, but never too large for the sea. */
  const grow = (to: number): void => void (you.full = Math.max(you.full, Math.min(to, most())));

  /** How large somebody so wide truly is just now, in metres. */
  const real = (width: number): number => truth.unit * width ** (truth.sea.scale.slow ?? 1);
  const start = (): void => { (truth.phase = "running"), (truth.since = 0), tell({ kind: "start" }); };

  // ---- Eating
  function gulp(one: Swimmer): void {
    if (truth.phase === "waiting") start();
    (one.heldBy = you.id), (one.held = 0), (one.mood = "swims"), one.habit === "swarms" && swarm?.startles();
    quickly = truth.time - lastMeal < EAT.row ? quickly + 1 : 0, lastMeal = truth.time;
    // A small one counts for less, or a large one would do nothing but feast.
    const counts = clamp(one.width / you.width / 0.5, 0.15, 1);
    fills = quickly ? fills + counts : counts;
    const isFeast = fills >= EAT.feast, weight = clamp((one.width / you.width - 0.3) / 0.5);
    grow(Math.sqrt(you.full ** 2 + hereOf(world).feeds * EAT.grows * (isFeast ? EAT.counts : 1) * one.width ** 2));
    tell({ kind: "gulp", id: one.id, of: one.kind, colour: one.colour, x: one.x, y: one.y, width: one.width, row: quickly, weight, isFeast });
    if (isFeast) fills = 0, hold(EAT.feastHolds);
    if (you.rush > 0) return;
    you.row = one.colour === last ? you.row + counts : counts, last = you.colour = one.colour;
    if (you.row >= EAT.colour) you.row = 0, you.rush = EAT.rush, tell({ kind: "rush" });
  }
  /** The way from you to somebody: to the middle, or for food that is long to the place of it that is nearest to your mouth. */
  function nearest(one: Swimmer): readonly [number, number] {
    const dx = one.x - you.x, dy = one.y - you.y;
    if (one.fit !== "food" || one.half <= HALF) return [dx, dy];
    const cos = noseX(one), sin = noseY(one), long = (one.half - 0.5) * one.width, at = clamp((EAT.mouth * you.width * noseX(you) - dx) * cos + (EAT.mouth * you.width * noseY(you) - dy) * sin, -long, long);
    return [dx + at * cos, dy + at * sin];
  }
  /** Turns one that flies off towards somebody large that lies roughly in its way, rather one that is after you. */
  function helps(one: Swimmer, off: number): void {
    const way = Math.atan2(one.vy, one.vx);
    let least = Infinity;
    for (const other of creatures) {
      if (other.heldBy || other === giant.body || (other.fit !== "large" && other.fit !== "sock")) continue;
      const dx = other.x + 0.25 * other.vx - one.x, dy = other.y + 0.25 * other.vy - one.y, far = Math.hypot(dx, dy) , to = Math.atan2(dy, dx), aside = Math.abs(wrap(to - way)), worth = far * (other.mood === "winds" || other.mood === "rushes" || other.mood === "hunts" ? 0.5 : 1);
      if (far < BUMP.far && aside < BUMP.helps && worth < least) (least = worth), (one.vx = Math.cos(to) * off), (one.vy = Math.sin(to) * off);
    }
  }
  /** What is near to your mouth: food goes in, others are bumped, and a tail that glows can be had. */
  function meet(one: Swimmer, dt: number): number {
    if ((one.isBehind && one.fit !== "food") || (one.habit === "hangs" && tables?.near.some(({ id, kind }) => kind === "floe" && id === one.home?.id))) return 0;
    const w = you.width, wide = you.rush > 0 ? EAT.wider : 1, [dx, dy] = nearest(one), far = Math.hypot(dx, dy) || 1e-6, cos = noseX(you), sin = noseY(you);
    const mouthX = dx - EAT.mouth * w * cos, mouthY = dy - EAT.mouth * w * sin, off = Math.hypot(mouthX, mouthY) || 1e-6, ahead = (dx * cos + dy * sin) / far, half = 0.5 * one.width;
    if (one.fit === "food") {
      if (off < EAT.reach * w * wide + half) return gulp(one), 1;
      // Beside your body, as it lies: so far along it and so far off.
      const along = dx * cos + dy * sin, aside = dy * cos - dx * sin, gap = Math.hypot(along - clamp(along, EAT.tail * w, EAT.head * w), aside) - EAT.thick * w - half;
      if (gap < (along > 0.2 * w ? EAT.before : EAT.around) * w * wide) {
        // It comes along with you, round the outside and into the mouth.
        const isBeside = along < 0.4 * w, toX = isBeside ? along + w : EAT.mouth * w, toY = isBeside ? (Math.sign(aside) || 1) * (EAT.thick * w + 0.6 * half) : 0, away = Math.hypot(toX - along, toY - aside) || 1e-6, by = Math.min(1, (EAT.sucks * w * dt * (1 - newly)) / away), x = (toX - along) * by, y = (toY - aside) * by;
        one.x += you.vx * dt + x * cos - y * sin, one.y += you.vy * dt + x * sin + y * cos, one.vx = you.vx, one.vy = you.vy, one.isDrawn = true, one.isBehind = false;
        return 1;
      }
      const draws = EAT.draws * w * wide;
      if (ahead < 0.35 || off - half > draws) return 0;
      const pull = EAT.pull * (1 - newly) * quick(w) * (1 - (off - half) / draws) * dt;
      one.x -= (mouthX / off) * pull, one.y -= (mouthY / off) * pull;
      return clamp(1.3 * (1 - (off - half) / draws));
    }
    let open = 0;
    if (one.fit === "sock" && !you.sockOf) {
      // Its tail, seen from your mouth.
      const tailX = mouthX - one.half * one.width * noseX(one), tailY = mouthY - one.half * one.width * noseY(one), near = Math.hypot(tailX, tailY), isBehind = Math.abs(wrap(you.heading - one.heading)) < SOCK.aside, isStill = you.side === one.side && you.turning > SWIM.through * you.heavy && (one !== giant.body || !one.stands || one.turning > SWIM.through * one.heavy);
      if (isBehind) open = clamp(1 - (near / w - SOCK.near) / 1.4);
      // Not while you still turn round: in the middle of that your two sides would change places under the skin.
      if (isBehind && isStill && near < SOCK.near * w * wide + 0.12 * one.width) {
        (you.sockOf = one.id), (you.sock = 0), (fromX = you.x - one.x), (fromY = you.y - one.y), (carries = clamp((-(you.vx * fromX + you.vy * fromY) / (fromX ** 2 + fromY ** 2)) * (one === giant.body ? GIANT.stretch : SOCK.long), 0, 3)), tell({ kind: "sock", id: one.id, state: "begins" });
        return 1;
      }
    }
    // Two bodies, each a short rod with a round skin: they push each other away softly.
    const along = clamp(-dx * noseX(one) - dy * noseY(one), (one.thick - 0.01 - one.half) * one.width, (one.half - one.thick - 0.11) * one.width), gapX = -dx - along * noseX(one), gapY = -dy - along * noseY(one), gap = Math.hypot(gapX, gapY) || 1e-6, deep = 0.42 * w + one.thick * one.width - gap;
    if (deep > 0) {
      const share = world.isGuided ? 0.1 : one.width ** 2 / (one.width ** 2 + w ** 2), x = gapX / gap, y = gapY / gap, hits = (one.vx - you.vx) * x + (one.vy - you.vy) * y, by = Math.min(deep * ease(dt, 0.05), 6 * w * dt), gives = Math.min(by * (1 - share), 0.7 * w * dt);
      you.x += x * by * share, you.y += y * by * share, one.x -= x * gives, one.y -= y * gives;
      if (hits > 0 && one.fit === "even" && one.mood !== "flies") {
        // A toy: it flies off, and you hardly feel it.
        const off = BUMP.flies * quick(one.width) + BUMP.more * hits;
        you.vx += x * hits * (1 - BUMP.keeps), you.vy += y * hits * (1 - BUMP.keeps), one.vx = -x * off, one.vy = -y * off, one.mood = "flies", helps(one, off), one.left = BUMP.long, one.part = 0;
      } else if (hits > 0) you.vx += x * hits * share, you.vy += y * hits * share, one.pushX -= x * hits * (1 - share), one.pushY -= y * hits * (1 - share);
      if (hits > 1.5 * quick(w) && truth.time - bumped > 0.35) bumped = truth.time, tell({ kind: "bump", id: one.id, x: you.x - x * 0.42 * w, y: you.y - y * 0.42 * w, speed: hits });
    }
    return open;
  }

  // ---- Over somebody like a sock
  function stretch(dt: number): void {
    const one = creatures.find(({ id }) => id === you.sockOf), isGiant = one === giant.body;
    if (!one) return void ((you.sockOf = 0), (you.sock = 0));
    you.sock = Math.min(1, you.sock + dt / (isGiant ? GIANT.stretch : SOCK.long));
    // Its way there begins as fast as you come, and ends softly.
    const u = you.sock, part = carries * u * (1 - u) ** 2 + u * u * (3 - 2 * u), slow = SOCK.slow * quick(you.width) * (isGiant ? 0.3 : 1);
    one.mood = "sleepy", one.left = 1, one.part = you.sock;
    one.vx += (Math.cos(one.heading) * slow - one.vx) * ease(dt, 0.12), one.vy += (Math.sin(one.heading) * slow - one.vy) * ease(dt, 0.12), one.x += one.vx * dt, one.y += one.vy * dt, one.speed = Math.hypot(one.vx, one.vy);
    you.heading = wrap(you.heading + wrap(one.heading - you.heading) * ease(dt, 0.09)), lies(you, noseX(one), noseY(one), dt);
    you.x = one.x + fromX * (1 - part), you.y = one.y + fromY * (1 - part), you.vx = one.vx, you.vy = one.vy, you.speed = slow, you.mouth = 1;
    if (isGiant) parts.later?.pressesAside(world, one, dt);
    if (you.sock < 1) return;
    (you.sockOf = 0), (you.sock = 0), (one.heldBy = you.id), (one.held = 1);
    // You are where it was and as wide as your skin is over it. From there you settle.
    you.x = one.x, you.y = one.y, you.heading = one.heading, you.pitch = one.pitch, you.width = Math.max(you.width, SOCK.over * one.width);
    level.learns(LEVEL.sock), !isGiant && hold(EAT.greatHolds), tell({ kind: "sock", id: one.id, state: "done" });
    if (isGiant) return pull();
    grow(Math.sqrt(you.full ** 2 + hereOf(world).feeds * EAT.grows * (one.isPast ? SOCK.former : SOCK.hunter) * one.width ** 2)), you.colour = one.colour;
  }

  // ---- In a belly
  /** Not while it is still turning round: its mouth is not there yet. */
  const isCaught = (one: Swimmer): boolean => one.mood === "rushes" && one.turning > SWIM.through && one.shown > HUNT.stays && Math.hypot(one.x + (one.half - HUNT.mouth) * one.width * noseX(one) - you.x, one.y + (one.half - HUNT.mouth) * one.width * noseY(one) - you.y) < HUNT.catches * one.width + HUNT.wider * you.width;
  function swallowed(one: Swimmer): void {
    if (you.sockOf) tell({ kind: "sock", id: you.sockOf, state: "lost" }), (you.sockOf = 0), (you.sock = 0);
    const isFirst = bellies++ === 0, needs = isFirst ? BELLY.first : Math.max(BELLY.least, Math.round(BELLY.presses - BELLY.later * truth.depth - BELLY.larger * clamp(one.width / you.width - 1) - BELLY.eases * fails));
    truth.inside = { by: one.id, presses: 0, needs, left: isFirst ? 999 : BELLY.long }, (isPressed = false), (you.heldBy = one.id), (you.held = 0), (you.rush = 0), (you.row = 0);
    one.mood = "swims", one.part = 0;
    tell({ kind: "swallowed", by: one.id });
  }
  function leave(one: Swimmer, wish: Wish | null, isForward: boolean): void {
    const far = wish ? Math.hypot(wish.x, wish.y) : 0, x = !isForward && far > 0.1 ? wish!.x / far : noseX(one), y = !isForward && far > 0.1 ? wish!.y / far : noseY(one);
    truth.inside = null, (you.heldBy = 0), (you.held = 0), (you.safe = BELLY.safe), (world.rest = Math.max(BELLY.rest[isForward ? 1 : 0], hereOf(world).rests, (hereOf(world).once ?? 0) - (truth.depth ? 1e9 : truth.time))), (you.vx = BELLY.shoots * quick(you.width) * x), (you.vy = BELLY.shoots * quick(you.width) * y);
    // Whoever is near drifts off for a moment, so that one can breathe.
    for (const other of creatures) if (!other.heldBy && other.hunts && other.id !== giant.body?.id) other.mood = "sleepy", other.left = 1.4, other.calm = 3;
  }
  function inBelly(wish: Wish | null, dt: number): void {
    const inside = truth.inside!, one = creatures.find(({ id }) => id === inside.by)!;
    you.held = Math.min(1, you.held + dt / 0.18), you.mouth *= 1 - ease(dt, 0.1);
    const part = ease(dt, 0.06), x = one.x + 0.12 * one.width * (wish?.x ?? 0), y = one.y + 0.1 * one.width * (wish?.y ?? 0);
    you.x += (x - you.x) * part, you.y += (y - you.y) * part, you.vx = one.vx, you.vy = one.vy, turn(you, dt);
    if (isPressed) (truth.inside = { ...inside, presses: inside.presses + 1, left: inside.left - dt }), tell({ kind: "press", part: Math.min(1, (inside.presses + 1) / inside.needs) });
    else truth.inside = { ...inside, left: inside.left - dt };
    isPressed = false;
    if (one.isLed && truth.inside.presses >= inside.needs) {
      // The kraken does not burst. It opens its mouth, and you shoot out.
      fails = 0, level.learns(LEVEL.burst), leave(one, wish, true), (you.x = one.x + one.half * one.width * noseX(one)), (you.y = one.y), kraken?.frees(), tell({ kind: "spat", id: one.id, pearls: you.pearls });
    } else if (truth.inside.presses >= inside.needs) {
      grow(Math.min(BELLY.mostly * you.full, Math.sqrt(you.full ** 2 + BELLY.gives * one.width ** 2))), you.colour = one.colour;
      creatures.splice(creatures.indexOf(one), 1), leave(one, wish, false);
      truth.juice = { x: one.x, y: one.y, radius: BELLY.juice.wide * one.width, colour: one.colour, left: 1 }, hold(EAT.greatHolds);
      fails = 0, level.learns(LEVEL.burst), tell({ kind: "burst", id: one.id, of: one.kind, colour: one.colour, x: one.x, y: one.y, width: one.width });
    } else if (truth.inside.left <= 0) {
      const had = you.full ** 2;
      fails++, you.pearls--, you.full = Math.max(leastOf(world), you.full * BELLY.spat);
      leave(one, wish, true), (you.x = one.x + one.width * noseX(one)), (you.y = one.y + one.width * noseY(one)), (one.mood = "sleepy"), (one.left = 3), (one.calm = 6), one.isLed && kraken?.frees(), boost.spills(had - you.full ** 2);
      level.learns(LEVEL.spat), tell({ kind: "spat", id: one.id, pearls: you.pearls });
      if (you.pearls > 0) return;
      const isBest = truth.size > truth.best;
      if (isBest) truth.best = truth.size;
      (truth.phase = "over"), (truth.since = 0), tell({ kind: "over", size: truth.size, isBest });
    }
  }

  // ---- The giant is in: you swell, and the picture goes back
  function pull(): void {
    truth.phase = "pulling", truth.since = 0, truth.next = truth.depth + 1 === ALL && open >= ALL ? evening(now) : seaOf(truth.depth + 1, now), before = you.width, size = truth.size, after = truth.sea.scale.grows, you.rush = 0; if (truth.next.id === "evening") tell({ kind: "won", size: real(after), time: truth.time });
    you.pearls = 3, truth.form = Math.min(FORMS, truth.depth + 1), parts.later?.leaves(world, crowd.goes), tell({ kind: "pull", sea: truth.next });
    // In the rounds after the end one grows, and becomes nobody new.
    if (truth.depth < FORMS) tell({ kind: "evolve", to: truth.form });
  }
  function pulling(): void {
    const { since } = truth, way = since / (VIEW.pulls * lasts(truth.depth + 1));
    you.width = you.full = before * (after / before) ** smooth(0, VIEW.swells, way), you.mouth *= 1 - ease(h, 0.27);
    // So large it needs water below it.
    you.y += Math.max(0, 0.85 * you.width - you.y) * ease(h, 0.2);
    slowly += (0.3 - slowly) * ease(h, 0.12), swim(you, null, h), others(h, slowly);
    truth.now = Math.max(truth.now, mix(size, real(after), smooth(0, VIEW.swells, way)));
    truth.size = Math.max(truth.size, mix(size, real(after), smooth(0, VIEW.swells, way)));
    solids ??= parts.later?.awaits(truth.next!, you.x, after) ?? [], parts.later?.drifts(world, giant.body, solids, after, way, h), rise -= rise * ease(h, 0.3);
    truth.pull = lens.pull(lasts(truth.depth + 1) > 1 ? clamp((way - VIEW.waits) / (1 - VIEW.waits)) : way, you, after, truth.tall + rise, truth.next!);
    if (way < 1) return;
    // One is there: all numbers become small again, and the picture stays.
    const by = you.width;
    // Everybody has one true size, so whoever is near stays, as large as it was.
    for (let i = creatures.length - 1; i >= 0; i--) { const one = creatures[i]!; if (one.heldBy || one === giant.body) { creatures.splice(i, 1); continue; } for (const key of ["x", "y", "vx", "vy", "speed", "width", "offX", "offY", "pushX", "pushY"] as const) one[key] /= by; one.rests /= by, one.hunts = false, one.isPast = true, one.prey = 0, one.mood = "swims", one.part = 0; }
    you.x /= by, you.y /= by, you.vx /= by, you.vy /= by, you.speed /= by, you.width = you.full = you.like = 1, you.safe = 1.5, newly = 1, solids = null, rise /= by, boost.begin();
    truth.juice = null, lens.shrink(by), crowd.shrink(by), (last = -1), (you.row = 0);
    pressed = -9, truth.unit = real(by), truth.sea = truth.next!, within(truth.sea), truth.next = null, truth.depth++, places.begin(1), truth.pull = 1, truth.phase = "running", truth.since = 0;
    giant.begin(), joins(), ice?.begin(), swarm?.begin(), tell({ kind: "arrived" }), (truth.depth === ALL || (open < ALL && truth.depth >= open)) && rests();
  }

  /** Meals float and melt, all others swim. */
  function others(dt: number, slow: number): void {
    for (let i = creatures.length - 1; i >= 0; i--) {
      const one = creatures[i]!;
      if (one.heldBy && one.heldBy !== you.id) {
        // In somebody else: there it melts.
        const by = creatures.find(({ id }) => id === one.heldBy);
        one.held += dt / (one.held < 1 ? 0.14 : 0.4);
        if (!by || one.held >= 2) { creatures.splice(i, 1); continue; }
        const part = ease(dt, 0.06);
        one.x += (by.x + 0.1 * by.width * noseX(by) - one.x) * part + by.vx * dt, one.y += (by.y - one.y) * part + by.vy * dt, one.width = one.rests * Math.min(1, 2 - one.held);
      } else if (one.heldBy) {
        one.held += dt / (one.held < 1 ? EAT.in : EAT.melts);
        if (one.held >= 2) creatures.splice(i, 1);
      } else if (one !== giant.body && !one.isLed && one.id !== you.sockOf) {
        // One that fails is gone, and all others swim on.
        try { think(world, one, dt * slow); } catch (error) { blames(one.kind, error), creatures.splice(i, 1); }
      }
    }
  }

  /** One that flies hits somebody larger: that one is dazed, and shows its tail. */
  function knocks(): void {
    for (const one of creatures) {
      if (one.mood !== "flies" || one.heldBy) continue;
      const goes = Math.hypot(one.vx, one.vy);
      if (goes < 1.5 * quick(one.width)) continue;
      for (const other of creatures) {
        if (other === one || other.heldBy || other.isLed || other === giant.body || other.width < 1.2 * you.width || other.id === you.sockOf || other.id === truth.inside?.by) continue;
        const dx = one.x - other.x, dy = one.y - other.y, cos = noseX(other), sin = noseY(other), at = clamp(dx * cos + dy * sin, (0.5 - other.half) * other.width, 0.6 * other.width), x = dx - at * cos, y = dy - at * sin, far = Math.hypot(x, y) || 1e-6;
        if (far > 0.5 * (one.width + other.width) || one.vx * x + one.vy * y > 0) continue;
        one.vx = (x / far) * 0.6 * goes, one.vy = (y / far) * 0.6 * goes, other.pushX -= (x / far) * 0.3 * goes, other.pushY -= (y / far) * 0.3 * goes;
        other.mood = "sleepy", other.left = BUMP.daze, other.part = 0;
        tell({ kind: "knock", id: one.id, on: other.id, x: one.x - 0.5 * one.width * (x / far), y: one.y - 0.5 * one.width * (y / far) });
        break;
      }
    }
  }
  /** Juice that hangs in the water feeds whoever swims in it. */
  function drinks(dt: number): void {
    const { juice } = truth;
    if (!juice) return;
    const isIn = !truth.inside && Math.hypot(juice.x - you.x, juice.y - you.y) < juice.radius + 0.3 * you.width, { long, gives, takes, wide } = BELLY.juice, left = juice.left - dt / long - (isIn ? dt / takes : 0);
    if (isIn) {
      grow(Math.sqrt(you.full ** 2 + gives * (juice.radius / wide) ** 2 * (dt / takes)));
      if ((sips -= dt) < 0) sips = 0.25, you.colour = juice.colour, tell({ kind: "sip", x: you.x, y: you.y, colour: juice.colour });
    }
    truth.juice = left > 0 ? { ...juice, left } : null;
  }

  /** Whoever is about as large as you or larger keeps off from the others like that. */
  function apart(dt: number): void {
    const large = creatures.filter((one) => !one.heldBy && one.id !== you.sockOf && one.width > 0.8 * you.width && !one.isBehind && !one.isLed);
    for (let i = 0; i < large.length; i++) for (let j = i + 1; j < large.length; j++) {
      const a = large[i]!, b = large[j]!;
      if (a.prey === b.id || b.prey === a.id) continue;
      const dx = b.x - a.x, dy = (b.y - a.y) * 1.7, far = Math.hypot(dx, dy) || 1e-6, deep = 1.05 * (a.width + b.width) - far;
      if (deep <= 0) continue;
      const share = b.width ** 2 / (a.width ** 2 + b.width ** 2), by = Math.min(deep * ease(dt, 0.3), 2.4 * quick(1) * dt), x = (dx / far) * by, y = (dy / far) * by;
      a.x -= x * share, a.y -= y * share, b.x += x * (1 - share), b.y += y * (1 - share);
    }
  }

  function tick(wish: Wish | null): void {
    truth.since += h;
    if (truth.phase === "pulling") return pulling();
    const isRunning = truth.phase === "running", isGiant = !!you.sockOf && you.sockOf === giant.body?.id;
    if (isRunning) truth.time += h, world.rest -= h;
    // Going on to the next place it swells once and settles.
    const full = you.full * (1 + (you.swell > 0 ? PLACES.bulge * Math.sin((Math.PI * you.swell) / PLACES.swells) ** 2 : 0));
    you.swell -= h, you.width += (full - you.width) * ease(h, full > you.width ? EAT.swells : you.swell > 0 ? 0.2 : EAT.settles), you.rush = Math.max(0, you.rush - h), you.safe = Math.max(0, you.safe - h);
    if (truth.phase === "over") wish = null;
    // In a new sea you get into your stride softly.
    if (newly > 0) newly = Math.max(0, newly - h / 1.1), parts.later?.clears(world, giant.body, 1, newly, h), wish &&= { ...wish, x: wish.x * smooth(1.2, 0.5, newly), y: wish.y * smooth(1.2, 0.5, newly) };
    // It swims on by itself, calmly, where nothing of the page covers it.
    if (truth.phase === "rests") wish = { x: 0.3 * (Math.cos(you.heading) < 0 ? -1 : 1), y: clamp(0.4 * ((truth.sea.id === "evening" ? truth.tall - 1.6 : truth.view.y) - you.y), -0.3, 0.3) };
    boost.step(wish, h, isRunning && !truth.inside && !you.sockOf);
    if (truth.inside) inBelly(wish, h);
    else if (you.sockOf) stretch(h);
    else if (kraken?.isHeld) you.vx *= 1 - ease(h, 0.08), you.vy *= 1 - ease(h, 0.08), you.x += you.vx * h, you.y += you.vy * h, turn(you, h);
    else if (truth.sea.isOpen && parts.later!.isOut(you, truth.tall)) {
      const fast = parts.later!.fly(you, wish, truth.tall, h);
      if (fast) tell({ kind: "splash", x: you.x, y: truth.tall, speed: fast, width: you.width });
    } else {
      const usual = (you.rush > 0 ? SWIM.rush : 1) * (isRunning ? (ice?.step(wish, h) ?? 1) : 1);
      if (!boost.swims(wish, h, usual)) swim(you, wish, h, usual);
      giant.push(you.x, you.y, flow);
      you.x += flow[0] * h, you.y += flow[1] * h;
      if (truth.springs?.length) parts.later!.ride(you, truth.springs, truth.tall, h);
      if (truth.currents?.length) waters?.rides(parts.later!.carry(you, truth.currents, h), h);
      if (truth.sea.isOpen && isRunning) { const fast = parts.later!.breaches(you, truth.tall); if (fast) tell({ kind: "leap", x: you.x, y: truth.tall, speed: fast, width: you.width }); }
    }
    world.isOut = !!truth.sea.isOpen && parts.later!.isOut(you, truth.tall);
    if ((truth.phase as string) === "pulling") return;
    const low = 0.5 * you.width, high = truth.tall - 0.6 * you.width;
    if (!truth.inside && !world.isOut && (you.y < low || you.y > (truth.sea.isOpen ? truth.tall : high))) you.y = clamp(you.y, low, truth.sea.isOpen ? truth.tall : high), you.vy *= 0.8;
    const rushed = creatures.find(({ mood }) => mood === "rushes");
    if (isRunning) { level.step(h), lesson.step(h); const was = truth.place; places.step(h, !truth.inside && !you.sockOf); if (truth.place > was && truth.place === truth.sea.places.length - 1) giant.comes(); }
    slowly += ((isGiant ? 0.15 : you.sockOf ? SOCK.others : 1) - slowly) * ease(h, 0.12 + 0.5 * newly), others(h, slowly), isRunning && (kraken?.step(h) || giant.step(h)), crowd.step(h, !isRunning || !!truth.inside || isGiant, lesson.now);
    if (rushed?.mood === "sleepy" && !you.sockOf) level.learns(LEVEL.dodged);
    apart(h), guarded("the shoal", () => swarm?.step(h), undefined), guarded("the roofs", () => (tables ? tables.step(h, swarm?.hides ?? false, newly) : void (world.isHidden = world.isOut)), undefined), tail?.(giant.isReady ? giant.body : null, wish, h), knocks(), isRunning && drinks(h);
    let open = 0;
    // To swim is to play: nobody has to press for a new run. Only one that was left waits for that, or for `New`.
    if (truth.phase === "waiting" && !isLeft) {
      for (const one of [...creatures]) if (!one.heldBy && one.fit === "food") open = Math.max(open, meet(one, h));
      you.mouth += (open - you.mouth) * ease(h, 0.045);
      if (truth.phase === "waiting" && Math.hypot(you.x, you.y - 9) > you.width) start();
    }
    if (isRunning && !truth.inside) {
      for (let i = creatures.length - 1; i >= 0; i--) {
        const one = creatures[i]!;
        if (one.heldBy || one.isLed) continue;
        if (you.safe <= 0 && !isGiant && one.id !== you.sockOf && (one.fit === "large" || one.fit === "sock") && isCaught(one)) { swallowed(one); break; }
        if (!you.sockOf) open = Math.max(open, meet(one, h));
      }
      if (!you.sockOf && !truth.inside) you.mouth += (open - you.mouth) * ease(h, 0.045);
    }
    // Not what you are for a moment while you stretch or swell.
    truth.now = real(Math.min(you.width, you.full));
    if (isRunning) truth.size = Math.max(truth.size, truth.now);
    // One sees more of the sky while one is up there, and the view goes ahead to where a leap ends.
    const { view, tall } = truth, top = isRunning && truth.sea.isOpen && !truth.inside ? parts.later!.peak(you, tall) : 0;
    // Something above the water that one is to see: the picture goes up there by itself, if that takes only a little.
    const needs = (looksFor -= h) > 0 ? looksTo - you.y - 0.5 * view.tall : 0;
    looked += ((needs > 0 && !top ? Math.min(needs, FINDS.looks) * smooth(2.2 * FINDS.looks, 1.7 * FINDS.looks, needs) : 0) - looked) * ease(h, 0.5);
    // It sets out softly, however hard a jet throws one.
    led += ((top ? Math.max(0, top - 0.2 * view.tall - you.y) : 0) - led) * ease(h, 0.16);
    rise += (Math.max(looksFor > 0 ? looksTo - tall - VIEW.over * view.tall : 0, world.isOut || truth.sea.id === "evening" ? 0.25 * view.tall : 0, top && top - tall + 1.1 * you.width - 0.03 * view.tall) - rise) * ease(h, top ? 0.2 : 0.3), lens.follow(led > 0.01 ? { ...you, y: you.y + led, vy: 0 } : looked > 0.01 ? { ...you, y: you.y + looked } : you, tall + rise, h, (hurries += ((top ? 0.7 : 0) - hurries) * ease(h, 0.2)));
  }

  lens.shape(aspect), kept ? goOn(kept) : begin(seed);
  return {
    truth,
    step(dt, wish) {
      within(truth.sea);
      // While time runs slower the steps are shorter.
      truth.pace = holds > 0 ? 1 - (1 - EAT.slowest) * Math.sin((Math.PI * holds) / holdsLong) ** 2 : 1, holds = Math.max(0, holds - dt);
      const time = Math.min(0.25, dt) * truth.pace, steps = Math.max(1, Math.round(time / TICK));
      h = time / steps;
      Object.assign(truth, parts.later?.watersOf(truth)), waters?.sings();
      truth.springs = parts.later?.springsOf(truth.sea, truth.view.x - truth.view.wide, truth.view.x + truth.view.wide, truth.time, 1.1);
      for (let n = 0; n < steps && time > 0; n++) tick(wish);
      truth.dark = parts.later?.darkOf(truth, truth.next ? smooth(0.3, 0.95, truth.since / (VIEW.pulls * lasts(truth.depth + 1))) : 0, time);
      const { told } = world;
      world.told = [];
      return told;
    },
    press() {
      if (truth.inside) { if (truth.since - pressed > BELLY.apart) (isPressed = true), (pressed = truth.since); return; }
      if (truth.phase === "over") { if (truth.since < 0.35) return; return again(); }
      if (truth.phase === "waiting") start();
      // After the evening one swims on, through the seas that come round.
      if (truth.phase === "rests" && truth.since > 1.5 && open >= ALL) goOn(anew()), start();
    },
    shape: (to) => (within(truth.sea), lens.shape(to)),
    restart: (from) => (runs++, begin(from)),
    find({ calm = 0, push, looks, isFound }) {
      if (looks !== undefined) looksTo = looks, looksFor = 0.12;
      world.rest = Math.max(world.rest, calm);
      if (push) you.vx += push[0], you.vy += push[1];
      if (!isFound) return;
      you.safe = Math.max(you.safe, FINDS.safe);
      if (you.pearls < 3) you.pearls++; else grow(FINDS.grows * you.full);
    },
    keep: () => (truth.phase === "over" || truth.phase === "rests" ? anew() : truth.phase !== "running" && truth.phase !== "pulling" ? null : { seed: now, time: truth.time, size: truth.size, ...(truth.phase === "pulling" ? { depth: truth.depth + 1, unit: real(after), width: 1, y: 3 } : { depth: truth.depth, unit: truth.unit, width: you.full, y: you.y }), pearls: you.pearls, colour: you.colour, row: you.row, hand: level.hand }),
  };
}
