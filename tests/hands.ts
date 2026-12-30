import { loadSeas } from "../src/seas/index.ts";
import { solidsIn } from "../src/seas/stands.ts";
import type { Creature, Rules, Truth, Wish } from "../src/contract.ts";
import { clamp, dice, noseX, smooth } from "../src/core.ts";
import { createHand } from "../src/hand/index.ts";

// They see walls and roofs only when the later levels are there, also where a script fetches nothing but this file.
void loadSeas();

/** A hand of code: what it wishes now. It presses by itself. */
export type HandOf = (rules: Rules, dt: number) => Wish | null;
/** The page that they play on. */
export const PAGE = { width: 1440, height: 900 };
/** Lets them play on another one, a phone say. */
export const plays = (width: number, height: number): void => void Object.assign(PAGE, { width, height });
const toSea = (x: number, y: number, { view }: Truth): readonly [number, number] => [view.x + (x / PAGE.width - 0.5) * view.wide, view.y + (0.5 - y / PAGE.height) * view.tall];

/** How somebody plays. Seconds, and points of the page. */
export interface Skill {
  /** What they see is so old, they think again so often, and their hand needs so long for a way. */
  readonly sees: number; readonly thinks: number; readonly moves: number;
  /** A way ends so much of itself too far or too short, and the hand trembles by so many points. */
  readonly over: number; readonly tremble: number;
  /** Presses a second in a belly, after so many seconds of wondering. */
  readonly taps: number; readonly wonders: number;
  /** They get out of the way of whoever hunts from so many units on, and of everybody large from so far. */
  readonly fears: number; readonly shuns: number;
  /** How far they go for a tail that glows, in units. 0: they do not know that. */
  readonly dares: number;
  /** Whether they go by the light on it, or only by what looks smaller to them, give or take so much. */
  readonly guesses: number;
  /** Whether they look for five of one colour. */
  readonly sorts: boolean;
}
const person: Skill = { sees: 0.24, thinks: 0.3, moves: 0.3, over: 0.12, tremble: 6, taps: 5.5, wonders: 0.45, fears: 6, shuns: 0, dares: 7, guesses: 0, sorts: false };
export const SKILLS = {
  /** Does not know the rules: swims to whatever looks a little smaller, wonders in the belly, does not see a hunter as one until it rushes. */
  fresh: { ...person, sees: 0.36, thinks: 0.55, moves: 0.42, over: 0.24, tremble: 11, taps: 4, wonders: 1.3, fears: 3.5, dares: 0, guesses: 0.3 },
  beginner: { ...person, sees: 0.32, thinks: 0.45, moves: 0.4, over: 0.22, tremble: 10, taps: 4.5, wonders: 0.8, fears: 5, dares: 2.4 },
  middle: person,
  good: { ...person, sees: 0.18, thinks: 0.18, moves: 0.2, over: 0.06, tremble: 3, taps: 7, wonders: 0.25, fears: 6.5, dares: 11, sorts: true },
  /** Goes for everything that glows and looks at nothing else. */
  greedy: { ...person, fears: 0, dares: 12 },
  /** Keeps off from everybody larger. */
  coward: { ...person, fears: 7, shuns: 3.5, dares: 0 },
  /** The middle one with a hand that shoots past and trembles a lot. */
  clumsy: { ...person, over: 0.4, tremble: 22, moves: 0.36 },
} satisfies Record<string, Skill>;

/** Somebody who has never seen it, in the first run, the second and so on: gold is food, whoever draws back will rush, a golden tail can be had. */
export function learner(run: number): Skill {
  const part = [0, 0.45, 0.75, 0.9, 1][Math.min(4, run)]!, from = SKILLS.fresh as Skill, to = SKILLS.beginner as Skill;
  return { ...Object.fromEntries(Object.keys(from).map((key) => [key, key === "sorts" ? false : (from[key as "sees"] as number) + ((to[key as "sees"] as number) - (from[key as "sees"] as number)) * part])), guesses: run ? 0 : 0.3 } as unknown as Skill;
}

