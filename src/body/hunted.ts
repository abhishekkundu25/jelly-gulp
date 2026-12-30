import type { Bodies, GameEvent, Truth } from "../contract.ts";
import { clamp, mix, smooth, wrap } from "../core.ts";
import { HUNT } from "../rules/numbers.ts";
import type { Body } from "./body.ts";
import { follow, type Swing } from "./clock.ts";

// What one sees of a hunter and you beside what the rules say: how it misses you, how you get in through its lips, and how you bite off a light. It is fetched while one plays the first place.

/** How far you are drawn aside, how far turned, how much of your size there is; and who misses you, and how far that one is drawn aside. */
export interface Aside { x: number; y: number; turns: number; fits: number; past: number; pastX: number; pastY: number; gate: Bodies["aside"]["gate"]; bite: Bodies["aside"]["bite"]; /** Where you have pressed last in a belly: how far along it, and to which side. There it bursts. */ pushAt: number; pushTo: number }

/** Seconds from the bite to the belly, for the eye: the rules are quicker. */
const ENTERS = 0.40;
/** Where one sits in a belly, as a part of its length, and which ways one pushes, one after the other: to its back, down, to whoever looks. */
const IN = 0.36, PUSHES = [0.3, 2.9, 1.2, 5.9, 3.5, 1.9];
/** Seconds from the bite until the light is off its rod, and until that hangs still again. */
const PINCHES = 0.13, SWINGS = 1.0;
/** How far around you there is something of you, from nose to tail, and around the head of a hunter, in widths. So much water is between them. */
const YOURS = [[0.06, 0.26], [0.3, 0.44], [0.55, 0.36], [0.78, 0.28], [1, 0.30]] as const, HEAD = [[0.12, 0.30], [0.28, 0.36]] as const, WATER = 0.40;
/** It gives way before it is there, so many times as far off as it needs room, and never farther than so many of your widths. */
const EARLY = 2.4, MOST = 1.3, GIVES = 3.6;

