import { FIGHTERS } from "../seas/stands.ts";
import type { GameEvent } from "../contract.ts";
import { clamp, ease, mix, noseX, noseY, smooth } from "../core.ts";
import { quick } from "./numbers.ts";
import { heavyOf, lies } from "./swim.ts";
import type { Swimmer, World } from "./world.ts";

// The fight at the end. The kraken hangs in the water at one side and does not come near. Its arms do, one at a time and each in its own way: one sees it come in, it rolls up its
// tip for a good second, reaches for where you are going to be, and when it has missed it lies there with a golden tip. Five of those bitten off, and it lets go of the last two.

/** Where an arm comes from, as an angle beside the way from the side opposite of the kraken: 0 from there, up or down from there. */
interface Way { readonly from: number; /** Seconds in which it rolls up its tip, and in which it reaches. */ readonly winds: number; readonly reach: number; /** So often it twitches first, as if it would reach, and rolls up again. */ readonly feints?: number }
export const KRAKEN = {
  arms: 7, bites: 5,
  /** So much larger than what one can swallow it is, with all of its arms: with each of them that it loses juice runs out of it, and it gets smaller. In the end it is as large as you can swallow. */
  swollen: 1.75, shrinks: 0.9,
  /** So far beside you its face is, that much farther for each arm that it has lost, so much lower than you, and how softly and fast it follows. */
  gap: 2.6, draws: 0.35, below: 0.9, soft: 0.8, fast: 8.5,
  /** Seconds until its first arm, between two arms, and after it had you. */
  first: 3.5, pause: 2.8, after: 5,
  /** Each in its turn: from the left, from above, slowly from below, with two feints, and the last one quickly. */
  ways: [{ from: 0.10, winds: 1.45, reach: 0.52 }, { from: -1.50, winds: 1.35, reach: 0.50 }, { from: 1.45, winds: 1.9, reach: 0.80 }, { from: -0.75, winds: 1.15, reach: 0.48, feints: 2 }, { from: 0.25, winds: 1.05, reach: 0.34 }] as readonly Way[],
  arm: { width: 1.9, half: 5.6, /** Seconds in which it comes in, and so far from you it stops, in units, and never nearer than that and half of you. */ comes: 1.3, stops: 4.7, least: 1.8, /** The middle of the curl is so far inside of the picture at least, and so far behind the tip and beside it. */ curl: 2.2, curls: [1.05, 0.92], /** It needs so much room between you and the edge. */ room: 4.4, /** So much of the time in which it rolls up it follows you. */ sets: 0.80, looks: 0.18, leads: 1.1, /** So far beyond where you are it reaches. */ beyond: 1.3, /** So near to its tip it gets hold of you, in units and in your widths. */ grabs: 0.50, wider: 0.42, /** When you flee from it it ends so far inside of the picture. */ ends: 0.9, /** And as it lies there it stays so far inside. */ drifts: 1.4, /** It lies there for so long, and so much of its length is gold. */ lies: 2.6, gold: 0.11, goes: 15, /** Unseen for so long it draws back. */ leaves: 0.8, /** So far beyond the edge its root is at least: it bends, and is thick there. */ hides: 5, /** So fast a feint, and so far. */ twitch: 0.42, feint: 1.3 },
  /** It has you: so long until it lets go. */
  has: 0.85,
  /** Then it flings you off: up, so many radians above level, and away from its face. So far that carries you, in units, and for that there has to be room. */
  up: 1.13, far: 6,
  /** Without its arms it reaches only so far from its middle to its end, in its widths: there one begins to stretch over it. */
  bare: 0.36,
  /** You have its tip between your lips: so long until it snaps off. */
  nips: 0.17,
  /** The tip that one bites off is so wide, in your widths. */
  tip: 0.62,
  /** Each time that it has caught you since your last bite it is easier: it rolls up for so much longer, looks so much less ahead, gets hold of you from so much nearer, and lies there so many seconds longer. At most so often. */
  mercy: { winds: 0.22, leads: 0.3, lies: 0.6, grabs: 0.12, most: 3 },
  flinch: 0.7, ends: 1.6,
} as const;
type State = "off" | "comes" | "winds" | "feints" | "reaches" | "lies" | "nips" | "goes" | "holds";
export interface Hooks { tell(event: GameEvent): void; /** You swallow the tip. */ eats(one: Swimmer): void; /** Its arm lets go of you, to there. */ lets(arm: Swimmer, x: number, y: number): void; /** Whether there is no wall there. */ isFree(x: number, y: number): boolean; /** It is beaten: from now on it is a great fish like any other. */ beaten(one: Swimmer): void }

