import { createBodies } from "../src/body/index.ts";
import type { Creature, GameEvent, Truth, You } from "../src/contract.ts";
import { clamp, smooth } from "../src/core.ts";
import { createPicture } from "../src/picture/index.ts";
import { breaches, fly, isOut } from "../src/rules/leap.ts";
import { ride, springsOf } from "../src/rules/springs.ts";
import { swim, turn } from "../src/rules/swim.ts";
import { sodaSprings } from "../src/seas/soda-springs.ts";
import { tidePool } from "../src/seas/tide-pool.ts";
import { createWater } from "../src/water/index.ts";

// Bodies by themselves, moved by made-up rules. ?play=swim|turn|tremble|gulp|grow|sock|many|hand, and ?still lets a script move the time (window.bench).
type Open<T> = { -readonly [K in keyof T]: T[K] };
type One = Open<Creature> & { vx: number; vy: number; side: number; turning: number; heavy: number; tipping: number };
const query = new URLSearchParams(location.search), canvas = document.querySelector("canvas")!, note = document.querySelector("p")!, play = query.get("play") ?? "hand", TICK = 1 / 120;
/** Soda Springs: `leap` by itself, and `soda` by hand. */
const isSoda = play === "leap" || play === "soda", sea = isSoda ? sodaSprings(7) : tidePool(7);