export function createHunted(drawn: Aside) {
  /** The last push from inside. */
  const push = { x: 0, y: 0, age: 9 };
  /** Who has swallowed you, how long since, where you were before its lips and beside them, how wide it is in there, how far you have to turn, and how clear the skin around you is. */
  const entry = { by: 0, age: 9, along: 0, aside: 0, room: 0, turn: 0, clear: 0 };
  /** The lure that you have just bitten: whose, how long since, where it hangs beside that one, and how far its rod was bowed as you pinched off the light. */
  const lure = { id: 0, age: 9, x: 0, y: 0, bowX: 0, bowY: 0 };
  /** On which side of its way it passes you, 1 to its back: as long as it rushes that stays. */
  let side = 0, pushes = 0;
  /** Whose lips the gate is, and where they were as it was worked out. */
  let lips: { readonly host: Body; readonly x: number; readonly y: number } | null = null;
  const goes: readonly [Swing, Swing] = [{ at: 0, speed: 0 }, { at: 0, speed: 0 }];

  /** Whoever rushes past you without getting you is drawn as far aside as there has to be for a thin line of water between its head and you. */
  function passes({ you, creatures, inside }: Truth, me: Body, bodyOf: (id: number) => Body | undefined, dt: number): void {
    const one = inside ? undefined : creatures.find(({ mood, heldBy }) => mood === "rushes" && !heldBy), its = one && bodyOf(one.id);
    if (its && drawn.past !== one.id) drawn.past = one.id, side = 0, Object.assign(goes[0], { at: 0, speed: 0 }), Object.assign(goes[1], { at: 0, speed: 0 });
    let x = 0, y = 0;
    if (its) {
      type Round = readonly [x: number, y: number, radius: number];
      const [frontX, frontY] = its.place(0), [tailX, tailY] = me.place(1), [rootX, rootY] = me.place(0.8), round = (body: Body, [s, r]: readonly [number, number], width: number): Round => { const [atX, atY] = body.place(s); return [atX, atY, r * width]; };
      const head: Round[] = [[its.skin.lips ? its.lipX : frontX, its.skin.lips ? its.lipY : frontY, 0.20 * its.width], ...HEAD.map((at) => round(its, at, its.width))], yours: Round[] = [...YOURS.map((at) => round(me, at, you.width)), [2 * tailX - rootX, 2 * tailY - rootY, 0.30 * you.width]];
      const [behindX, behindY] = its.place(0.14), long = Math.hypot(frontX - behindX, frontY - behindY) || 1, onX = (frontX - behindX) / long, onY = (frontY - behindY) / long;
      // To the side of its way, or it would only wait before you and go through you then: so far that all of its head has room, and it begins that before it is there.
      const room = (to: number): number => {
        let most = 0;
        for (const [headX, headY, wide] of head) for (const [atX, atY, reach] of yours) {
          const dx = headX - drawn.pastX - atX, dy = headY - drawn.pastY - atY, all = wide + reach + WATER * you.width, along = (dx * onX + dy * onY) / (EARLY * all);
          if (Math.abs(along) < 1) most = Math.max(most, all * Math.sqrt(1 - along * along) - to * (dy * onX - dx * onY));
        }
        return most;
      };
      // Behind you, where you come from. Before somebody who hardly moves it takes the shorter way.
      if (!side) { const left = room(1), right = room(-1), away = you.vy * onX - you.vx * onY; if (left && right) side = Math.abs(away) > 0.8 * you.width ? -Math.sign(away) : left < right ? 1 : -1; }
      // One whose way leads to your middle is going to have you, and comes as it does.
      const [mouthX, mouthY] = head[0]!, toX = you.x - mouthX + drawn.pastX, toY = you.y - mouthY + drawn.pastY, beside = Math.abs(toY * onX - toX * onY) / (HUNT.catches * its.width + HUNT.wider * you.width), misses = toX * onX + toY * onY < 0 ? 1 : smooth(0.35, 0.7, beside);
      const far = side && misses * Math.min(MOST * you.width, room(side));
      x = -onY * side * far, y = onX * side * far;
    } else side = 0;
    // Softly, or it would jerk.
    follow(goes[0], x, its ? GIVES : GIVES / 3, dt), follow(goes[1], y, its ? GIVES : GIVES / 3, dt), drawn.pastX = goes[0].at, drawn.pastY = goes[1].at;
  }

  /** You have bitten the light of somebody: its rod bows into your small open mouth, the light stays there, and the rod whips back. */
  function bites({ creatures }: Truth, me: Body, events: readonly GameEvent[], dt: number): void {
    for (const event of events) if (event.kind === "bait") { const one = creatures.find(({ id }) => id === event.id); if (one) Object.assign(lure, { id: one.id, age: 0, x: event.x - one.x, y: event.y - one.y }); }
    drawn.bite = null;
    if ((lure.age += dt) > SWINGS) return;
    const one = creatures.find(({ id }) => id === lure.id), after = lure.age - PINCHES, { looks } = me, opens = smooth(0, 0.05, lure.age) * smooth(0.06, 0, after), swings = after < 0 ? smooth(0, 0.8 * PINCHES, lure.age) : Math.cos(17 * after) * Math.exp(-after / 0.17);
    if (one && after < 0) lure.bowX = me.lipX - one.x - lure.x, lure.bowY = me.lipY - one.y - lure.y;
    if (opens > looks.open) looks.open = opens, looks.gape = 0.17;
    drawn.bite = { id: lure.id, x: lure.bowX * swings, y: lure.bowY * swings, lit: one && after < 0 ? 1 - 0.8 * smooth(-0.06, 0, after) : 0 };
  }

  /** Into somebody's belly: tail first when you flee, so that you look out until the end, and head first when you swim straight at it. You turn to the lips, get through them bit by bit, narrow as they are, and unfold. In there every press is a push against the skin, now here, now there. */
  function enters({ you, inside }: Truth, me: Body, host: Body, events: readonly GameEvent[], dt: number): void {
    for (const event of events) if (event.kind === "press") {
      const turn = PUSHES[pushes++ % PUSHES.length]!;
      drawn.pushAt = IN + 0.16 * Math.sin(2.4 * pushes), drawn.pushTo = turn, host.poke(drawn.pushAt, turn, 1), push.x = Math.sin(turn + 9 * pushes) * 0.5, push.y = Math.cos(turn), push.age = 0, me.poke(0.1, 0, -0.4);
    }
    const hasLips = !!host.skin.lips, [frontX, frontY] = host.place(0), [behindX, behindY] = host.place(0.14), mouthX = hasLips ? host.lipX : frontX, mouthY = hasLips ? host.lipY : frontY, ahead = Math.hypot(frontX - behindX, frontY - behindY) || 1, outX = (frontX - behindX) / ahead, outY = (frontY - behindY) / ahead;
    if (entry.by !== inside!.by) {
      const x = you.x + drawn.x - mouthX, y = you.y + drawn.y - mouthY;
      Object.assign(entry, { by: inside!.by, age: 0, along: x * outX + y * outY, aside: y * outX - x * outY, turn: 0, room: host.skin.radius.reduce((most, one) => Math.max(most, one), 0) });
    }
    const goes = (entry.age += dt) / ENTERS, there = smooth(0, 0.26, goes), through = smooth(0.12, 0.92, goes), small = Math.min(1, Math.max(0.42, (2.6 * Math.min(host.narrow, 0.25) * host.width) / you.width));
    drawn.fits = mix(1, small, there) * mix(1, 1 / small, smooth(0.78, 1.5, goes)), host.passes = smooth(0.05, 0.25, goes) * smooth(0.94, 0.80, goes);
    if (hasLips) host.looks.open = Math.max(host.looks.open, smooth(0.96, 0.84, goes));
    const size = (0.5 * you.width * drawn.fits) / host.width, much = push.age < 0.4 ? Math.sin(Math.PI * clamp(push.age / 0.26)) : 0, [bellyX, bellyY] = host.place(IN), room = Math.max(0.05, 0.42 - 0.75 * size) * host.width;
    // Along the way out of its mouth: first to before the lips, then to the belly. And beside that.
    const deep = Math.hypot(bellyX - mouthX, bellyY - mouthY) || 1, along = mix(mix(entry.along, 0.42 * me.long * drawn.fits, there), -deep, through), down = clamp(-along / deep), aside = entry.aside * (1 - there);
    // Its skin gets clear as the first of you gets in there, and not at a stroke. What you press it out by comes with your middle.
    entry.clear = goes > 0.26 ? Math.min(1, entry.clear + dt / 0.14) : 0;
    host.within = !entry.clear ? null : { s: mix(0.04, IN, down), up: 0.10 * push.y * much, radius: Math.min(0.46, 1.04 * size) * smooth(0, 0.3, down), clear: smooth(0, 1, entry.clear) }, host.strain += (inside!.presses / inside!.needs - host.strain) * (1 - Math.exp(-dt / 0.06));
    drawn.x = mix(mouthX + outX * Math.max(0, along) - outY * aside, bellyX + push.x * much * room, down) - you.x, drawn.y = mix(mouthY + outY * Math.max(0, along) + outX * aside, bellyY + push.y * much * room, down) - you.y;
    entry.turn += wrap(Math.atan2(outY, you.roll < 0 ? -outX : outX) - you.pitch - entry.turn), drawn.turns = entry.turn * smooth(0, 0.32, goes) * smooth(1.7, 0.9, goes);
    const [inX, inY] = host.place(0.45);
    // The ring of its lips as mouth.glsl draws it: it looks a little down and to whoever looks, so the near lip is seen farther in than the far one.
    const { open, gape, pout } = host.looks, w = host.width, [noseX, noseY] = host.place(0), [neckX, neckY] = host.place(3 / 31), long = Math.hypot(noseX - neckX, noseY - neckY) || 1, { ox, oy, oz } = host.frame(1 / 31), toX = (0.90 * (noseX - neckX)) / long - 0.16 * ox, toY = (0.90 * (noseY - neckY)) / long - 0.16 * oy, toZ = 0.44 - 0.16 * oz, flat = Math.hypot(toX, toY) || 1, size_ = Math.hypot(flat, toZ);
    // As wide as they are open, also when they shut behind you: that must not press you together in there.
    const wide = Math.max(0.05, Math.min(gape, host.narrow * (1 + 0.55 * host.passes))) * w, far = ((0.045 + 0.05 * pout) * clamp(host.narrow / 0.22, 0.3, 1) * w * open) / size_, tilt = Math.max(0, toZ / size_);
    // First nothing of you is beyond them: you are folded to them, before its cheek. Then you go in as far as you will, and in the end the last of you is drawn in, before they shut.
    lips = { host, x: mouthX, y: mouthY };
    drawn.gate = { x: mouthX + far * toX, y: mouthY + far * toY, outX: toX / flat, outY: toY / flat, wide, tilt, much: there * smooth(1.5, 1.0, goes), floor: 3 * w * smooth(0.30, 0.62, goes), ceil: mix(1.5 * me.long, -(tilt + 0.35) * wide, smooth(0.45, 0.80, goes)), isCut: goes >= 0.26, isOpen: goes < 0.95, room: [inX, inY, 0.95 * entry.room * w, 0.50 * host.long] };
  }

  return {
    step(truth: Truth, me: Body, bodyOf: (id: number) => Body | undefined, events: readonly GameEvent[], dt: number): void {
      const host = truth.inside && bodyOf(truth.inside.by), less = Math.exp(-dt / 0.08);
      push.age += dt, bites(truth, me, events, dt);
      if (host) enters(truth, me, host, events, dt);
      else drawn.gate = null, drawn.turns *= less, drawn.x *= less, drawn.y *= less, entry.by = 0, drawn.fits += (1 - drawn.fits) * (1 - less);
      passes(truth, me, bodyOf, dt);
    },
    /** All bodies are where this picture has them: so is the gate. Whoever rushes has gone on since, and a rim beside the one that is seen would cut you in the open. */
    holds(): void {
      const { gate } = drawn;
      if (!gate || !lips) return;
      const { host, x, y } = lips, [frontX, frontY] = host.place(0), dx = (host.skin.lips ? host.lipX : frontX) - x, dy = (host.skin.lips ? host.lipY : frontY) - y, [inX, inY, ...large] = gate.room;
      drawn.gate = { ...gate, x: gate.x + dx, y: gate.y + dy, room: [inX + dx, inY + dy, ...large] }, lips = null;
    },
  };
}
