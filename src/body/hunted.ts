import type { Bodies, GameEvent, Truth } from "../contract.ts";
import { clamp, mix, smooth, wrap } from "../core.ts";
import { HUNT } from "../rules/numbers.ts";
import { FEEL, type Body } from "./body.ts";
import { follow, type Swing } from "./clock.ts";
import { ALONG, AROUND } from "./skin.ts";

// What one sees of a hunter and you beside what the rules say: how it misses you, how you get in through its lips, and how you bite off a light. It is fetched while one plays the first place.

/** How far you are drawn aside, how far turned, how much of your size there is; and who misses you, and how far that one is drawn aside. */
export interface Aside { by: number; x: number; y: number; turns: number; fits: number; /** Turned beside that, in radians: you, and whoever has just spat you out. */ leans: number; /** And how far it is held on the side to which the lips look, as a part of `roll`. */ rolls: number; spat: number; shakes: number; spits: Bodies["aside"]["spits"]; past: number; pastX: number; pastY: number; gate: Bodies["aside"]["gate"]; bite: Bodies["aside"]["bite"]; grip: Bodies["aside"]["grip"] }

/** Seconds from the bite to the belly, for the eye: the rules are quicker. */
const ENTERS = 0.40;
/** Where one sits in a belly, as a part of its length. */
const IN = 0.36;
/** So many seconds before you are out you come up behind its lips, and so many it takes from there until your last fin is through them. */
const COMES = 0.26, SPITS = 0.20;
/** Seconds from the bite: it swallows hard, and how long a gulp takes. */
const GULPS = 0.42, GULP = 0.30;
/** So full its cheeks get, where yours are at most 1.25. */
const CHEEKS = 2.7;
/** Seconds after that: its lips shut, and it is sour. How far it shakes its head, in radians, and how often in a second. */
const SHUTS = 0.13, SOUR = 1.5, SHAKES = 0.16, SHAKEN = 4.6;
/** Seconds from the bite until the light is off its rod, and until that hangs still again. */
const PINCHES = 0.13, SWINGS = 1.0;
/** How far around you there is something of you, from nose to tail, and around the head of a hunter, in widths. So much water is between them. */
const YOURS = [[0.06, 0.26], [0.3, 0.44], [0.55, 0.36], [0.78, 0.28], [1, 0.30]] as const, HEAD = [[0.12, 0.30], [0.28, 0.36]] as const, WATER = 0.40;
/** It gives way before it is there, so many times as far off as it needs room, and never farther than so many of your widths. */
const EARLY = 2.4, MOST = 1.3, GIVES = 3.6;

/** An arm has you: within so many seconds it is round you, and off you again. So much of its tip, in units, winds round you. It squeezes harder and softer so often in a second, and you wriggle so far, in radians. */
const WINDS = 0.20, UNWINDS = 0.17, WOUND = 5.0, /** Its other end stays so far beyond the edge. */ ENDS = 1.1, SQUEEZES = 2.35, WRIGGLES = 0.13;

