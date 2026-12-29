import type { Bodies, Creature, Floating, GameEvent, Shape, Solved, Truth } from "../contract.ts";
import { clamp, smooth, TICK } from "../core.ts";
import { shapeOf } from "../looks/index.ts";
import { Belly } from "./belly.ts";
import { Body, type Lead } from "./body.ts";
import { BODY_ROWS, MOST_BODIES } from "./rows.ts";
import { ALONG, skinOf } from "./skin.ts";

interface Kept { readonly body: Body; readonly solved: { id: number; row: number }; lead: Lead; belly: Belly | null; isWanted: boolean;  }

/** Those who matter are real soft bodies: you, whoever has you or whom you stretch over, hunters, the giant, and then the largest that are near. */
export function createBodies(shape: (kind: string) => Shape = shapeOf): Bodies {
  const rows = new Float32Array(4 * ALONG * BODY_ROWS * MOST_BODIES), kept = new Map<number, Kept>(), solved = new Map<number, Solved>(), floating: Floating[] = [], free = Array.from({ length: MOST_BODIES }, (_, i) => MOST_BODIES - 1 - i);
  /** The one that you stretch over. */
  let sock: Pick<Creature, "kind" | "colour" | "x" | "y" | "width"> | null = null;
  const wanted: Creature[] = [];
  let self = 0;
  function choose({ you, creatures, inside, giant, view }: Truth): void {
    const worth = (one: Creature): number => {
      if (one === you) return 1e9;
      if (one.id === you.sockOf || one.id === inside?.by) return 1e8;
      if (one.id === giant.id) return 1e7;
      if (one.heldBy) return -1;
      // Whoever is already solved stays so, or two would take turns.
      const far = Math.max(Math.abs(one.x - view.x) / (0.5 * view.wide + one.width), Math.abs(one.y - view.y) / (0.5 * view.tall + one.width));
      return far > 1.6 || one.width < 0.55 * you.width ? -1 : ((one.mood === "hunts" || one.mood === "winds" || one.mood === "rushes" ? 1000 : 0) + (100 * one.width) / you.width) * (kept.has(one.id) ? 1.5 : 1) * (far < 1 ? 2 : 1);
    };
    wanted.length = 0;
    const all: [number, Creature][] = [];
    for (const one of [you, ...creatures]) { const much = worth(one); if (much > 0) all.push([much, one]); }
    all.sort((a, b) => b[0] - a[0]);
    for (const [, one] of all.slice(0, MOST_BODIES)) wanted.push(one);
  }
  /** Only as wide as the meal needs, and only in the last moment. */
  const mouth = { mouth: 0, gape: 0.2, aims: 0 };
  function looks({ you, creatures, inside }: Truth, me: Lead | null): void {
    mouth.mouth = 0;
    if (inside || !me) return;
    const cos = Math.cos(you.heading), sin = Math.sin(you.heading);
    for (const one of creatures) {
      if (one.heldBy || (one.fit !== "food" && one.fit !== "sock")) continue;
      // Where its near end is, from the lips. Of one that is swallowed from behind that is its tail.
      const isSock = one.fit === "sock", x = one.x - (isSock ? 1.15 * one.width * Math.cos(one.heading) : 0), y = one.y - (isSock ? 1.15 * one.width * Math.sin(one.heading) : 0), half = isSock ? 0.1 * one.width : 0.5 * one.width;
      const dx = x - you.x - 0.62 * you.width * cos, dy = y - you.y - 0.62 * you.width * sin, far = Math.hypot(dx, dy) || 1e-6, off = Math.atan2(dy * cos - dx * sin, dx * cos + dy * sin), gap = (far - half) / you.width, soon = 0.16 + 0.075 * (Math.hypot(me.vx, me.vy) / you.width);
      if (Math.abs(off) > 1.5 && far > 0.4 * you.width) continue;
      const much = smooth(soon + 0.12, 0.5 * soon, gap);
      if (much > mouth.mouth) mouth.mouth = much, mouth.gape = clamp((1.18 * half) / you.width + 0.03, 0.12, 0.40), mouth.aims = far > 0.12 * you.width ? off : 0;
    }
  }
  const leadOf = (one: Creature, speedX: number, speedY: number): Lead => ({ x: one.x, y: one.y, vx: speedX, vy: speedY, heading: one.heading, bend: one.bend, width: one.width, roll: one.roll, ...(one.id === self ? mouth : { mouth: one.mouth * 0.9, gape: 0.34, aims: 0 }) });

  return {
    solved, rows, floating,
    step(dt: number, truth: Truth, events: readonly GameEvent[]) {
      const { you, view, sea: { look: { juices } } } = truth;
      if (events.some(({ kind }) => kind === "arrived")) for (const { body, belly, lead } of kept.values()) { const by = body.width / you.width; body.shrinks(by), belly?.shrinks(by), Object.assign(lead, { x: lead.x / by, y: lead.y / by, vx: lead.vx / by, vy: lead.vy / by, width: lead.width / by }); }
      choose(truth), (self = you.id), looks(truth, kept.get(you.id)?.lead ?? null);
      for (const one of kept.values()) one.isWanted = false;
      for (const one of wanted) kept.get(one.id) && (kept.get(one.id)!.isWanted = true);
      for (const [id, { isWanted, solved: { row } }] of kept) if (!isWanted) kept.delete(id), solved.delete(id), free.push(row);
      for (const one of wanted) if (!kept.has(one.id)) {
        const lead = leadOf(one, one.speed * Math.cos(one.heading), one.speed * Math.sin(one.heading)), its = { id: one.id, row: free.pop()! };
        kept.set(one.id, { body: new Body(skinOf(shape(one.kind)), lead, juices[one.colour]!), solved: its, lead, belly: one === you ? new Belly() : null, isWanted: true }), solved.set(one.id, its);
      }
      const mine = kept.get(you.id)!;
      for (const event of events) {
        if (event.kind === "gulp") mine.body.gulp(0.5 * event.width, juices[event.colour]!), mine.belly!.take({ ...event, kind: event.of }, you);
        else if (event.kind === "start") mine.body.gulp(0, juices[you.colour]!);
      }
      // Over somebody like a sock.
      const prey = you.sockOf ? kept.get(you.sockOf) : undefined, other = prey && truth.creatures.find(({ id }) => id === you.sockOf);
      if (other) sock = { kind: other.kind, colour: other.colour, x: other.x, y: other.y, width: other.width };
      if (prey && !mine.body.over) mine.body.over = { prey: prey.body, part: 0, from: mine.body.long };
      if (mine.body.over && prey) mine.body.over.part = clamp(you.sock);
      if (mine.body.over && !prey) {
        mine.body.takesOver(leadOf(you, mine.lead.vx, mine.lead.vy)), mine.lead = leadOf(you, mine.lead.vx, mine.lead.vy);
        if (sock) mine.belly!.take(sock, you), mine.body.gulp(0, juices[sock.colour]!), (sock = null);
      }
      // In steps of the rules, between what they said before and now.
      const steps = Math.max(1, Math.round(dt / TICK)), h = dt / steps;
      for (const one of wanted) {
        const its = kept.get(one.id)!, { lead: was, body } = its, jumps = Math.hypot(one.x - was.x, one.y - was.y) > 6 * one.width, vx = jumps ? 0 : (one.x - was.x) / dt, vy = jumps ? 0 : (one.y - was.y) / dt;
        const now = leadOf(one, vx, vy);
        for (let n = 1; n <= steps; n++) {
          const part = n / steps, turned = Math.atan2(Math.sin(one.heading - was.heading), Math.cos(one.heading - was.heading));
          body.step({ x: jumps ? one.x : was.x + (one.x - was.x) * part, y: jumps ? one.y : was.y + (one.y - was.y) * part, vx: was.vx + (vx - was.vx) * part, vy: was.vy + (vy - was.vy) * part, heading: was.heading + turned * part, bend: was.bend + (one.bend - was.bend) * part, width: was.width + (one.width - was.width) * part, roll: was.roll + (one.roll - was.roll) * part, mouth: was.mouth + (now.mouth - was.mouth) * part, gape: now.gape, aims: now.aims }, h);
        }
        its.lead = now, its.belly?.step(body, one, dt);
        body.write(rows, its.solved.row, view.x, view.y);
      }
      floating.length = 0;
      for (const { belly } of kept.values()) if (belly) floating.push(...belly.meals);
    },
  };
}
