import type { Bodies, Creature, Floating, GameEvent, Shape, Solved, Truth } from "../contract.ts";
import { clamp, smooth, TICK, wrap, noseX, noseY } from "../core.ts";
import { shapeOf } from "../looks/index.ts";
import { Belly } from "./belly.ts";
import { Body, type Lead } from "./body.ts";
import { clockOf } from "./clock.ts";
import { Flesh } from "./flesh.ts";
import { Juice } from "./juice.ts";
import { createTrembles } from "./tremble.ts";
import { BODY_ROWS, MOST_BODIES } from "./rows.ts";
import { VIEW } from "../rules/view.ts";
import { ALONG, skinOf } from "./skin.ts";

interface Kept { readonly body: Body; readonly kind: string; readonly colour: number; readonly solved: { id: number; row: number; shows: number }; lead: Lead; belly: Belly | null; isWanted: boolean; /** Seconds since the solver took it. */ age: number; /** When something ran into it last. */ hitAt: number }

/** Where one sits in a belly, as a part of its length, and which ways one pushes, one after the other: to its back, down, to whoever looks. */
const IN = 0.36, PUSHES = [0.3, 2.9, 1.2, 5.9, 3.5, 1.9];

/** Those who matter are real soft bodies: you, whoever has you or whom you stretch over, hunters, the giant, and then the largest that are near. */
export function createBodies(shape: (kind: string) => Shape = shapeOf): Bodies & { readonly flesh: Flesh } {
  const rows = new Float32Array(4 * ALONG * BODY_ROWS * MOST_BODIES), kept = new Map<number, Kept>(), solved = new Map<number, Solved>(), floating: Floating[] = [], torn: { body: Body; lead: Lead; row: number; kind: string; colour: number }[] = [], free = Array.from({ length: MOST_BODIES }, (_, i) => MOST_BODIES - 1 - i);
  /** The one that you stretch over. */
  let sock: Pick<Creature, "kind" | "colour" | "x" | "y" | "width"> | null = null;
  /** The last push from inside, and how far you are drawn beside the place where the rules have you. */
  const push = { x: 0, y: 0, age: 9 }, held = { x: 0, y: 0 };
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
      if (one.id === giant.id) return 1e7;
      if (one.heldBy) return -1;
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
  /** Only as wide as the meal needs, and only in the last moment. */
  const mouth = { mouth: 0, gape: 0.2, aims: 0 };
  function looks({ you, creatures, inside, phase }: Truth, me: Lead | null): void {
    mouth.mouth = 0;
    if (inside || !me || phase === "pulling") return;
    const cos = noseX(you), sin = noseY(you);
    for (const one of creatures) {
      if (one.heldBy || (one.fit !== "food" && one.fit !== "sock")) continue;
      // Where its near end is, from the lips. Of one that is swallowed from behind that is its tail.
      const isSock = one.fit === "sock", x = one.x - (isSock ? 1.15 * one.width * noseX(one) : 0), y = one.y - (isSock ? 1.15 * one.width * noseY(one) : 0), half = isSock ? 0.1 * one.width : 0.5 * one.width;
      const dx = x - you.x - 0.62 * you.width * cos, dy = y - you.y - 0.62 * you.width * sin, far = Math.hypot(dx, dy) || 1e-6, off = Math.atan2(dy * cos - dx * sin, dx * cos + dy * sin), gap = (far - half) / you.width, soon = 0.16 + 0.075 * (Math.hypot(me.vx, me.vy) / you.width);
      if (Math.abs(off) > 1.5 && far > 0.4 * you.width) continue;
      const much = smooth(soon + 0.12, 0.5 * soon, gap);
      if (much > mouth.mouth) mouth.mouth = much, mouth.gape = clamp((1.18 * half) / you.width + 0.03, 0.12, 0.40), mouth.aims = far > 0.12 * you.width ? off * Math.abs(you.roll) : 0;
    }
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
  const leadOf = (one: Creature, speedX: number, speedY: number): Lead => ({ x: one.x + (one.id === self ? held.x : 0), y: one.y + (one.id === self ? held.y : 0), vx: speedX, vy: speedY, pitch: one.pitch, roll: one.roll, bend: one.bend, width: one.width, isLed: one.id === self, ...(one.id === self ? mouth : { mouth: one.mouth * 0.9, gape: 0.34, aims: 0 }) });

  const juice = new Juice(flesh.code);
  let isFull = false;
  /** How hard the last meals have kicked its belly, as far as that still swings. */
  let kicked = 0;
  /** Kinds whose skin and flesh are still to be measured, one for each call: that takes some milliseconds each. */
  const later: string[] = [];
  return {
    prepare(kinds: readonly string[]): boolean {
      if (!later.length) later.push(...kinds);
      const kind = later.shift();
      if (kind) flesh.measure(skinOf(shape(kind)));
      return later.length === 0;
    },
    solved, rows, floating, torn, flesh, juice, trembles: tremble.out,
    step(dt: number, truth: Truth, events: readonly GameEvent[]) {
      const { you, view, giant, inside, sea: { look: { juices } } } = truth;
      if (events.some(({ kind }) => kind === "arrived")) flesh.shrinks(kept.get(you.id)!.body.width / you.width);
      if (events.some(({ kind }) => kind === "arrived")) { const by = kept.get(you.id)!.body.width / you.width; for (const { body, belly, lead } of kept.values()) body.shrinks(by), belly?.shrinks(by), Object.assign(lead, { x: lead.x / by, y: lead.y / by, vx: lead.vx / by, vy: lead.vy / by, width: lead.width / by }); }
      choose(truth), (self = you.id), looks(truth, kept.get(you.id)?.lead ?? null);
      for (const event of events) if (event.kind === "burst") {
        // Whoever has burst flies apart where it was.
        const its = kept.get(event.id);
        if (!its) continue;
        kept.delete(event.id), solved.delete(event.id), its.body.burst(), torn.push({ body: its.body, lead: its.lead, row: its.solved.row, kind: its.kind, colour: its.colour });
      }
      for (let i = torn.length - 1; i >= 0; i--) if (torn[i]!.body.bursts >= 1) free.push(torn[i]!.row), flesh.leaves(torn[i]!.row), torn.splice(i, 1);
      while (torn.length + wanted.length > MOST_BODIES) wanted.pop();
      for (const [id, { solved: { row } }] of kept) if (!wanted.some((one) => one.id === id)) kept.delete(id), solved.delete(id), flesh.leaves(row), free.push(row);
      for (const one of wanted) if (!kept.has(one.id)) {
        const lead = leadOf(one, one.speed * Math.cos(one.heading), one.speed * Math.sin(one.heading)), its = { id: one.id, row: free.pop()!, shows: one === you || one.id === giant.id || one.id === inside?.by || one.id === you.sockOf ? 1 : 0 };
        kept.set(one.id, { kind: one.kind, colour: one.colour, body: new Body(skinOf(shape(one.kind)), lead, juices[one.colour]!), solved: its, lead, belly: one === you ? new Belly() : null, isWanted: true, age: 0, hitAt: -9 }), solved.set(one.id, its), flesh.takes(its.row, kept.get(one.id)!.body);
      }
      for (const its of kept.values()) its.age += dt, its.solved.shows = clamp(its.solved.shows + (its.isWanted ? dt : -dt) / FADES);
      const mine = kept.get(you.id)!;
      if (!isFull || events.some(({ kind }) => kind === "start")) juice.fill(mine.body), (isFull = true);
      for (const event of events) {
        if (event.kind === "gulp") mine.body.gulp(0.5 * event.width, juices[event.colour]!), mine.belly!.take({ ...event, kind: event.of }, you, skinOf(shape(event.of)).long);
        else if (event.kind === "sip") juice.sip(juices[event.colour]!);
        else if (event.kind === "bump") { const much = clamp(event.speed / (7 * you.width), 0.25, 1); mine.body.bump(event.x, event.y, much), kept.get(event.id)?.body.bump(event.x, event.y, 0.8 * much), hit(mine, event.x, event.y, much), hit(kept.get(event.id), event.x, event.y, 1.2 * much); }
        else if (event.kind === "start") mine.body.gulp(0, juices[you.colour]!);
      }
      tremble.step(dt, truth, events, flesh.soft, (id, x, y, much) => hit(kept.get(id), x, y, 0.8 * much));
      // In somebody's belly: one fills it, and every press is a push against its skin, now here, now there.
      const host = inside && kept.get(inside.by);
      for (const event of events) if (event.kind === "press" && host) {
        const turn = PUSHES[pushes++ % PUSHES.length]!;
        host.body.poke(IN + 0.16 * Math.sin(2.4 * pushes), turn, 1), push.x = Math.sin(turn + 9 * pushes) * 0.5, push.y = Math.cos(turn), push.age = 0, mine.body.poke(0.1, 0, -0.4);
      }
      push.age += dt, mine.body.tucks += ((inside ? 1 : 0) - mine.body.tucks) * (1 - Math.exp(-dt / 0.08));
      if (events.some(({ kind }) => kind === "pull")) mine.belly!.flow(1.1);
      if (host) {
        const { body } = host, size = (0.5 * you.width) / body.width, much = push.age < 0.4 ? Math.sin(Math.PI * clamp(push.age / 0.26)) : 0;
        body.within = { s: IN, up: 0.10 * push.y * much, radius: Math.min(0.46, 1.04 * size) }, body.strain += (inside.presses / inside.needs - body.strain) * (1 - Math.exp(-dt / 0.06));
        const [hx, hy] = body.place(IN), room = Math.max(0.05, 0.42 - 0.75 * size) * body.width, soon = smooth(0, 1, you.held);
        held.x = (hx - you.x + push.x * much * room) * soon, held.y = (hy - you.y + push.y * much * room) * soon;
      } else held.x *= Math.exp(-dt / 0.08), held.y *= Math.exp(-dt / 0.08);
      for (const { body } of kept.values()) if (body !== host?.body && body.within) body.within = null, body.strain = 0;
      // Over somebody like a sock.
      const prey = you.sockOf ? kept.get(you.sockOf) : undefined, other = prey && truth.creatures.find(({ id }) => id === you.sockOf);
      if (other) sock = { kind: other.kind, colour: other.colour, x: other.x, y: other.y, width: other.width };
      if (prey && !mine.body.over) mine.body.begins(prey.body), mine.belly!.flow(0.35);
      if (mine.body.over && prey) mine.body.over.part = clamp(you.sock);
      if (mine.body.over && !prey) {
        mine.body.takesOver(leadOf(you, mine.lead.vx, mine.lead.vy)), flesh.lay(mine.solved.row), mine.lead = leadOf(you, mine.lead.vx, mine.lead.vy);
        if (sock) mine.belly!.take(sock, you, skinOf(shape(sock.kind)).long, truth.phase === "pulling" ? VIEW.pulls - 1.3 : 0), mine.body.gulp(0, juices[sock.colour]!), (sock = null);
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
        for (const { body, lead } of torn) body.step({ ...lead, x: (lead as { x: number }).x += lead.vx * h, y: (lead as { y: number }).y += lead.vy * h, mouth: 0 }, h);
        if (n === 1) for (const { its, jumps } of all) if (jumps) flesh.lay(its.solved.row);
        // A meal that gets to the belly makes all of it swing: out, and to the way that it came.
        const lands = mine.body.lands(), { ax, ay, az } = mine.body.frame(0.3), great = mine.body.isGreat(lands), hard = lands && 0.7 + 1.2 * lands + great * (1.7 + 6.8 * lands);
        if (lands) flesh.swell(mine.solved.row, 0.16 + 0.3 * lands + great * (0.34 + 1.1 * lands));
        // As long as it still swings from the last one, the next adds only what it is harder than that: many small ones are not a great one.
        const kicks = Math.max(0, hard - kicked);
        kicked = Math.max(kicked, hard) * Math.exp(-h * 1.2 * clockOf(you.width));
        if (kicks) flesh.kick(mine.solved.row, 0.30, 0.34, -0.5 * kicks * ax, -0.5 * kicks * ay - 0.35 * kicks, -0.5 * kicks * az, kicks);
        flesh.step(h, you.x, you.y), juice.feels(mine.body, h);
      }
      flesh.show(dt), juice.show();
      for (const { one, its, now } of all) its.lead = now, its.belly?.step(its.body, one, dt), its.body.write(rows, its.solved.row, view.x, view.y, flesh.out);
      for (const { body, row } of torn) body.write(rows, row, view.x, view.y, flesh.out);
      // What has got to the belly bursts there, and its colour shoots through the juice.
      for (const { u, v, size, colour } of mine.belly!.pops) juice.pop(0.40 * mine.body.skin.long - u, v, clamp(size, 0.1, 0.7), juices[colour]!);
      mine.belly!.pops.length = 0;
      floating.length = 0;
      for (const { belly } of kept.values()) if (belly) floating.push(...belly.meals);
    },
  };
}