/** Somebody with a will and a pointer. Who does not know the walls makes straight for what they want, and who does not know the tail swims at the middle of the great fish that rests: only such a hand tells whether one gets through a level. */
export function player(skill: Skill, seed: number, knowsWalls = true, knowsTail = true): HandOf {
  const random = dice(seed + 77), gauss = (): number => (random() + random() + random() + random() - 2) * 1.73, hand = createHand();
  let time = 0, think = 0, tap = 0, x = PAGE.width / 2, y = PAGE.height / 2, fromX = x, fromY = y, toX = x, toY = y, since = 9, shakeX = 0, shakeY = 0, inside = false, goal = 0, been = 0;
  const seen: { readonly time: number; readonly list: readonly Creature[] }[] = [];
  return (rules, dt) => {
    const { truth } = rules, { you, view } = truth, w = 1;
    time += dt, since += dt;
    if (truth.phase === "waiting" || (truth.phase === "over" && truth.since > 0.8)) rules.press();
    // They see what was there a moment ago.
    seen.push({ time, list: truth.creatures.map((one) => ({ ...one })) });
    while (seen.length > 1 && seen[1]!.time <= time - skill.sees) seen.shift();
    if (truth.inside) {
      if (!inside) (inside = true), (tap = time + skill.wonders / (1 + 0.8 * been++));
      if (time > tap) rules.press(), (tap = time + (1 / skill.taps) * (0.75 + 0.5 * random()));
    } else inside = false;
    if ((think -= dt) < 0) {
      think = skill.thinks * (0.7 + 0.6 * random());
      let best = -Infinity, seaX = you.x + 4 * w * Math.cos(you.heading), seaY = you.y, awayX = 0, awayY = 0;
      for (const one of seen[0]!.list) {
        if (one.heldBy) continue;
        // Of an arm of the kraken they look at its tip: rolled up they get out of its way, golden they bite it.
        if (one.kind === "arm") {
          const reach = ((one as { half?: number }).half ?? 5.6) * one.width - (one.mood === "winds" ? 2.2 : one.mood === "hunts" ? 1.2 : 0.4), dx = one.x + reach * Math.cos(one.heading) - you.x, dy = one.y + reach * Math.sin(one.heading) - you.y, far = Math.hypot(dx, dy);
          if ((one.mood === "winds" || one.mood === "rushes") && far < skill.fears + 2 && you.safe <= 0) { const cross = Math.sign(-dx * Math.sin(one.heading) + dy * Math.cos(one.heading)) || 1; (awayX += -0.3 * dx / far + 1.6 * cross * Math.sin(one.heading)), (awayY += -0.3 * dy / far - 1.6 * cross * Math.cos(one.heading)); }
          if (one.mood === "sleepy" && 14 - 0.6 * far > best) (best = 14 - 0.6 * far), (seaX = you.x + dx), (seaY = you.y + dy), (goal = one.id);
          continue;
        }
        const dx = one.x - you.x, dy = one.y - you.y, far = Math.hypot(dx, dy) / w, isSeen = Math.abs(one.x - view.x) < 0.52 * view.wide && Math.abs(one.y - view.y) < 0.52 * view.tall, ratio = one.width / you.width;
        const isHunting = one.mood === "winds" || one.mood === "rushes" || (one.mood === "hunts" && skill.fears > 4), reach = isHunting ? skill.fears + one.width : ratio > 1.25 ? skill.shuns + one.width * 0.6 : 0;
        if (reach && far < reach && you.safe <= 0 && truth.giant.id !== one.id) {
          // Out of its way to the side rather than straight on.
          const cross = Math.sign(-dx * Math.sin(one.heading) + dy * Math.cos(one.heading)) || 1, much = (reach - far) / reach + 0.3;
          (awayX += (-dx / (far * w) + cross * Math.sin(one.heading) * 1.2) * much), (awayY += (-dy / (far * w) - cross * Math.cos(one.heading) * 1.2) * much);
        }
        // The sign at the edge of the picture shows the way to the great fish.
        if (truth.giant.id === one.id && truth.giant.state === "rests" && !isSeen && truth.giant.since > 1.5) { if (best < 15) (best = 15), (seaX = one.x), (seaY = one.y), (goal = one.id); continue; }
        if (!isSeen) continue;
        const isFood = skill.guesses ? ratio < 0.95 + skill.guesses * (one.seed - 0.5) && truth.giant.id !== one.id : one.fit === "food", isTail = one.fit === "sock" && (skill.dares > 0 || (truth.giant.id === one.id && truth.giant.since > 3)) && one.mood !== "rushes" && one.mood !== "winds";
        let worth = -Infinity, atX = one.x, atY = one.y;
        if (isFood && ratio > 0.1) {
          worth = 3 + 2 * ratio - far * 0.8 + (one.id === goal ? 0.8 : 0);
          // Others close by make a place worth more.
          for (const other of seen[0]!.list) if (other !== one && other.fit === "food" && Math.hypot(other.x - one.x, other.y - one.y) < 2 * w) worth += 0.25;
          if (skill.sorts && one.colour === you.colour && you.row > 1 && you.rush <= 0) worth += 0.7 * you.row;
        } else if (isTail) {
          // From behind: first to a place behind its tail, then in.
          const cos = Math.cos(one.heading), sin = Math.sin(one.heading), behind = -(dx * cos + dy * sin) / w, aside = Math.abs(-dx * sin + dy * cos) / w, long = Math.max(0, ((one as { half?: number }).half ?? 1.4) - 1.6), /** There, but looking away from it: out again, and once more. */ isWrong = truth.giant.id === one.id && noseX(you) * cos < 0.4 && Math.hypot(dx, dy) < 1.7 * one.width, isIn = !isWrong && behind < -(0.7 + long) * one.width && aside < 0.9 + 0.3 * far, back = (isIn ? 0.75 : 1.9) + long;
          (atX = one.x - back * one.width * cos), (atY = one.y - back * one.width * sin);
          if (!isIn && aside < 1.2 * one.width) atY += 1.6 * one.width * (dy > 0 ? -1 : 1);
          if (!knowsTail && truth.giant.id === one.id) (atX = one.x), (atY = one.y);
          const way = Math.hypot(atX - you.x, atY - you.y) / w;
          worth = way < skill.dares || truth.giant.id === one.id ? 6.5 - 0.8 * way + (truth.giant.id === one.id ? 20 : 0) : -Infinity;
        }
        if (worth > best) (best = worth), (seaX = atX), (seaY = atY), (goal = one.id);
      }
      if (awayX || awayY) { const far = Math.hypot(awayX, awayY); (seaX = you.x + (awayX / far) * 6 * w), (seaY = you.y + (awayY / far) * 6 * w); if (seaY < w || seaY > truth.tall - w) seaX += 4 * w * (Math.sign(awayX) || 1); }
      // A wall in between: first to the nearest of its caves, and then through.
      const wall = !knowsWalls ? undefined : solidsIn(truth, you.x - 14, you.x + 14).find(({ kind, x, long }) => kind === "wall" && (seaX - x) * (you.x - x) < 0 || (kind === "wall" && Math.abs(you.x - x) < long));
      if (wall) {
        const side = Math.sign(seaX - you.x) || 1, high = 4 * wall.long, cave = high * (Math.abs(you.y - 0.24 * high) < Math.abs(you.y - 0.64 * high) ? 0.24 : 0.64), isBefore = Math.abs(you.x - wall.x) > wall.long - 0.3 * w, isLevel = Math.abs(you.y - cave) < 0.6;
        seaX = isBefore && !isLevel ? wall.x - side * (wall.long + 1.1 * w) : wall.x + side * (wall.long + 2 * w), seaY = cave;
      }
      // Where that is on the page. Nobody points beyond it.
      const pageX = clamp(((seaX - view.x) / view.wide + 0.5) * PAGE.width, 20, PAGE.width - 20), pageY = clamp((0.5 - (seaY - view.y) / view.tall) * PAGE.height, 20, PAGE.height - 20), way = Math.hypot(pageX - x, pageY - y);
      (fromX = x), (fromY = y), (since = 0), (toX = pageX + (pageX - x) * skill.over * gauss() + 0.03 * way * gauss()), (toY = pageY + (pageY - y) * skill.over * gauss() + 0.03 * way * gauss());
    }
    const part = smooth(0, skill.moves, since);
    (shakeX += (skill.tremble * gauss() * 2.2 - shakeX) * Math.min(1, 9 * dt)), (shakeY += (skill.tremble * gauss() * 2.2 - shakeY) * Math.min(1, 9 * dt));
    (x = fromX + (toX - fromX) * part), (y = fromY + (toY - fromY) * part), hand.mouse(x + shakeX, y + shakeY);
    return hand.wish(dt, truth, toSea);
  };
}

