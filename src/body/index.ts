import type { Bodies, Creature, Floating, GameEvent, Shape, Solved, Truth } from "../contract.ts";
import { clamp, mix, smooth, TICK, wrap } from "../core.ts";
import { makes, shapeOf, youOf } from "../looks/index.ts";
import { Belly } from "./belly.ts";
import { Body, type Lead } from "./body.ts";
import { clockOf, follow, type Swing } from "./clock.ts";
import { Mine, shows } from "./face.ts";
import { Flesh } from "./flesh.ts";
import { Juice } from "./juice.ts";
import { createTrembles } from "./tremble.ts";
import { BODY_ROWS, MOST_BODIES } from "./rows.ts";
import { ALONG, between, skinOf, skins } from "./skin.ts";

interface Kept { readonly body: Body; readonly kind: string; readonly colour: number; readonly solved: { id: number; row: number; shows: number }; lead: Lead; belly: Belly | null; isWanted: boolean; /** Seconds since the solver took it. */ age: number; /** When something ran into it last. */ hitAt: number }

/** Seconds from the bite to the belly, for the eye: the rules are quicker. */
const ENTERS = 0.40;
/** So much of the time in which you stretch over somebody goes by until your lips are there. */
const LANDS = 0.12, /** The kraken without its arms ends there on its spine. */ BARE = 0.60;
/** Whoever was swallowed whole is so wide in your belly at most, and so long, in your widths. It bursts there into its colour after so many seconds. A great fish becomes light more slowly: from when, and within what time. */
const WHOLE = { wide: 0.46, long: 0.72, pops: 0.84, glows: 0.45, flows: 0.95 } as const;
/** Where one sits in a belly, as a part of its length, and which ways one pushes, one after the other: to its back, down, to whoever looks. */
const IN = 0.36, PUSHES = [0.3, 2.9, 1.2, 5.9, 3.5, 1.9];