export function createHunted(drawn: Aside) {
  /** Who has swallowed you, how long since, where you were before its lips and beside them, how wide it is in there, how far you have to turn, and how clear the skin around you is. */
  const entry = { by: 0, age: 9, along: 0, aside: 0, room: 0, turn: 0, clear: 0 };
  /** Whoever has let go of you: who, how long since, how far before its lips your middle was then, whether you are through, and whether that one has had you in its mouth. */
  const exit = { by: 0, age: 9, from: 0, isOut: true, hasLips: false };
  /** The lure that you have just bitten: whose, how long since, where it hangs beside that one, and how far its rod was bowed as you pinched off the light. */
  const lure = { id: 0, age: 9, x: 0, y: 0, bowX: 0, bowY: 0 };
  /** The arm that has you or has just had you: whose, how long since, how long since it let go (below 0: not yet), and how far it is round you. */
  const grip = { id: 0, age: 0, out: -1, much: 0, x: 0, y: 0, lies: 0, wide: 0, /** So much of its tip is round you, or on its way there. */ long: 0, /** Whether it goes on to your tail, and round which side of you first. Both stay as they were when it got hold of you. */ on: 0, side: 1 };
  /** On which side of its way it passes you, 1 to its back: as long as it rushes that stays. */
  let side = 0;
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

  /** Where the middle of its lips is, and which way is out. */
  function mouthOf(host: Body): readonly [x: number, y: number, outX: number, outY: number] {
    const [frontX, frontY] = host.place(0), [behindX, behindY] = host.place(0.14), long = Math.hypot(frontX - behindX, frontY - behindY) || 1, { lips } = host.skin;
    return [lips ? host.lipX : frontX, lips ? host.lipY : frontY, (frontX - behindX) / long, (frontY - behindY) / long];
  }
  /** You are at the lips of that one. Your middle is `along` before them and `aside` of the way out; nothing of you is deeper in than `floor` and farther out than `ceil`, in its widths and half widths of the opening. */
  function holdsTo(host: Body, much: number, floor: number, ceil: (behind: number, wide: number) => number, isCut: boolean, isOpen: boolean): void {
    const [mouthX, mouthY] = mouthOf(host), [inX, inY] = host.place(0.45);
    // The ring of its lips as mouth.glsl draws it: it looks a little down and to whoever looks, so the near lip is seen farther in than the far one.
    const { open, gape, pout } = host.looks, w = host.width, [noseX, noseY] = host.place(0), [neckX, neckY] = host.place(3 / 31), long = Math.hypot(noseX - neckX, noseY - neckY) || 1, { ox, oy, oz } = host.frame(1 / 31), toX = (0.90 * (noseX - neckX)) / long - 0.16 * ox, toY = (0.90 * (noseY - neckY)) / long - 0.16 * oy, toZ = 0.44 - 0.16 * oz, flat = Math.hypot(toX, toY) || 1, size = Math.hypot(flat, toZ);
    // As wide as they are open, also when they shut behind you: that must not press you together in there.
    const wide = Math.max(0.05, Math.min(gape, host.narrow * (1 + 0.55 * host.passes))) * w, far = ((0.045 + 0.05 * pout) * clamp(host.narrow / 0.22, 0.3, 1) * w * open) / size, tilt = Math.max(0, toZ / size);
    lips = { host, x: mouthX, y: mouthY };
    drawn.gate = { x: mouthX + far * toX, y: mouthY + far * toY, outX: toX / flat, outY: toY / flat, wide, tilt, much, floor: floor * w, ceil: ceil(-(tilt + 0.35) * wide, wide), isCut, isOpen, room: [inX, inY, 0.95 * entry.room * w, 0.50 * host.long] };
  }
  /** You look out of its lips: up or down as they do, and to their side, so much of that. Never by one angle all round, or whoever steers back would turn over in one picture. */
  let looksTo = 1;
  function looksOut({ pitch, roll }: Truth["you"], outX: number, outY: number, much: number): void {
    if (Math.abs(outX) > 0.15) looksTo = Math.sign(outX);
    drawn.leans = (Math.atan2(outY, Math.abs(outX)) - pitch) * much, drawn.rolls = (looksTo - roll) * much;
  }
  const smallIn = (host: Body, width: number): number => Math.min(1, Math.max(0.42, (2.6 * Math.min(host.narrow, 0.25) * host.width) / width));
  /** So far behind its lips your middle is as your nose is just there, but never deeper than its belly. */
  const waitsAt = (host: Body, me: Body, deep: number): number => Math.min(deep, 0.52 * me.long + 0.14 * host.width);

  /** Into somebody's belly: tail first when you flee, so that you look out until the end, and head first when you swim straight at it. You get through its lips bit by bit, narrow as they are, and unfold. Then it swallows hard, its cheeks fill, and you come up again. */
  function enters({ you, inside }: Truth, me: Body, host: Body, dt: number): void {
    const [mouthX, mouthY, outX, outY] = mouthOf(host);
    if (entry.by !== inside!.by) {
      const x = you.x + drawn.x - mouthX, y = you.y + drawn.y - mouthY;
      Object.assign(entry, { by: inside!.by, age: 0, along: x * outX + y * outY, aside: y * outX - x * outY, turn: 0, room: host.skin.radius.reduce((most, one) => Math.max(most, one), 0) }), exit.isOut = true;
    }
    const goes = (entry.age += dt) / ENTERS, there = smooth(0, 0.26, goes), through = smooth(0.12, 0.92, goes), small = smallIn(host, you.width), back = smooth(COMES, 0.02, inside!.left) * Number(goes > 1.2), full = smooth(0.42, 0.10, inside!.left) * Number(goes > 1), { looks } = host;
    drawn.fits = mix(mix(1, small, there) * mix(1, 1 / small, smooth(0.78, 1.5, goes)), small, back), host.passes = smooth(0.05, 0.25, goes) * smooth(0.94, 0.80, goes);
    if (host.skin.lips) looks.open = Math.max(looks.open, smooth(0.96, 0.84, goes));
    const size = (0.5 * you.width * drawn.fits) / host.width, [bellyX, bellyY] = host.place(IN);
    // Along the way out of its mouth: first to before the lips, then to the belly, and in the end up behind the lips again. And beside that.
    const deep = Math.hypot(bellyX - mouthX, bellyY - mouthY) || 1, along = mix(mix(mix(entry.along, 0.42 * me.long * drawn.fits, there), -deep, through), -waitsAt(host, me, deep), back), down = clamp(-along / deep), aside = entry.aside * (1 - there);
    // Its skin gets clear as the first of you gets in there, and not at a stroke. What you hold it out by comes with your middle.
    entry.clear = goes > 0.26 ? Math.min(1, entry.clear + dt / 0.14) : 0;
    host.within = !entry.clear ? null : { s: mix(0.04, IN, down), radius: Math.min(0.46, 1.04 * size) * smooth(0, 0.3, down) * (1 + 0.45 * full), clear: smooth(0, 1, entry.clear) };
    drawn.x = mix(mouthX + outX * Math.max(0, along) - outY * aside, bellyX, down) - you.x, drawn.y = mix(mouthY + outY * Math.max(0, along) + outX * aside, bellyY, down) - you.y;
    entry.turn += wrap(Math.atan2(outY, you.roll < 0 ? -outX : outX) - you.pitch - entry.turn), drawn.turns = entry.turn * smooth(0, 0.32, goes) * smooth(1.7, 0.9, goes), looksOut(you, outX, outY, back);
    // First nothing of you is beyond them: you are folded to them, before its cheek. Then you go in as far as you will, and in the end the last of you is drawn in, before they shut. On the way back nothing of you is out yet.
    const isBack = back > 0;
    holdsTo(host, isBack ? back : there * smooth(1.5, 1.0, goes), 3 * smooth(0.30, 0.62, goes), (behind) => isBack ? behind : mix(1.5 * me.long, behind, smooth(0.45, 0.80, goes)), goes >= 0.26, goes < 0.95);
    // It swallows hard, with its eyes shut: a bulge runs down after you. But it was too much: its cheeks fill, its eyes grow, its lips are pushed out.
    const gulp = clamp((entry.age - GULPS) / GULP);
    if (gulp > 0 && gulp < 1) looks.bulges[0] = mix(0.12, 0.42 * host.skin.long, gulp), looks.bulges[1] = 0.15 * Math.sin(Math.PI * gulp) ** 0.8;
    looks.shut = 0.94 * smooth(0, 0.22, gulp) * smooth(1, 0.72, gulp), looks.cheeks = CHEEKS * full, looks.pout = 0.9 * full, looks.wide = Math.max(looks.wide, full);
    // Its lips part just before you come.
    if (host.skin.lips) looks.open = Math.max(looks.open, 0.55 * smooth(0.10, 0, inside!.left) * Number(goes > 1.2));
  }

  /** Out of its lips again, head first and quickly, and from there to where the rules have you by now: they have you outside from the first moment, and so the hand steers. They shut behind your last fin. */
  function leaves({ you }: Truth, me: Body, host: Body, dt: number): void {
    const [mouthX, mouthY, outX, outY] = mouthOf(host), t = (exit.age += dt), { looks } = host, u = clamp(t / SPITS), part = u * mix(u, 1, 0.45) * (1 + 0.55 * u * (1 - u));
    looks.open = Math.max(looks.open, smooth(-0.06, 0.06, t)), looks.cheeks = CHEEKS * smooth(0.9 * SPITS, 0.1 * SPITS, t), looks.pout = 0.9 * smooth(0.6 * SPITS, 0, t), looks.shut = 0;
    host.passes = smooth(1.2, 0.8, part);
    if (t >= SPITS) return void (exit.isOut = true, drawn.by = 0, host.within = null);
    const long = you.width * me.skin.long, x = you.x - mouthX, y = you.y - mouthY, along = mix(-exit.from, 0.95 * long, part), aside = (y * outX - x * outY) * smooth(0.35, 1, part), deep = Math.hypot(host.place(IN)[0] - mouthX, host.place(IN)[1] - mouthY) || 1, down = clamp(-along / deep), size = (0.5 * you.width * drawn.fits) / host.width;
    drawn.x = mouthX + outX * along - outY * aside - you.x, drawn.y = mouthY + outY * along + outX * aside - you.y;
    looksOut(you, outX, outY, smooth(1.25, 0.5, part));
    // The skin holds you until your middle is through.
    host.within = along < 0 ? { s: mix(0.04, IN, down), radius: Math.min(0.46, 1.04 * size) * smooth(0, 0.3, down) * (1 + 0.45 * smooth(0.5, 0, part)), clear: smooth(1, 0.6, part) } : null;
    // At first nothing of you is out, then as much as comes, and what is out unfolds.
    holdsTo(host, smooth(1, 0.72, part), 3, (behind) => mix(behind, 1.5 * long, smooth(0, 0.22, part)), true, true);
  }
  /** Afterwards: you are drawn nearer and nearer to where you are, never much faster than half as fast as you swim, or you would seem to swim against the hand. You swing out round, and your eyes open. */
  function swings({ you }: Truth, me: Body, dt: number): void {
    const far = Math.hypot(drawn.x, drawn.y), less = Math.min(far * (1 - Math.exp(-dt / 0.10)), (0.6 * Math.hypot(you.vx, you.vy) + 1.2 * you.width) * dt), t = exit.age;
    if (far) drawn.x *= 1 - less / far, drawn.y *= 1 - less / far;
    // As a drop that comes off: long at first, then round, and once more a little.
    drawn.fits = 1 + (drawn.fits - 1) * Math.exp(-dt / 0.05) + (t < 0.9 ? 0.55 * dt * Math.cos(17 * t) * Math.exp(-t / 0.22) * 4 : 0);
    drawn.leans *= Math.exp(-dt / 0.08), drawn.rolls *= Math.exp(-dt / 0.08), me.looks.shut = Math.max(me.looks.shut, smooth(0.30, 0.16, t));
  }
  /** It has had you: it shakes itself, its eyes narrow, and its mouth is a sour one. */
  function sour(host: Body): void {
    const t = exit.age - SPITS, much = smooth(0, 0.12, t) * smooth(SOUR, 0.6 * SOUR, t), { looks } = host;
    drawn.spat = exit.by, drawn.shakes = SHAKES * Math.sin(6.2832 * SHAKEN * Math.max(0, t)) * smooth(0, 0.08, t) * Math.exp(-Math.max(0, t) / 0.30);
    // First its lips close behind your last fin, pushed out.
    looks.open = Math.max(looks.open, smooth(SHUTS, 0, t)), looks.pout = 0.9 * Math.sin(Math.PI * clamp(t / (2.2 * SHUTS))), looks.cheeks = 0;
    looks.beam = -1.1 * much, looks.shut = Math.max(0.16 * much, 0.94 * smooth(0.02, 0.09, t) * smooth(0.40, 0.26, t));
  }
  /** Somebody has let go of you just now: out of its mouth, or an arm out of its curl. */
  function lets({ you }: Truth, me: Body, bodyOf: (id: number) => Body | undefined, events: readonly GameEvent[]): void {
    for (const event of events) if (event.kind === "spat") {
      const host = bodyOf(event.id), hasLips = !!host && entry.by === event.id && !!host.skin.lips;
      Object.assign(exit, { by: event.id, age: 0, isOut: !hasLips, hasLips, from: 0 });
      if (hasLips) { const [mouthX, mouthY] = mouthOf(host), [bellyX, bellyY] = host.place(IN); exit.from = waitsAt(host, me, Math.hypot(bellyX - mouthX, bellyY - mouthY)); }
      drawn.spits = { x: you.x, y: you.y, outX: 0, outY: 0, since: 0 };
    }
  }

  /** An arm has hold of you: its tip goes round your waist and squeezes, you are pressed thin there and bulge before and behind, your eyes shut, and you wriggle. Then it lets go all at once. */
  function gripped({ creatures }: Truth, me: Body, bodyOf: (id: number) => Body | undefined, events: readonly GameEvent[], dt: number): void {
    for (const event of events) if (event.kind === "arm" && event.state === "holds") Object.assign(grip, { id: creatures.find(({ kind }) => kind === "arm")?.id ?? 0, age: 0, out: -1, on: 0 }); else if (event.kind === "spat" && event.id === grip.id) grip.out = 0; else if (event.kind === "start") grip.id = 0;
    const its = grip.id ? bodyOf(grip.id) : undefined;
    if (!its || grip.out > UNWINDS) return void (grip.id = 0, drawn.grip = null, me.grip *= Math.exp(-dt / 0.03), me.grip < 0.01 && (me.grip = 0));
    const { age } = grip, isHeld = grip.out < 0, squeezes = 0.5 - 0.5 * Math.cos(6.2832 * SQUEEZES * Math.max(0, age - WINDS));
    grip.age += dt, isHeld || (grip.out += dt);
    grip.much = isHeld ? smooth(0, WINDS, grip.age) : smooth(UNWINDS, 0, grip.out);
    me.grip = isHeld ? smooth(0.5 * WINDS, 1.2 * WINDS, age) * (0.75 + 0.4 * squeezes) : me.grip * Math.exp(-dt / 0.03);
    its.puffs = 0.16 * (1 - grip.much), its.looks.open = 1;
    if (!isHeld) return;
    const { looks } = me, tight = smooth(0.25 * WINDS, WINDS, age);
    looks.shut = Math.max(looks.shut, 0.94 * tight), looks.cheeks = Math.max(looks.cheeks, (0.6 + 0.5 * squeezes) * tight), drawn.leans = WRIGGLES * tight * Math.sin(6.2832 * 1.5 * SQUEEZES * (age - 0.25 * WINDS));
  }
  /** Where that is, once all bodies are where this picture has them. */
  function winds(me: Body, its: Body, { x: viewX, y: viewY, wide, tall }: Truth["view"]): void {
    const { at } = FEEL.grip, { much } = grip;
    const [tipX, tipY] = its.place(0), [rootX, rootY] = its.place(0.5), long = Math.hypot(tipX - rootX, tipY - rootY) || 1, wayX = (tipX - rootX) / long, wayY = (tipY - rootY) / long;
    if (grip.out < 0) {
      const i = Math.round(at * (ALONG - 1)), up = me.skin.radius[AROUND * i]!, low = me.skin.radius[AROUND * i + AROUND / 2]!, thin = 1 - me.pressed(at), { ox, oy } = me.frame(at), [x, y] = me.place(at), [frontX, frontY] = me.place(at - 0.12), [backX, backY] = me.place(at + 0.12), off = 0.5 * (up - low) * thin * me.width;
      grip.x = x + off * ox, grip.y = y + off * oy, grip.wide = 0.5 * (up + low) * thin * me.width;
      const goesX = frontX - backX, goesY = frontY - backY;
      if (!grip.on) grip.on = goesX * wayX + goesY * wayY < 0 ? -1 : 1, grip.side = grip.on * (goesX * wayY - goesY * wayX) < 0 ? -1 : 1;
      grip.lies = Math.atan2(grip.on * goesY, grip.on * goesX);
    }
    const cos = Math.cos(grip.lies), sin = Math.sin(grip.lies), along = Math.abs(cos * wayX + sin * wayY);
    // Along you it needs a little way until it goes round, so it begins that before your waist.
    const x = grip.x - 0.75 * wayX * along, y = grip.y - 0.75 * wayY * along;
    // Nobody ever sees where it ends: when that is close to the edge, less of it goes round you.
    const [endX, endY] = its.place(1), edge = Math.min((0.5 * wide + Math.sign(wayX) * (x - viewX)) / Math.max(1e-3, Math.abs(wayX)), (0.5 * tall + Math.sign(wayY) * (y - viewY)) / Math.max(1e-3, Math.abs(wayY)));
    grip.long = clamp(Math.hypot(tipX - endX, tipY - endY) - edge - ENDS, 2.4, WOUND);
    drawn.grip = { id: grip.id, x, y, wayX, wayY, wide: grip.wide / (0.04 + 0.96 * much) + 1.2 * (1 - much), onX: much * (x + grip.long * wayX - tipX), onY: much * (y + grip.long * wayY - tipY), lies: grip.lies, side: grip.side };
  }

  return {
    step(truth: Truth, me: Body, bodyOf: (id: number) => Body | undefined, events: readonly GameEvent[], dt: number): void {
      const { inside } = truth, host = inside && bodyOf(inside.by);
      bites(truth, me, events, dt), lets(truth, me, bodyOf, events);
      drawn.spat = drawn.shakes = drawn.by = 0, drawn.gate = null;
      if (events.some(({ kind }) => kind === "start")) drawn.x = drawn.y = drawn.leans = drawn.rolls = 0, drawn.fits = 1, drawn.spits = null, exit.age = 9, exit.isOut = true;
      const last = exit.age < 4 && inside?.by !== exit.by ? bodyOf(exit.by) : undefined;
      if (host) drawn.by = inside.by, exit.age += dt, enters(truth, me, host, dt);
      else {
        entry.by = 0, drawn.turns *= Math.exp(-dt / 0.08);
        if (!exit.isOut && last) drawn.by = exit.by, leaves(truth, me, last, dt);
        else exit.isOut = true, exit.age += dt, swings(truth, me, dt);
      }
      if (last && exit.hasLips && exit.isOut) sour(last);
      if (drawn.spits) {
        const { x, y, since } = drawn.spits, [atX, atY, outX, outY] = last && exit.hasLips ? mouthOf(last) : [x, y, 0, 0], far = last ? 0.9 * last.width : 0;
        drawn.spits = since > 1 ? null : { x: atX, y: atY, outX: far * outX, outY: far * outY, since: since + dt };
      }
      passes(truth, me, bodyOf, dt), gripped(truth, me, bodyOf, events, dt);
    },
    /** All bodies are where this picture has them: so is the gate. Whoever rushes has gone on since, and a rim beside the one that is seen would cut you in the open. */
    holds(me: Body, bodyOf: (id: number) => Body | undefined, view: Truth["view"]): void {
      const arm = grip.id ? bodyOf(grip.id) : undefined;
      if (arm) winds(me, arm, view);
      const { gate } = drawn;
      if (!gate || !lips) return;
      const { host, x, y } = lips, [frontX, frontY] = host.place(0), dx = (host.skin.lips ? host.lipX : frontX) - x, dy = (host.skin.lips ? host.lipY : frontY) - y, [inX, inY, ...large] = gate.room;
      drawn.gate = { ...gate, x: gate.x + dx, y: gate.y + dy, room: [inX + dx, inY + dy, ...large] }, lips = null;
    },
  };
}