export function createKraken(world: World, hooks: Hooks) {
  const { truth } = world, { arm: ARM } = KRAKEN;
  let body: Swimmer | null = null, arm: Swimmer | null = null, state: State = "off", since = 0, waits = 0, lost = 0, side = 1, hurt = 9, feints = 0, unseen = 0, mercy = 0, isOver = false, ended = 0;
  /** Which way the arm points, where its free end is, where that began and goes to, and how far it is rolled up, 0 to 1. */
  let slant = 1, way = 0, x = 0, y = 0, fromX = 0, fromY = 0, toX = 0, toY = 0, atX = 0, atY = 0, roll = 0;
  const isHere = (): boolean => !!truth.sea.isFight && truth.place === truth.sea.places.length - 1;
  const goes = (next: State): void => { state = next, since = 0; };
  const tell = (what: "comes" | "winds" | "reaches" | "misses" | "bitten" | "holds" | "ends"): void => hooks.tell({ kind: "arm", state: what, left: KRAKEN.bites - lost, x, y });
  /** So much shorter it is rolled up than stretched out. */
  const shorter = (): number => 2.67 * ARM.width * 0.64 * roll ** 0.78;
  /** How far it is from a place to the edge of the picture against the way in which the arm points. */
  function edge(px: number, py: number): number {
    const { view } = truth, cos = -Math.cos(way), sin = -Math.sin(way), sx = Math.abs(cos) < 1e-3 ? 1e9 : (view.x + Math.sign(cos) * 0.5 * view.wide - px) / cos, sy = Math.abs(sin) < 1e-3 ? 1e9 : (view.y + Math.sign(sin) * 0.5 * view.tall - py) / sin;
    return (slant = sx < sy ? Math.abs(cos) : Math.abs(sin)), Math.min(sx, sy);
  }
  /** Puts the arm where its free end is. Its root is never to be seen: when you swim to where it comes from it draws back. */
  function lay(dt: number): void {
    const one = arm!, cos = Math.cos(way), sin = Math.sin(way), long = 2 * ARM.half * ARM.width, root = long - shorter(), inside = edge(x, y) + ARM.hides / Math.max(0.3, slant) - root;
    if (inside > 0) x -= inside * cos, y -= inside * sin;
    const back = ARM.half * ARM.width - shorter(), wasX = one.x, wasY = one.y;
    one.x = x - back * cos, one.y = y - back * sin, one.vx = (one.x - wasX) / dt, one.vy = (one.y - wasY) / dt;
    one.pitch = one.heading = way, one.roll = one.side = 1, one.turning = 9, one.speed = Math.hypot(one.vx, one.vy), one.age += dt;
    one.shown = edge(x, y) > 0.4 && Math.abs(x - truth.view.x) < 0.5 * truth.view.wide && Math.abs(y - truth.view.y) < 0.5 * truth.view.tall ? one.shown + dt : 0;
  }
  function begins(): void {
    const { you } = world, next = KRAKEN.ways[Math.min(lost, KRAKEN.ways.length - 1)]!;
    // From the side opposite of it, or from above and below. On its own side it would come through itself.
    const turned = (up: number): number => (side > 0 ? up : Math.PI - up);
    way = turned(next.from);
    // Where there is no room for it, close to the surface or to the ground, it comes from the other side of the height.
    if (edge(you.x, you.y) < ARM.room) { const was = edge(you.x, you.y), first = way; way = turned(-next.from), edge(you.x, you.y) < was && (way = first); }
    unseen = 0, feints = next.feints ?? 0, roll = 0.3, atX = you.x, atY = you.y;
    const far = edge(you.x, you.y) + 1.5;
    x = you.x - far * Math.cos(way), y = you.y - far * Math.sin(way), fromX = far;
    world.creatures.push((arm = world.make({ kind: "arm", x, y, width: ARM.width, half: ARM.half, fit: "large", colour: 0, bitten: "ahead", isLed: true, thick: 0.3 }))), arm.mood = "hunts", goes("comes"), lay(1), arm.vx = arm.vy = 0, tell("comes");
  }
  /** Keeps a place so far inside of what one sees. */
  const inside = (px: number, py: number, by: number): readonly [number, number] => { const { x: vx, y: vy, wide, tall } = truth.view, w = 0.5 * wide - by, h = 0.5 * tall - by; return [clamp(px, vx - w, vx + w), clamp(py, vy - h, vy + h)]; };
  /** The tip where the middle of the curl is within what one sees: that lies behind the tip and beside it, because it rolls to one side. */
  const curled = (px: number, py: number, by: number): readonly [number, number] => { const [back, off] = ARM.curls, cos = Math.cos(way), sin = Math.sin(way), ox = -back * cos - off * sin, oy = -back * sin + off * cos, [cx, cy] = inside(px + ox, py + oy, by); return [cx - ox, cy - oy]; };
  /** Where it rolls up its tip: so far from you on its way, and always where one sees all of the curl. When it has no room there it goes aside, and never comes too near. */
  function place(far: number): readonly [number, number] {
    const { you } = world, cos = Math.cos(way), sin = Math.sin(way), least = ARM.least + 0.5 * you.width, [gx, gy] = curled(atX - far * cos, atY - far * sin, ARM.curl), dx = gx - you.x, dy = gy - you.y;
    if (Math.hypot(dx, dy) >= least) return [gx, gy];
    const along = clamp(dx * cos + dy * sin, -least, least), off = Math.sqrt(least * least - along * along), both = [1, -1].map((to) => curled(you.x + along * cos - to * off * sin, you.y + along * sin + to * off * cos, ARM.curl)), away = both.map(([bx, by]) => Math.hypot(bx - x, by - y) - 9 * Math.min(least, Math.hypot(bx - you.x, by - you.y)));
    return both[away[0]! <= away[1]! ? 0 : 1]!;
  }
  /** It goes there softly, and never so late that the edge would cut off the curl. */
  function follows(far: number, dt: number): void { const [gx, gy] = place(far); x += (gx - x) * ease(dt, 0.12), y += (gy - y) * ease(dt, 0.12), ([x, y] = curled(x, y, 0.9 * ARM.curl)); }
  const winding = (plan: Way): number => plan.winds * (1 + KRAKEN.mercy.winds * mercy), lying = (): number => ARM.lies + KRAKEN.mercy.lies * mercy;
  function leaves(isBitten: boolean): void { if (!arm) return; arm.mood = "swims", arm.part = 0, arm.fit = "large", isBitten && (arm.arms = 0), goes("goes"); }

  /** One step of the arm that is out just now. */
  function reaches(dt: number): void {
    const { you } = world, one = arm!, plan = KRAKEN.ways[Math.min(lost, KRAKEN.ways.length - 1)]!, cos = Math.cos(way), sin = Math.sin(way);
    since += dt, one.left -= dt;
    if (state === "comes") {
      atX += (you.x - atX) * ease(dt, 0.25), atY += (you.y - atY) * ease(dt, 0.25);
      const part = smooth(0, 1, since / ARM.comes), [gx, gy] = place(ARM.stops);
      x = mix(atX - fromX * cos, gx, part), y = mix(atY - fromX * sin, gy, part);
      if (since > ARM.comes) goes("winds"), one.mood = "winds", one.long = one.left = winding(plan), one.part = 0, tell("winds"), world.told.push({ kind: "seen", id: one.id });
    } else if (state === "winds") {
      one.part = clamp(since / winding(plan));
      if (one.part < ARM.sets) atX += (you.x - atX) * ease(dt, ARM.looks), atY += (you.y - atY) * ease(dt, ARM.looks);
      follows(ARM.stops + 0.7 * smooth(0, 1, one.part), dt), roll = mix(0.3, 1, smooth(0, 0.7, one.part));
      // It has rolled up its tip for all of its time, and one has seen that: only then. And it always reaches then, wherever you look.
      if (since < winding(plan) || one.shown < 1) return;
      fromX = x, fromY = y;
      const leads = ARM.leads * (1 - KRAKEN.mercy.leads * mercy);
      if (feints > 0) feints--, goes("feints");
      else goes("reaches"), one.mood = "rushes", toX = atX + you.vx * leads * plan.reach + ARM.beyond * cos, toY = atY + you.vy * leads * plan.reach + ARM.beyond * sin, tell("reaches");
    } else if (state === "feints") {
      const much = Math.sin(Math.PI * clamp(since / ARM.twitch));
      [x, y] = curled(fromX + ARM.feint * much * cos, fromY + ARM.feint * much * sin, 0.9 * ARM.curl), one.part = 1 - 0.55 * much, roll = 1 - 0.4 * much;
      if (since > ARM.twitch) goes("winds"), one.left = one.long = winding(plan), one.part = 0.5, atX = you.x, atY = you.y;
    } else if (state === "reaches") {
      const part = clamp(since / plan.reach), goes_ = smooth(0, 1, part);
      one.part = part, roll = 1 - 0.84 * smooth(0, 0.7, part), [x, y] = [mix(fromX, toX, goes_), mix(fromY, toY, goes_)], ([x, y] = inside(x, y, ARM.ends));
      if (you.safe <= 0 && !you.sockOf && !world.isOut && part > 0.15 && one.shown > 1 && Math.hypot(x - you.x, y - you.y) < (ARM.grabs + ARM.wider * you.width) * (1 - KRAKEN.mercy.grabs * mercy)) return holds();
      if (part >= 1) goes("lies"), one.mood = "sleepy", one.left = lying(), one.part = 0, one.fit = "sock", tell("misses"), (unseen = 0);
    } else if (state === "lies") {
      // It sinks a little, tired, and drifts along with you, so that one goes on seeing its gold.
      const [gx, gy] = inside(x, y, ARM.drifts);
      y -= 0.25 * dt, x += (gx - x) * ease(dt, 0.3), y += (gy - y) * ease(dt, 0.3), one.part = clamp(since / lying());
      if (isBitten()) return goes("nips");
      // Nobody waits for one that lies where one does not see it any more.
      const { view } = truth, gold = ARM.half * ARM.width * ARM.gold, seen = Math.abs(x - gold * cos - view.x) < 0.5 * view.wide && Math.abs(y - gold * sin - view.y) < 0.5 * view.tall;
      unseen = seen ? 0 : unseen + dt;
      if (since > lying() || unseen > ARM.leaves) leaves(false), (waits = unseen > 0 ? 0.6 : KRAKEN.pause);
    } else if (state === "nips") {
      // It is held there and pulled along, a moment later it gives way.
      const mouthX = you.x + 0.5 * you.width * noseX(you), mouthY = you.y + 0.5 * you.width * noseY(you);
      x += (mouthX - x) * ease(dt, 0.07), y += (mouthY - y) * ease(dt, 0.07), one.held = clamp(since / KRAKEN.nips);
      if (you.sockOf) return (one.held = 0), goes("lies");
      if (since >= KRAKEN.nips) one.held = 0, bite();
    } else if (state === "goes") {
      const fast = ARM.goes * smooth(0, 0.35, since);
      roll += (0.3 - roll) * ease(dt, 0.3), x -= fast * cos * dt, y -= fast * sin * dt;
      if (edge(x, y) < -1.2) { world.creatures.splice(world.creatures.indexOf(one), 1), (arm = null), goes("off"); return; }
    }
  }
  /** What is gold is what one can bite: anywhere along that, and not with your tail. */
  function isBitten(): boolean {
    const { you } = world, long = 2 * ARM.half * ARM.width * ARM.gold, cos = Math.cos(way), sin = Math.sin(way), mouthX = you.x + 0.45 * you.width * noseX(you), mouthY = you.y + 0.45 * you.width * noseY(you), along = clamp((x - mouthX) * cos + (y - mouthY) * sin, 0, long), dx = x - along * cos - mouthX, dy = y - along * sin - mouthY, far = Math.hypot(dx, dy);
    const ahead = (dx * noseX(you) + dy * noseY(you)) / (far || 1);
    return (ahead > -0.5 || far < 0.3 * you.width) && far < 0.55 * you.width + 0.25 && !you.sockOf;
  }
  function bite(): void {
    const { you } = world, one = body!;
    lost++, mercy = 0, hurt = 0, one.arms = KRAKEN.arms - lost, tell("bitten");
    // It is still before your lips, and goes in from there.
    const tip = world.make({ kind: "tip", x: x - 0.45 * you.width * Math.cos(way), y: y - 0.45 * you.width * Math.sin(way), width: KRAKEN.tip * you.width, half: 0.7, fit: "food", colour: 0, heading: way });
    world.creatures.push(tip), hooks.eats(tip), x -= 2 * ARM.half * ARM.width * ARM.gold * Math.cos(way), y -= 2 * ARM.half * ARM.width * ARM.gold * Math.sin(way), leaves(true), (waits = KRAKEN.pause);
    if (lost >= KRAKEN.bites) isOver = true, ended = 0;
  }
  /** Where it flings you: up into open water and a little away from its face, flatter just below the surface. Where a wall is in the way, the next way that is free. */
  function flings(): readonly [number, number] {
    const { you } = world, { up, far } = KRAKEN, flat = Math.min(up, Math.asin(clamp((truth.tall - 0.6 * you.width - you.y) / far)));
    const isOpen = (to: number): boolean => { for (let on = 0.75; on <= far; on += 0.75) if (!hooks.isFree(you.x - side * on * Math.cos(to), you.y + on * Math.sin(to))) return false; return true; };
    const to = [flat, 0.6 * flat, 0.2 * flat, Math.min(1.45, 1.3 * flat), Math.PI - flat].find(isOpen) ?? flat;
    return [-side * Math.cos(to), Math.sin(to)];
  }
  function holds(): void { mercy = Math.min(KRAKEN.mercy.most, mercy + 1), goes("holds"), arm!.mood = "hunts", arm!.part = 0, tell("holds"); }

  /** It hangs at its side with its face to you, and breathes. */
  function hangs(dt: number): void {
    const { you } = world, one = body!, flinches = hurt < KRAKEN.flinch ? 1.5 * Math.sin((Math.PI * hurt) / KRAKEN.flinch) : 0;
    hurt += dt, one.age += dt, one.left -= dt, one.heavy = heavyOf(one.width, one.half);
    const { width: nominal } = truth.sea.giant, whole = nominal * mix(KRAKEN.swollen, 1, one.arms! ? (0.6 * lost) / KRAKEN.bites : 1);
    one.width += (whole - one.width) * ease(dt, KRAKEN.shrinks);
    // On a narrow page one sees little more of it than its face.
    const least = 0.95 * one.width + 0.65 * you.width, beside = Math.max(least, Math.min(one.half * one.width + KRAKEN.gap, 0.5 * truth.view.wide - 0.3 * one.width));
    let wantX = you.x + side * (beside + KRAKEN.draws * lost + flinches), wantY = clamp(you.y - KRAKEN.below + 0.35 * Math.sin(0.9 * one.age), 0.62 * one.width, truth.tall - 0.7 * one.width), fast: number = KRAKEN.fast, soft: number = KRAKEN.soft;
    {
      const k = 1 / soft, dx = (wantX - one.x) * k, dy = (wantY - one.y) * k, far = Math.hypot(dx, dy), most = Math.min(1, (fast * quick(1)) / (far || 1));
      one.vx += (dx * most - one.vx) * ease(dt, 0.25), one.vy += (dy * most - one.vy) * ease(dt, 0.25), one.x += one.vx * dt, one.y += one.vy * dt;
      // Whoever swims at it only drives it ahead of them: nobody swims through it.
      const near = least - side * (one.x - you.x);
      if (near > 0) one.x += side * near * ease(dt, 0.09), one.vx = side * Math.max(side * one.vx, side * you.vx);
    }
    // Nobody swims past its face: all that is small keeps off from it.
    for (const other of world.creatures) if (!other.isLed && !other.heldBy && other.id !== you.sockOf) {
      const dx = other.x - one.x, dy = other.y - one.y, far = Math.hypot(dx / (1.15 * one.width + 0.6 * other.width), dy / (0.62 * one.width + 0.6 * other.width));
      if (far < 1) other.vx += ((dx / one.width) + 0.3 * -side) * (1.2 - far) * 40 * dt, other.vy += (Math.sign(dy) || 1) * (1.2 - far) * 40 * dt;
    }
    one.speed = Math.hypot(one.vx, one.vy), one.heading = side > 0 ? Math.PI : 0, one.mouth += (0 - one.mouth) * ease(dt, 0.06), lies(one, -side, clamp(0.12 * (you.y - one.y), -0.25, 0.25), dt);
  }
  return {
    /** All of that is as before the first arm. */
    begin(): void { body = arm = null, state = "off", since = lost = mercy = 0, hurt = 9, isOver = false, ended = 0; },
    /** One of its arms has you: you do not swim then. */
    get isHeld() { return state === "holds"; },
    /** Whether the fight is what goes on here. Otherwise the great fish comes and goes as in any sea. */
    step(dt: number): boolean {
      if (!isHere() || (isOver && !body)) return false;
      const { you, creatures } = world;
      if (!body) {
        // Nobody comes who is not ready yet, neither it nor its arms.
        if (!FIGHTERS.every(world.knows) || !world.knows(truth.sea.giant.kind)) return true;
        // It comes in at the side to which you do not swim, so that one sees it come.
        side = you.vx < -0.5 ? -1 : 1;
        const { giant: { kind, width: nominal, half = 0.9 } } = truth.sea, width = KRAKEN.swollen * nominal;
        body = world.make({ kind, width, half, x: truth.view.x + side * (0.5 * truth.view.wide + 1.2 * half * width), y: clamp(you.y, 0.7 * width, truth.tall - 0.8 * width), heading: side > 0 ? Math.PI : 0, roll: -side, side: -side, fit: "large", colour: 4, arms: KRAKEN.arms, isLed: true });
        creatures.push(body), truth.giant = { id: body.id, state: "body", since: 0, side: -side, of: kind }, world.told.push({ kind: "giant", state: "body" }), waits = KRAKEN.first;
      }
      truth.giant = { ...truth.giant, since: truth.giant.since + dt }, hangs(dt);
      if (state === "holds") {
        since += dt, arm!.age += dt, roll += (0.6 - roll) * ease(dt, 0.12), lay(dt);
        // It draws you along a little, and flings you off.
        const [px, py] = inside(x, y, ARM.ends);
        x += (px - x) * ease(dt, 0.2), y += (py - y) * ease(dt, 0.2);
        if (since > KRAKEN.has) { const one = arm!; leaves(false), hurt = 0, waits = KRAKEN.after, hooks.lets(one, ...flings()); }
        return true;
      }
      if (arm) reaches(dt), arm && (state as State) !== "holds" && lay(dt);
      else if (isOver) {
        // The last two let go by themselves, and it sinks.
        if ((ended += dt) > 0.5 && body.arms === KRAKEN.arms - lost) body.arms = 0, hurt = 0, tell("ends");
        if (ended > KRAKEN.ends) { const one = body; (one.isLed = false), (one.half = KRAKEN.bare), (body = null), hooks.beaten(one); return false; }
      } else if ((waits -= dt) < 0 && you.safe <= 0) begins();
      return true;
    },
  };
}