/** Those who matter are real soft bodies: you, whoever has you or whom you stretch over, hunters, the giant, and then the largest that are near. */
export function createBodies(shape: (kind: string) => Shape = shapeOf): Bodies & { readonly flesh: Flesh } {
  const rows = new Float32Array(4 * ALONG * BODY_ROWS * MOST_BODIES), kept = new Map<number, Kept>(), solved = new Map<number, Solved>(), floating: Floating[] = [], torn: { body: Body; lead: Lead; row: number; kind: string; colour: number }[] = [], taken: { one: Creature; body: Body; lead: Lead; row: number; age: number; isGreat: boolean }[] = [], free = Array.from({ length: MOST_BODIES }, (_, i) => MOST_BODIES - 1 - i);
  /** The one that you stretch over. */
  let sock: Creature | null = null;
  /** The last push from inside, and how far you are drawn beside the place where the rules have you. */
  const push = { x: 0, y: 0, age: 9 }, held = { x: 0, y: 0 };
  /** How you get into somebody's belly: to its lips, small enough for them, and then down inside. Whose, how long since, from where beside its lips, and how much of your size is left just now. */
  const entry = { by: 0, age: 9, x: 0, y: 0, fits: 1 };
  let pushes = 0;
  const tremble = createTrembles();
  /** What is soft in all of them. The page may say how much of that one sees: ?jelly=0 to 1. */
  const flesh = new Flesh(), asked = Number.parseFloat(new URLSearchParams(globalThis.location?.search ?? "").get("jelly") ?? "0.5");
  flesh.jelly = clamp(Number.isFinite(asked) ? asked : 0.5);
  const wanted: Creature[] = [];
  let self = 0;
  /** Within so many seconds one goes over into what the solver makes of it, or back. Whoever is taken stays at least so long, and only one that matters so many times more takes its place. */
  const FADES = 0.3, STAYS = 1.5, MORE = 2;
  function choose({ you, creatures, inside, giant, view }: Truth): void {
    const worth = (one: Creature): number => {
      if (one === you) return 1e9;
      if (one.id === you.sockOf || one.id === inside?.by) return 1e8;
      // Whom you have in you has a place of its own (`taken`), and the great one too.
      if (one.heldBy) return -1;
      // An arm of the kraken always: it is so long that its middle is far out of a narrow picture while one sees its tip already.
      if (one.id === giant.id || one.bitten) return 1e7;
      const its = kept.get(one.id), far = Math.max(Math.abs(one.x - view.x) / (0.5 * view.wide + one.width), Math.abs(one.y - view.y) / (0.5 * view.tall + one.width));
      // It is taken before one sees it, if there is room, and left only when it is much smaller or farther than those that are taken.
      if (its ? far > 1.9 || one.width < 0.42 * you.width : far > 1.5 || one.width < 0.60 * you.width) return -1;
      return ((one.mood === "hunts" || one.mood === "winds" || one.mood === "rushes" ? 1000 : 0) + (100 * one.width) / you.width) * (its ? (its.age < STAYS ? 1e3 : MORE) : 1) * (far < 1 ? 2 : 1);
    };
    wanted.length = 0;
    const all: [number, Creature][] = [];
    for (const one of [you, ...creatures]) { const much = worth(one); if (much > 0) all.push([much, one]); }
    all.sort((a, b) => b[0] - a[0]);
    // One row stays free for whoever is on its way out, and one more when the giant is about to come.
    for (const [much, one] of all.slice(0, MOST_BODIES)) if (wanted.length < MOST_BODIES - (giant.state === "current" ? 2 : 1) || much >= 1e7) wanted.push(one);
    for (const [id, its] of kept) its.isWanted = wanted.some((one) => one.id === id);
    // Those go on being solved until they have faded out, as long as they are there.
    for (const one of creatures) { const its = kept.get(one.id); if (its && !its.isWanted && !one.heldBy && its.solved.shows > 0 && wanted.length < MOST_BODIES) wanted.push(one); }
  }
  /** Who may touch whom: all that are near each other, but for those of whom one is in the other. */
  function touching(all: readonly Kept[], you: Truth["you"], host: Kept | null | undefined): void {
    flesh.parts();
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i]!, b = all[j]!, isYours = a.solved.id === you.id || b.solved.id === you.id;
      if (isYours && (a === host || b === host || a.solved.id === you.sockOf || b.solved.id === you.sockOf)) continue;
      if (Math.hypot(a.lead.x - b.lead.x, a.lead.y - b.lead.y) < 1.1 * (a.body.width * a.body.skin.long + b.body.width * b.body.skin.long) * 0.5 + 0.2) flesh.meets(a.solved.row, b.solved.row);
    }
  }
  /** Something runs into it at a place: it gives there, the other side goes out, and all of it shakes after. */
  function hit(one: Kept | undefined, x: number, y: number, much: number): void {
    // One after the other at once would crumple it.
    if (!one || one.body.time - one.hitAt < 0.22) return;
    one.hitAt = one.body.time;
    const { body, solved: { row } } = one, { ox, oy, ax, ay } = body.frame(0.35), [mx, my] = body.place(0.35), dx = mx - x, dy = my - y, far = Math.hypot(dx, dy) || 1, along = (dx * ax + dy * ay) / far, up = Math.abs(dx * ox + dy * oy) / far;
    // From ahead it gets shorter and taller, from above flatter.
    flesh.kick(row, clamp(0.35 + (far * along) / body.long, 0.08, 0.8), 0.42, (3.0 * much * dx) / far, (3.0 * much * dy) / far, 0, 3.0 * much * (along * along - up * up));
  }
  const mine = new Mine();
  /** Its head nods as softly as its size allows, or that would shake it. And its belly is so far along it. */
  const lift: Swing = { at: 0, speed: 0 }, BELLY = 0.36;
  /** As wide as one sees you: you get larger with the pop in your belly, and not evenly over the time. Never more than so much behind. */
  let worn = 0;
  const BEHIND = 0.08;
  const leadOf = (one: Creature, speedX: number, speedY: number): Lead => ({ x: one.x + (one.id === self ? held.x : 0), y: one.y + (one.id === self ? held.y : 0), vx: speedX, vy: speedY, pitch: one.pitch + (one.id === self ? lift.at : 0), roll: one.roll, bend: one.bend, width: one.id === self ? worn * entry.fits : /* A ball is made by the skin. */ skinOf(shape(one.kind)).opens ? one.rests ?? one.width : one.width, isLed: one.id === self, mouth: one.id === self ? 0 : one.mouth * 0.9, gape: 0.34, aims: 0 });

  /** It has melted in your belly, and its place is free. */
  const gone = ({ one, body, row }: (typeof taken)[number]): void => { body.goesOut(), solved.delete(one.id), flesh.leaves(row), free.push(row); };
  const juice = new Juice(flesh.code);
  let isFull = false, isReady = false;
  /** How hard the last meals have kicked its belly, as far as that still swings. */
  let kicked = 0;
  /** Kinds whose skin and flesh are still to be measured, a little in each call. */
  const later: string[] = [];
  /** Does a little of that, and tells whether it is done: its shape, its skin, and then its flesh. */
  const measures = (kind: string): boolean => (shape !== shapeOf || makes(kind)) && skins(shape(kind)) && flesh.measures(skinOf(shape(kind)));
  return {
    prepare(kinds: readonly string[]): boolean {
      if (!later.length) later.push(...kinds);
      if (!later[0] || measures(later[0])) later.shift();
      return later.length === 0;
    },
    solved, rows, floating, torn, taken, flesh, juice, trembles: tremble.out, self: mine.self, startled: mine.startled, beats: mine.beats,
    step(dt: number, truth: Truth, events: readonly GameEvent[]) {
      const { you, view, giant, inside, sea: { look: { juices } } } = truth;
      if (events.some(({ kind }) => kind === "arrived")) flesh.shrinks(kept.get(you.id)!.body.width / you.width);
      if (events.some(({ kind }) => kind === "arrived")) { const by = kept.get(you.id)!.body.width / you.width; for (const { body } of taken) body.shrinks(by); for (const { body, belly, lead } of kept.values()) body.shrinks(by), belly?.shrinks(by), Object.assign(lead, { x: lead.x / by, y: lead.y / by, vx: lead.vx / by, vy: lead.vy / by, width: lead.width / by }); }
      const me_ = kept.get(you.id);
      choose(truth), (self = you.id);
      { const { vx = 0, vy = 0 } = kept.get(you.id)?.lead ?? {}; mine.step(dt, truth, events, vx, vy, BELLY * skinOf(shape(youOf(truth.depth))).long), follow(lift, mine.nods, 1.6 * clockOf(you.width), dt); }
      const waits = truth.phase === "running" && !you.sockOf && !inside && mine.gulps.length > 0 && !mine.pops.length && you.width >= worn && !events.some(({ kind }) => kind === "sock" || kind === "arrived" || kind === "start");
      worn = waits ? Math.max(worn, you.width / (1 + BEHIND)) : you.width;
      for (const event of events) if (event.kind === "burst") {
        // Whoever has burst flies apart where it was.
        const its = kept.get(event.id);
        if (!its) continue;
        kept.delete(event.id), solved.delete(event.id), its.body.burst(IN + 0.16 * Math.sin(2.4 * pushes), PUSHES[(pushes + PUSHES.length - 1) % PUSHES.length]!), torn.push({ body: its.body, lead: its.lead, row: its.solved.row, kind: its.kind, colour: its.colour });
      }
      for (let i = torn.length - 1; i >= 0; i--) if (torn[i]!.body.bursts >= 1) free.push(torn[i]!.row), flesh.leaves(torn[i]!.row), torn.splice(i, 1);
      // Whom you have swallowed whole keeps its body, and its place there.
      if (me_?.body.over && !you.sockOf && sock && kept.has(sock.id)) {
        const its = kept.get(sock.id)!;
        kept.delete(sock.id);
        for (const old of taken.splice(0)) gone(old);
        taken.push({ one: { ...sock, heldBy: 0, held: 0 }, body: its.body, lead: its.lead, row: its.solved.row, age: 0, isGreat: truth.phase === "pulling" });
      }
      while (torn.length + taken.length + wanted.length > MOST_BODIES) wanted.pop();
      for (const [id, { solved: { row } }] of kept) if (!wanted.some((one) => one.id === id)) kept.delete(id), solved.delete(id), flesh.leaves(row), free.push(row);
      for (const one of wanted) if (!kept.has(one.id)) {
        const lead = leadOf(one, one.speed * Math.cos(one.heading), one.speed * Math.sin(one.heading)), its = { id: one.id, row: free.pop()!, shows: one === you || one.id === giant.id || one.id === inside?.by || one.id === you.sockOf ? 1 : 0 };
        kept.set(one.id, { kind: one.kind, colour: one.colour, body: new Body(skinOf(shape(one === you ? youOf(truth.depth) : one.kind)), lead, juices[one.colour]!), solved: its, lead, belly: one === you ? new Belly() : null, isWanted: true, age: 0, hitAt: -9 }), solved.set(one.id, its), flesh.takes(its.row, kept.get(one.id)!.body);
      }
      // Whoever was there before its own looks were fetched.
      for (const { body, kind, solved: { id, row } } of kept.values()) if (id !== you.id && body.skin !== skinOf(shape(kind))) (body.skin = skinOf(shape(kind))), flesh.becomes(row);
      for (const its of kept.values()) its.age += dt, its.solved.shows = clamp(its.solved.shows + (its.isWanted ? dt : -dt) / FADES);
      const me = kept.get(you.id)!;
      {
        // Your spine gets as long as that of your next form while you go over into it.
        const { form, part, grown } = mine.self, now = skinOf(shape(youOf(form)));
        if (part > 0 && part < 1) { const skin = between(now, skinOf(shape(youOf(form + 1))), smooth(0.1, 0.9, part)); flesh.goesOver(skin, now), (me.body.skin = skin); }
        else { const skin = part === 1 ? skinOf(shape(youOf(form + 1))) : now; if (me.body.skin !== skin) (me.body.skin = skin), flesh.becomes(me.solved.row); }
        // It is measured long before.
        if (!isReady && grown > 0.5) isReady = measures(youOf(form + 1));
        if (events.some(({ kind }) => kind === "arrived" || kind === "start")) isReady = false;
      }
      if (!isFull || events.some(({ kind }) => kind === "start")) juice.fill(me.body), (isFull = true);
      for (const event of events) {
        if (event.kind === "sip") juice.sip(juices[event.colour]!);
        else if (event.kind === "bump") { const much = clamp(event.speed / (7 * you.width), 0.25, 1); me.body.bump(event.x, event.y, much), kept.get(event.id)?.body.bump(event.x, event.y, 0.8 * much), hit(me, event.x, event.y, much), hit(kept.get(event.id), event.x, event.y, 1.2 * much); }
        else if (event.kind === "arm" && (event.state === "bitten" || event.state === "ends")) {
          // It flinches: a blow runs through all of it.
          const its = kept.get(giant.id);
          if (its) hit(its, its.lead.x, its.lead.y + 0.2 * its.body.width, 1.3);
        }
        else if (event.kind === "start") me.body.gulp(0, juices[you.colour]!);
      }
      for (const gulp of mine.begins) me.belly!.take({ ...gulp.event, kind: gulp.event.of }, you, skinOf(shape(gulp.event.of)).long, 0, gulp);
      for (const { size, event } of mine.snaps) me.body.gulp(0.5 * size * you.width, juices[event.colour]!);
      Object.assign(me.body.looks, mine.face);
      // The golden tip of an arm: your lips part as it comes near, hold it, and pull at it until it snaps off.
      for (const { solved: { id }, body } of kept.values()) if (body.skin.rolls) {
        const one = truth.creatures.find((other) => other.id === id), isNear = !!one && one.mood === "sleepy" && one.arms !== 0 && !inside && !you.sockOf, [tipX, tipY] = body.place(0), far = isNear ? Math.hypot(tipX - me.body.lipX, tipY - me.body.lipY) / you.width : 9, held = isNear ? one.held : 0, { looks } = me.body;
        body.pulled = held > 0 ? { x: me.body.lipX, y: me.body.lipY, much: smooth(0, 0.6, held) } : null;
        const parts = Math.max(smooth(1.5, 0.5, far), smooth(0, 0.25, held));
        if (parts > looks.open) looks.open = parts, looks.gape = mix(0.17, 0.10, smooth(0.6, 1, held));
      }
      for (const { solved: { id }, body } of kept.values()) { const one = body.skin.lips && id !== you.id && truth.creatures.find((other) => other.id === id); if (one) shows(body.looks, one, mine.startled.get(id) ?? 0, body.throat); }
      // Whoever can blows itself up as it winds up, and a little with fright, and lets go of it all as it rushes.
      for (const { solved: { id }, body } of kept.values()) if (body.skin.opens) {
        const one = truth.creatures.find((other) => other.id === id);
        // An arm rolls up its tip as it winds up, reaches out, and lies there with only its tip curled when it has missed.
        if (body.skin.rolls) { body.looks.open = one?.mood === "winds" ? smooth(0, 0.9, one.part) : one?.mood === "rushes" || one?.mood === "sleepy" ? 1 : 0.12, body.puffs = one?.mood === "winds" ? 0.3 + 0.7 * smooth(0, 0.7, one.part) : one?.mood === "rushes" || one?.mood === "sleepy" ? 0.16 * (1 - smooth(0, 0.6, one.held)) : 0.3; continue; }
        body.puffs = one?.blown || (one?.blown === undefined && one?.mood === "winds" ? 1 : 0) || 0.45 * (mine.startled.get(id) ?? 0); }
      tremble.step(dt, truth, events, flesh.soft, (id, x, y, much) => hit(kept.get(id), x, y, 0.8 * much));
      // In somebody's belly: one fills it, and every press is a push against its skin, now here, now there.
      const host = inside && kept.get(inside.by);
      for (const event of events) if (event.kind === "press" && host) {
        const turn = PUSHES[pushes++ % PUSHES.length]!;
        host.body.poke(IN + 0.16 * Math.sin(2.4 * pushes), turn, 1), push.x = Math.sin(turn + 9 * pushes) * 0.5, push.y = Math.cos(turn), push.age = 0, me.body.poke(0.1, 0, -0.4);
      }
      push.age += dt, me.body.dash = you.dash, me.body.tucks += ((inside ? 1 : 0.8 * you.dash) - me.body.tucks) * (1 - Math.exp(-dt / 0.08));
      if (events.some(({ kind }) => kind === "pull")) me.belly!.flow(1.1);
      if (host) {
        const { body } = host, hasLips = !!body.skin.lips, [frontX, frontY] = body.place(0), mouthX = hasLips ? body.lipX : frontX, mouthY = hasLips ? body.lipY : frontY;
        if (entry.by !== inside.by) entry.by = inside.by, entry.age = 0, entry.x = you.x + held.x - mouthX, entry.y = you.y + held.y - mouthY;
        entry.age += dt;
        // The first third to its lips, the rest from there to its belly.
        const goes = clamp(entry.age / ENTERS), there = smooth(0, 0.34, goes), down = smooth(0.30, 1, goes), small = Math.min(1, Math.max(0.42, (2.6 * Math.min(body.narrow, 0.25) * body.width) / you.width));
        entry.fits = mix(1, small, there) * mix(1, 1 / small, smooth(0.45, 1, goes)), body.passes = smooth(0.12, 0.32, goes) * smooth(0.62, 0.42, goes);
        if (hasLips) body.looks.open = Math.max(body.looks.open, smooth(0.66, 0.48, goes));
        const size = (0.5 * you.width * entry.fits) / body.width, much = push.age < 0.4 ? Math.sin(Math.PI * clamp(push.age / 0.26)) : 0;
        body.within = down <= 0 ? null : { s: mix(0.04, IN, down), up: 0.10 * push.y * much, radius: Math.min(0.46, 1.04 * size) }, body.strain += (inside.presses / inside.needs - body.strain) * (1 - Math.exp(-dt / 0.06));
        const [hx, hy] = body.place(mix(0, IN, down)), room = Math.max(0.05, 0.42 - 0.75 * size) * body.width, by = smooth(0, 0.35, down);
        // At its lips first, and with them wherever they go.
        held.x = mix(mouthX + entry.x * (1 - there), hx + push.x * much * room, by) - you.x, held.y = mix(mouthY + entry.y * (1 - there), hy + push.y * much * room, by) - you.y;
      } else held.x *= Math.exp(-dt / 0.08), held.y *= Math.exp(-dt / 0.08), entry.by = 0, entry.fits += (1 - entry.fits) * (1 - Math.exp(-dt / 0.08));
      for (const { body } of kept.values()) if (body !== host?.body && body.within) body.within = null, body.strain = 0, body.passes = 0;
      // Over somebody like a sock.
      const prey = you.sockOf ? kept.get(you.sockOf) : undefined, other = prey && truth.creatures.find(({ id }) => id === you.sockOf);
      if (other) sock = { ...other };
      if (prey && !me.body.over) me.body.begins(prey.body, other?.arms === 0 ? BARE : 1), me.belly!.flow(0.35);
      if (me.body.over && prey) me.body.over.part = clamp((you.sock - LANDS) / (1 - LANDS));
      if (me.body.over && !prey) {
        me.body.takesOver(leadOf(you, me.lead.vx, me.lead.vy)), flesh.lay(me.solved.row), me.lead = leadOf(you, me.lead.vx, me.lead.vy);
        const its = taken.at(-1);
        if (sock && its && !its.age) its.body.goesInto(me.body, Math.min(WHOLE.wide, WHOLE.long / its.body.skin.long));
        if (sock) me.body.gulp(0, juices[sock.colour]!), (sock = null);
      }
      // In steps of the rules, between what they said before and now: first all spines, then the flesh that hangs on them.
      const steps = Math.max(1, Math.round(dt / TICK)), h = dt / steps;
      const all = wanted.map((one) => {
        const its = kept.get(one.id)!, { lead: was } = its, at = leadOf(one, 0, 0), jumps = Math.hypot(at.x - was.x, at.y - was.y) > 6 * one.width, vx = jumps ? 0 : (at.x - was.x) / dt, vy = jumps ? 0 : (at.y - was.y) / dt;
        return { one, its, was, jumps, vx, vy, now: { ...at, vx, vy } };
      });
      touching(all.map(({ its }) => its), you, host);
      for (let n = 1; n <= steps; n++) {
        const part = n / steps;
        for (const { one, its: { body }, was, now, jumps, vx, vy } of all) body.step({ x: jumps ? now.x : was.x + (now.x - was.x) * part, y: jumps ? now.y : was.y + (now.y - was.y) * part, vx: was.vx + (vx - was.vx) * part, vy: was.vy + (vy - was.vy) * part, pitch: was.pitch + wrap(one.pitch - was.pitch) * part, roll: was.roll + (one.roll - was.roll) * part, bend: was.bend + (one.bend - was.bend) * part, width: was.width + (one.width - was.width) * part, mouth: was.mouth + (now.mouth - was.mouth) * part, gape: now.gape, aims: now.aims, isLed: now.isLed }, h);
        for (const { body, lead } of taken) body.step(lead, h);
        for (const { body, lead } of torn) body.step({ ...lead, x: (lead as { x: number }).x += lead.vx * h, y: (lead as { y: number }).y += lead.vy * h, mouth: 0 }, h);
        if (n === 1) for (const { its, jumps } of all) if (jumps) flesh.lay(its.solved.row);
        // A meal that gets to the belly makes all of it swing: out, and to the way that it came.
        const lands = me.body.lands(), { ax, ay, az } = me.body.frame(0.3), great = me.body.isGreat(lands), hard = lands && 0.6 + 1.0 * lands + great * (1.1 + 3.4 * lands);
        if (lands) flesh.swell(me.solved.row, 0.10 + 0.2 * lands + great * (0.05 + 0.1 * lands));
        // As long as it still swings from the last one, the next adds only what it is harder than that: many small ones are not a great one.
        const kicks = Math.max(0, hard - kicked);
        kicked = Math.max(kicked, hard) * Math.exp(-h * 1.2 * clockOf(you.width));
        if (kicks) flesh.kick(me.solved.row, 0.30, 0.34, -0.5 * kicks * ax, -0.5 * kicks * ay - 0.35 * kicks, -0.5 * kicks * az, kicks);
        flesh.step(h, you.x, you.y), juice.feels(me.body, h, juices[you.colour]!);
      }
      flesh.show(dt), juice.show();
      for (const { one, its, now } of all) its.lead = now, its.belly?.step(its.body, one, dt), its.body.write(rows, its.solved.row, view.x, view.y, flesh.out);
      for (const { body, row } of torn) body.write(rows, row, view.x, view.y, flesh.out);
      for (const its of [...taken]) {
        const { body, row, one, isGreat } = its;
        its.age += dt;
        // A great one lights up and becomes your light, any other bursts into its colour.
        const flows = isGreat ? smooth(WHOLE.glows, WHOLE.glows + WHOLE.flows, its.age) : smooth(0.7 * WHOLE.pops, WHOLE.pops, its.age), [x, y] = body.place(0.5);
        body.glow = Math.max(body.glow, 0.9 * flows), (body.melts = isGreat ? smooth(0.45, 1, flows) : 0.45 * flows), its.one = { ...one, x, y, width: body.width };
        if (flows < 1) { body.write(rows, row, view.x, view.y, flesh.out); continue; }
        if (isGreat) me.body.glow = Math.min(1, me.body.glow + 0.34);
        else me.body.glow = Math.min(1, me.body.glow + 0.40), juice.pop(0, 0, 0.5, juices[one.colour]!);
        taken.splice(taken.indexOf(its), 1), gone(its);
      }
      // What has got to the belly bursts there, and its colour shoots through the juice.
      for (const { u, v, size, colour } of me.belly!.pops) juice.pop(0.40 * me.body.skin.long - u, v, clamp(size, 0.1, 0.7), juices[colour]!);
      me.belly!.pops.length = 0;
      floating.length = 0;
      for (const { belly } of kept.values()) if (belly) floating.push(...belly.meals);
    },
  };
}