/**
 * Simple hands that never press to begin. They only show a direction to the nearest meal: a mouse that lies three tenths of the page
 * away from the fish, or a finger that pushes and then rests where it is, and both notice late that they are past it.
 */
function pointer(isFinger: boolean, seed: number): HandOf {
  const random = dice(seed + 5), hand = createHand();
  let left = 0, x = PAGE.width / 2, y = PAGE.height / 2, toX = x, toY = y, isDown = false, tap = 0;
  return (rules, dt) => {
    const { truth } = rules, { you, view } = truth;
    if (truth.inside || (truth.phase === "over" && truth.since > 0.8)) { if ((tap -= dt) < 0) rules.press(), (tap = 0.18); }
    if ((left -= dt) < 0) {
      left = 0.35 + 0.35 * random();
      let least = Infinity, dx = 1, dy = 0;
      for (const one of truth.creatures) {
        const far = Math.hypot(one.x - you.x, one.y - you.y);
        if (!one.heldBy && one.fit === "food" && far < least) (least = far), (dx = (one.x - you.x) / far), (dy = (one.y - you.y) / far);
      }
      const from = isFinger ? [PAGE.width / 2, PAGE.height / 2] : [((you.x - view.x) / view.wide + 0.5) * PAGE.width, (0.5 - (you.y - view.y) / view.tall) * PAGE.height], long = isFinger ? 60 : 0.3 * PAGE.height;
      (toX = from[0]! + dx * long), (toY = from[1]! - dy * long);
    }
    const part = Math.min(1, 14 * dt);
    (x += (toX - x) * part), (y += (toY - y) * part);
    if (!isFinger) hand.mouse(x, y);
    else if (!isDown) hand.touch("down", x, y), (isDown = true);
    else hand.touch("move", x, y);
    return hand.wish(dt, truth, toSea);
  };
}