// ---- Rules that somebody has made up
let ids = 0, time = 0;
const fresh = (more: Partial<One>): One => ({ id: ++ids, kind: "fish", x: 0, y: 0, heading: 0, pitch: 0, side: 1, turning: 9, heavy: 1, tipping: 0, roll: 1, width: 1, speed: 0, bend: 0, colour: 0, fit: "food", mood: "swims", part: 0, heldBy: 0, held: 0, mouth: 0, seed: (0.37 * ids) % 1, vx: 0, vy: 0, ...more });
const you = Object.assign(fresh({ kind: "you", colour: 1, width: play === "many" ? 1 : 1.1 }), { pearls: 3, row: 0, rush: 0, sockOf: 0, sock: 0, dash: 0, breath: 0 }) as One & Open<You>;
const creatures: One[] = [], view = { x: 0, y: 30, wide: 7, tall: 4 };
const truth = { phase: "running", time: 0, since: 0, sea, place: 0, borders: [], tall: sea.places[0]!.tall, next: null, depth: 0, unit: 1, you, creatures, inside: null, trail: [], giant: { id: 0, state: "far", since: 0 }, view, pull: 1, pace: 1, juice: null, size: 0, best: 0 } as unknown as Truth;
if (play === "sock") creatures.push(fresh({ x: 3.4, y: 0.1, width: 1.7, colour: 0, vx: 1.2, speed: 1.2, fit: "sock" }));
if (play === "many") for (let i = 0; i < 7; i++) creatures.push(fresh({ x: -4 + 1.4 * i, y: 1.6 * Math.sin(2 * i), width: 0.9 + 0.12 * i, colour: i % 6, vx: 1, speed: 1, mood: "hunts" }));
if (["gulp", "grow", "hand"].includes(play)) for (let i = 0; i < 24; i++) creatures.push(fresh({ kind: "bean", x: 2.4 * (i + 1), y: play === "hand" ? 2.6 * Math.sin(2.3 * i) : 0.22 * Math.sin(2.1 * i), width: 0.32 + 0.12 * (i % 3), colour: [0, 3, 4, 5][i % 4]! }));
if (play === "mouth") for (const [i, [kind, width]] of ([["bean", 0.5], ["shrimp", 0.5], ["gummy", 0.72], ["bean", 0.35], ["gummy", 0.8]] as const).entries()) creatures.push(fresh({ kind, x: 2.4 + 2.6 * i, y: [0.05, -0.12, 0.08, 0.1, 0][i]!, width, colour: [0, 3, 4, 5, 2][i]! }));
if (play === "giant") creatures.push(fresh({ kind: "whale", x: 9, y: 0.5, width: 10, colour: 4, vx: 3, speed: 3, fit: "sock" })), Object.assign(you, { x: -14, width: 6 });
if (play === "bump") creatures.push(fresh({ x: 3.2, y: 0.05, width: 1.3, colour: 5, fit: "even"  }));
if (play === "belly") creatures.push(fresh({ x: 0, y: 0, width: 2.3, colour: 4, vx: 0.6, speed: 0.6, fit: "large" })), Object.assign(you, { heldBy: creatures[0]!.id, held: 1, width: 0.95 }), ((truth as { inside: unknown }).inside = { by: creatures[0]!.id, presses: 0, needs: 9, left: 3 });
/** So high above the ground all of it is. */
const DEEP = isSoda ? sea.places[0]!.tall - 7 : 30;
for (const one of [you, ...creatures]) one.y += DEEP;
let pointer: readonly [number, number] | null = null;
addEventListener("pointermove", ({ clientX, clientY }) => (pointer = [view.x + (clientX / innerWidth - 0.5) * view.wide, view.y + (0.5 - clientY / innerHeight) * view.tall]));
/** What a hand of code wants at a time. */
function wishes(): { x: number; y: number } | null {
  if (play === "leap") return leaps();
  if (play === "turn") return Math.floor(time / 0.9) % 2 ? { x: -0.8, y: 0.03 } : { x: 0.8, y: -0.03 };
  if (play === "swim") return time < 0.8 ? { x: 0.55, y: 0 } : time < 1.5 ? { x: 0.55, y: 0.6 } : time < 2.3 ? { x: -0.75, y: 0.25 } : time < 3 ? { x: -0.55, y: -0.5 } : time < 3.6 ? null : time < 4.3 ? { x: 1, y: 0.05 } : null;
  if (play === "tremble") return { x: 0.55 + 0.35 * Math.sin(41 * time) * Math.sin(17 * time), y: 0.4 * Math.sin(53 * time) + 0.35 * Math.sin(1.7 * time) };
  if (play === "giant") return { x: 0.62, y: 0.02 };
  if (play === "sock") return time < 1.2 ? { x: 0.75, y: 0.02 } : { x: 0.35, y: 0.1 * Math.sin(2 * time) };
  if (play === "many") return { x: 0.4 * Math.cos(time), y: 0.4 * Math.sin(time) };
  if (play === "bump") return time < 0.4 ? { x: 0.2, y: 0 } : time < 1.6 ? { x: 0.85, y: 0 } : null;
  if (play === "stop") return time % 1.8 < 0.7 ? { x: 0.8, y: 0.0 } : null;
  if (play === "belly") return { x: 0.15, y: 0.1 };
  if (play !== "hand") return { x: 0.42, y: 0.05 * Math.sin(3 * time) };
  if (!pointer) return null;
  const dx = pointer[0] - you.x, dy = pointer[1] - you.y, far = Math.hypot(dx, dy), much = smooth(0.3, 3.2, far / you.width);
  return far ? { x: (dx / far) * much, y: (dy / far) * much } : null;
}
/** A hand of code that looks for the next jet, waits below it, is thrown out, and leaps on by itself. */
let aims = 0, begun = 0;
function leaps(): { x: number; y: number } | null {
  const deep = sea.places[0]!.tall - you.y, jets = springsOf(sea, you.x - 30, you.x + 60, time, you.width).filter(({ isJet }) => isJet);
  if (!aims || (isOut(you, sea.places[0]!.tall) && begun === 0)) aims = (jets.find(({ x }) => x > you.x + (aims ? 6 : -4)) ?? jets[0]!).x, begun = 1;
  if (isOut(you, sea.places[0]!.tall)) return { x: 0.9, y: 0 };
  const jet = jets.find(({ x }) => Math.abs(x - aims) < 0.1), dx = aims - you.x;
  if (jet && Math.abs(dx) < 1.4) return jet.blows > 0.3 ? { x: 0.35, y: 1 } : { x: clamp(dx, -0.3, 0.3), y: clamp(0.4 * (5 - deep), -0.6, 0.6) * -1 };
  begun = 0;
  if (dx < -1.4) return aims = 0, { x: 0.8, y: 0.3 };
  // On the way there it leaps by itself, like a dolphin.
  return Math.floor(time / 0.75) % 2 ? { x: 0.75, y: 1.1 } : { x: 0.9, y: -0.6 };
}
let nextPress = 0.55;
function inBelly(): GameEvent[] {
  const host = creatures[0]!, inside = truth.inside!, set = (to: unknown): void => { (truth as { inside: unknown }).inside = to; };
  host.vx += (0.5 - host.vx) * 0.02, host.vy = 0.12 * Math.sin(2 * time), host.x += host.vx * TICK, host.y += host.vy * TICK, turn(host, TICK);
  Object.assign(you, { x: host.x, y: host.y, speed: 0 }), view.x += (host.x - view.x) * 0.05, view.y += (host.y - view.y) * 0.05;
  if (time < nextPress) return [];
  nextPress += 0.16;
  const presses = inside.presses + 1;
  if (presses < inside.needs) return set({ ...inside, presses }), [{ kind: "press", part: presses / inside.needs }];
  set(null), creatures.shift(), Object.assign(you, { heldBy: 0, held: 0, vx: 8, vy: 3.4, width: 1.25, colour: 1 });
  return [{ kind: "press", part: 1 }, { kind: "burst", id: host.id, of: host.kind, colour: host.colour, x: host.x, y: host.y, width: host.width }];
}
const SOCK = 0.55;
function rules(): GameEvent[] {
  const events: GameEvent[] = [];
  time += TICK;
  if (truth.inside) return inBelly();
  const prey = creatures.find(({ id }) => id === you.sockOf);
  if (isSoda) {
    const { tall } = sea.places[0]!, springs = ((truth as { springs: unknown }).springs = springsOf(sea, view.x - view.wide, view.x + view.wide, time, you.width)) as ReturnType<typeof springsOf>, wish = wishes();
    if (isOut(you, tall)) { const speed = fly(you, wish, tall, TICK); if (speed) events.push({ kind: "splash", x: you.x, y: tall, speed, width: you.width }); }
    else { ride(you, springs, tall, TICK), swim(you, wish, TICK); const speed = breaches(you, tall); if (speed) events.push({ kind: "leap", x: you.x, y: tall, speed, width: you.width }); }
  } else if (!prey) swim(you, wishes(), TICK);
  let near = 0;
  for (let i = creatures.length - 1; i >= 0; i--) {
    const one = creatures[i]!, dx = one.x - you.x, dy = one.y - you.y, far = Math.hypot(dx, dy);
    if (one.fit === "food" && play !== "many") {
      if (Math.cos(you.heading) * dx + Math.sin(you.heading) * dy > 0) near = Math.max(near, clamp(1 - (far - 1.0 * you.width) / (1.1 * you.width)));
      if (far < 0.62 * you.width + 0.28 * one.width) creatures.splice(i, 1), (you.width *= play === "grow" ? 1.14 : 1.012), events.push({ kind: "gulp", id: one.id, of: one.kind, colour: one.colour, x: one.x, y: one.y, width: one.width, row: 0, weight: 0.5, isFeast: false });
      continue;
    }
    const way = play === "bump" ? 1.2 : play === "many" ? 0.6 * time + one.seed * 9 : 0.12 * Math.sin(1.7 * time), fast = (play === "bump" ? 0.02 : play === "many" ? 1.6 : play === "giant" ? 0.25 : prey ? 0.8 : 1.3) * one.width;
    one.vx += (fast * Math.cos(way) - one.vx) * 0.02, one.vy += (fast * Math.sin(way) - one.vy) * 0.02, one.x += one.vx * TICK, one.y += one.vy * TICK, turn(one, TICK);
    if (play === "bump" && far < 0.52 * (you.width + one.width) + 0.12) {
      const x = dx / far, y = dy / far, hits = (you.vx - one.vx) * x + (you.vy - one.vy) * y;
      if (hits > 0) (you.vx -= 1.5 * hits * x), (you.vy -= 1.5 * hits * y), (one.vx += 1.1 * hits * x), (one.vy += 1.1 * hits * y), hits > 1.5 && events.push({ kind: "bump", id: one.id, x: you.x + 0.5 * you.width * x, y: you.y + 0.5 * you.width * y, speed: hits });
    }
    if (play !== "sock" && play !== "giant") continue;
    // From behind, over its tail.
    const tail = Math.hypot(one.x - 1.2 * one.width * Math.cos(one.heading) - (you.x + 0.70 * you.width * Math.cos(you.heading)), one.y - 1.2 * one.width * Math.sin(one.heading) - (you.y + 0.70 * you.width * Math.sin(you.heading)));
    near = Math.max(near, clamp(1.3 - tail / you.width));
    if (!you.sockOf && tail < 0.30 * you.width) (you.sockOf = one.id), events.push({ kind: "sock", id: one.id, state: "begins" });
    if (you.sockOf === one.id && (you.sock = Math.min(1, you.sock + TICK / (play === "giant" ? 2.2 : SOCK))) >= 1) {
      Object.assign(you, { x: one.x, y: one.y, vx: one.vx, vy: one.vy, heading: one.heading, pitch: one.pitch, side: one.side, turning: one.turning, roll: one.roll, width: 0.96 * one.width, sockOf: 0, sock: 0, dash: 0, breath: 0 });
      creatures.splice(i, 1), events.push({ kind: "sock", id: one.id, state: "done" });
    }
  }
  you.mouth += (near - you.mouth) * 0.16;
  const at = play === "giant" ? { x: creatures[0]?.x ?? you.x, y: DEEP } : play === "sock" && creatures[0] ? { x: creatures[0].x - 1.0, y: DEEP } : you, soon = 1 - Math.exp(-TICK / 0.25);
  if (isSoda) view.x += (you.x + 0.35 * you.vx - view.x) * soon * 1.4, view.y += (Math.min(you.y + 0.2 * you.vy, sea.places[0]!.tall + 4.5) - view.y) * soon * 1.5;
  else if (play !== "many") view.x += (at.x + 0.4 - view.x) * soon * (play === "hand" ? 0.8 : 2.5), view.y += (at.y - view.y) * soon * 2;
  if (["stop", "gulp", "mouth"].includes(play)) view.x = you.x + 0.25;
  return events;
}

