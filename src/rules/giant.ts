import { clamp, ease } from "../core.ts";
import { FIT, GIANT, HALF, quick } from "./numbers.ts";
import { heavyOf, turn } from "./swim.ts";
import { between, type Swimmer, type World } from "./world.ts";

/** The one that is always larger: its shadow, the water that it moves, itself. And again after a while, until it fits. */
export function createGiant(world: World) {
  let next = GIANT.first as number, side = 1, lane = 0, body: Swimmer | null = null, isReady = false;
  const { truth } = world;
  const say = (state: "far" | "shadow" | "current" | "body"): void => { truth.giant = { id: body?.id ?? 0, state, since: 0, side }, world.told.push({ kind: "giant", state }); };
  return {
    get body() { return body; },
    get isReady() { return isReady; },
    /** Where it swims to, 1 right or -1 left. */
    get side() { return side; },
    begin(): void { next = truth.depth ? GIANT.first + 6 : GIANT.first, body = null, isReady = false, truth.giant = { id: 0, state: "far", since: 0, side }; },
    step(dt: number): void {
      const { you, creatures, random } = world, { giant, sea, view } = truth, large = sea.giant.width;
      truth.giant = { ...giant, since: giant.since + dt };
      if (!isReady && you.full * FIT.sock >= large) isReady = true, world.told.push({ kind: "ready" }), giant.state === "far" && (next = Math.min(next, 2.5));
      if (body) body.fit = isReady ? "sock" : "large";
      if (giant.state === "far") {
        if ((next -= dt) > 0) return;
        side = you.vx > 0.5 ? 1 : you.vx < -0.5 ? -1 : random() < 0.5 ? 1 : -1;
        // Over you, or below when there is no room.
        say("shadow");
      } else if (giant.state === "shadow") { if (giant.since > GIANT.shadow) say("current"); }
      else if (giant.state === "current") {
        if (giant.since < GIANT.current) return;
        const off = (0.5 * large + GIANT.beside + 0.5 * you.width) * (isReady ? 0.55 : 1), above = you.y + off, below = you.y - off;
        lane = above < sea.tall - 0.5 * large ? above : below > 0.55 * large ? below : clamp(above, 0.55 * large, sea.tall - 0.45 * large);
        body = world.make({ kind: sea.giant.kind, half: sea.giant.half ?? HALF, stands: sea.giant.stands ?? 0, pitch: sea.giant.stands ?? 0, x: view.x - side * (0.5 * view.wide + 1.35 * large), y: lane, width: large, heading: side > 0 ? 0 : Math.PI, roll: side, fit: isReady ? "sock" : "large", colour: 4 });
        creatures.push(body), say("body");
      } else if (body && you.sockOf !== body.id) {
        // Beyond the edge behind you it hurries until one sees it again, whatever way you swim meanwhile. What one sees of it is always calm.
        const behind = clamp((-side * (body.x - view.x) - 0.5 * view.wide - 1.1 * large) / 3), off = body.y - view.y, beyond = Math.max(0, Math.abs(off) - 0.5 * view.tall);
        const speed = (view.wide + 2.6 * large) / (isReady ? GIANT.slowly : GIANT.crosses) + behind * (Math.max(0, side * you.vx) + 5);
        body.age += dt, body.vx += (side * speed - body.vx) * ease(dt, 0.6), body.vy += (0.3 * Math.sin(0.9 * body.age) - Math.sign(off) * 3 * clamp(beyond / 2) - body.vy) * ease(dt, 0.6);
        body.x += body.vx * dt, body.y = clamp(body.y + body.vy * dt, (body.stands ? body.half : 0.52) * large, sea.tall - (body.stands ? body.half : 0.45) * large), (body.heavy = heavyOf(large)), turn(body, dt);
        // It has passed, or somebody has swum so far ahead that it would never come: then it comes again soon.
        const ahead = side * (body.x - view.x), isLeft = ahead < -(1.1 * view.wide + 1.6 * large) || Math.abs(body.y - view.y) > 1.2 * view.tall + 1.5 * large;
        if (isLeft || ahead > 0.5 * view.wide + 1.5 * large) {
          creatures.splice(creatures.indexOf(body), 1), body = null, next = (isLeft ? 0.4 : 1) * between(random, isReady ? GIANT.ready : GIANT.between), say("far");
        }
      }
    },
    /** How it moves the water at a place, in units a second. */
    push(x: number, y: number, out: [number, number]): void {
      out[0] = out[1] = 0;
      const { giant: { state, since } } = truth;
      if (state === "current") out[0] = side * 1.5 * quick(1) * clamp(since / 1.2);
      else if (state === "body" && body && !isReady) {
        const dx = x - body.x, dy = y - body.y, near = clamp(1.6 - Math.hypot(dx / (1.3 * body.width), dy / (0.8 * body.width)));
        out[0] = side * (0.6 + 2.2 * near) * quick(1), out[1] = Math.sign(dy) * 2.4 * quick(1) * near;
      }
    },
  };
}