/** Lazy ones, who must not get far. */
const LAZY: Record<string, (seed: number) => HandOf> = {
  still: () => ({ truth, press }) => (truth.phase === "waiting" && press(), truth.inside && Math.floor(5 * truth.since) !== Math.floor(5 * (truth.since - 1 / 60)) && press(), null),
  right: () => ({ truth, press }) => (truth.phase === "waiting" && press(), truth.inside && Math.floor(5 * truth.since) !== Math.floor(5 * (truth.since - 1 / 60)) && press(), { x: 1, y: 0 }),
  circles: () => { let a = 0; return ({ truth, press }, dt) => (truth.phase === "waiting" && press(), truth.inside && Math.floor(5 * truth.since) !== Math.floor(5 * (truth.since - 1 / 60)) && press(), (a += 1.6 * dt), { x: Math.cos(a), y: Math.sin(a) }); },
  /** Holds one direction after the other. */
  mashes: (seed) => { const random = dice(seed); let a = 0, left = 0; return ({ truth, press }, dt) => (truth.phase === "waiting" && press(), truth.inside && Math.floor(5 * truth.since) !== Math.floor(5 * (truth.since - 1 / 60)) && press(), (left -= dt) < 0 && ((left = 0.3 + random()), (a = (Math.PI / 4) * Math.floor(8 * random()))), { x: Math.cos(a), y: Math.sin(a) }); },
};
export const HANDS: Readonly<Record<string, (seed: number) => HandOf>> = { ...Object.fromEntries(Object.entries(SKILLS).map(([name, skill]) => [name, (seed: number) => player(skill, seed)])), points: (seed) => pointer(false, seed), finger: (seed) => pointer(true, seed), ...LAZY };