const bodies = createBodies(), water = createWater(), picture = createPicture(canvas);
await water.load();
function resize(): void {
  const high = { many: 12, hand: 11, giant: 21, belly: 6.5, turn: 2.6, bump: 3.4, stop: 2.2, gulp: 2.6, mouth: 1.75, leap: 10, soda: 11 }[play] ?? 5.2;
  picture.resize(innerWidth, innerHeight, Math.min(2, devicePixelRatio)), picture.setPace(false);
  view.tall = high * Math.max(1, (0.62 * innerHeight) / innerWidth), view.wide = (view.tall * innerWidth) / innerHeight;
}
resize(), addEventListener("resize", resize);
let told: GameEvent[] = [];
const draw = (): void => picture.draw({ dt: 1 / 60, truth, bodies, water, events: told });
let left = 0;
bodies.step(TICK, truth, []);
function step(dt: number): number {
  const events: GameEvent[] = [];
  for (left += dt; left > 0.5 * TICK; left -= TICK) events.push(...rules());
  told = events;
  const from = performance.now();
  water.step(dt, truth, events), bodies.step(dt, truth, events);
  return performance.now() - from;
}
if (!query.has("still")) {
  let last = -1, sum = 0, count = 0;
  const frame = (now: number): void => {
    requestAnimationFrame(frame);
    const dt = last < 0 ? 1 / 60 : clamp((now - last) / 1000, 0.001, 0.05);
    last = now, sum += step(dt), draw();
    if (++count === 60) (note.textContent = `${bodies.solved.size} bodies, ${(sum / 60).toFixed(2)} ms for each picture`), (sum = count = 0);
  };
  requestAnimationFrame(frame);
}
declare global { interface Window { bench: unknown } }
window.bench = { step, draw, bodies, truth };
