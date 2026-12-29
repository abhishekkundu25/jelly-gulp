import { createBodies } from "../src/body/index.ts";
import { BODY_ROWS, MOST_BODIES } from "../src/body/rows.ts";
import bodied from "../src/body/bodied.glsl?raw";
import type { Creature, GameEvent, Truth, You } from "../src/contract.ts";
import { clamp, smooth } from "../src/core.ts";
import { shapeOf } from "../src/looks/index.ts";
import { BYTES, createGpu, FLOATS, Mesh, type PassOptions } from "../src/picture/gl.ts";
import { swim, turn } from "../src/rules/swim.ts";
import { createWater } from "../src/water/index.ts";
import { createWaterLayer } from "../src/water/layer.ts";
import { tidePool } from "../src/seas/tide-pool.ts";
import cracks from "../src/body/cracks.glsl?raw";
import smile from "../src/body/smile.glsl?raw";
import jellyPlain from "./jelly.frag.glsl?raw";
import jellyVertex from "./jelly.vert.glsl?raw";
import seaFragment from "./sea.frag.glsl?raw";

// Bodies by themselves, moved by made-up rules. ?play=swim|tremble|gulp|grow|sock|many|hand, and ?still lets a script move the time (window.bench).
type Open<T> = { -readonly [K in keyof T]: T[K] };
type One = Open<Creature> & { vx: number; vy: number };
const query = new URLSearchParams(location.search), canvas = document.querySelector("canvas")!, note = document.querySelector("p")!, play = query.get("play") ?? "hand", TICK = 1 / 120;
const sea = tidePool(7), JUICES = [[1, 0.45, 0.62], [1, 0.74, 0.22], [1, 0.92, 0.30], [0.50, 0.94, 0.55], [0.42, 0.68, 1], [0.80, 0.50, 1]] as const;
(sea.look as { juices: unknown }).juices = JUICES;

// ---- Rules that somebody has made up
let ids = 0, time = 0;
const fresh = (more: Partial<One>): One => ({ id: ++ids, kind: "fish", x: 0, y: 0, heading: 0, roll: 1, width: 1, speed: 0, bend: 0, colour: 0, fit: "food", mood: "swims", part: 0, heldBy: 0, held: 0, mouth: 0, seed: (0.37 * ids) % 1, vx: 0, vy: 0, ...more });
const you = Object.assign(fresh({ kind: "you", colour: 1, width: play === "many" ? 1 : 1.1 }), { pearls: 3, row: 0, rush: 0, sockOf: 0, sock: 0 }) as One & Open<You>;
const creatures: One[] = [], view = { x: 0, y: 0, wide: 7, tall: 4 };
const truth = { phase: "running", time: 0, since: 0, sea, next: null, depth: 0, unit: 1, you, creatures, inside: null, giant: { id: 0, state: "far", since: 0 }, view, pull: 1, size: 0, best: 0 } as unknown as Truth;
if (play === "sock") creatures.push(fresh({ x: 3.4, y: 0.1, width: 1.7, colour: 0, vx: 1.2, speed: 1.2, fit: "sock" }));
if (play === "many") for (let i = 0; i < 7; i++) creatures.push(fresh({ x: -4 + 1.4 * i, y: 1.6 * Math.sin(2 * i), width: 0.9 + 0.12 * i, colour: i % 6, vx: 1, speed: 1, mood: "hunts" }));
if (["gulp", "grow", "hand"].includes(play)) for (let i = 0; i < 24; i++) creatures.push(fresh({ kind: "bean", x: 2.4 * (i + 1), y: play === "hand" ? 2.6 * Math.sin(2.3 * i) : 0.22 * Math.sin(2.1 * i), width: 0.32 + 0.12 * (i % 3), colour: [0, 3, 4, 5][i % 4]! }));
if (play === "giant") creatures.push(fresh({ x: 9, y: 0.5, width: 10, colour: 4, vx: 3, speed: 3, fit: "sock" })), Object.assign(you, { x: -14, width: 6 });
if (play === "bump") creatures.push(fresh({ x: 2.6, y: 0.1, width: 1.25, colour: 5, fit: "even", heading: Math.PI, roll: -1 }));
if (play === "belly") creatures.push(fresh({ x: 0, y: 0, width: 2.3, colour: 4, vx: 0.6, speed: 0.6, fit: "large" })), Object.assign(you, { heldBy: creatures[0]!.id, held: 1, width: 0.95 }), ((truth as { inside: unknown }).inside = { by: creatures[0]!.id, presses: 0, needs: 9, left: 3 });
let pointer: readonly [number, number] | null = null;
addEventListener("pointermove", ({ clientX, clientY }) => (pointer = [view.x + (clientX / innerWidth - 0.5) * view.wide, view.y + (0.5 - clientY / innerHeight) * view.tall]));
/** What a hand of code wants at a time. */
function wishes(): { x: number; y: number } | null {
  if (play === "swim") return time < 0.8 ? { x: 0.55, y: 0 } : time < 1.5 ? { x: 0.55, y: 0.6 } : time < 2.3 ? { x: -0.75, y: 0.25 } : time < 3 ? { x: -0.55, y: -0.5 } : time < 3.6 ? null : time < 4.3 ? { x: 1, y: 0.05 } : null;
  if (play === "tremble") return { x: 0.55 + 0.35 * Math.sin(41 * time) * Math.sin(17 * time), y: 0.4 * Math.sin(53 * time) + 0.35 * Math.sin(1.7 * time) };
  if (play === "giant") return { x: 0.62, y: 0.02 };
  if (play === "sock") return time < 1.2 ? { x: 0.75, y: 0.02 } : { x: 0.35, y: 0.1 * Math.sin(2 * time) };
  if (play === "many") return { x: 0.4 * Math.cos(time), y: 0.4 * Math.sin(time) };
  if (play === "bump") return time < 0.5 ? { x: 0.2, y: 0 } : { x: 1, y: 0.03 };
  if (play === "belly") return { x: 0.15, y: 0.1 };
  if (play !== "hand") return { x: 0.42, y: 0.05 * Math.sin(3 * time) };
  if (!pointer) return null;
  const dx = pointer[0] - you.x, dy = pointer[1] - you.y, far = Math.hypot(dx, dy), much = smooth(0.3, 3.2, far / you.width);
  return far ? { x: (dx / far) * much, y: (dy / far) * much } : null;
}
let nextPress = 0.55;
function inBelly(): GameEvent[] {
  const host = creatures[0]!, inside = truth.inside!, set = (to: unknown): void => { (truth as { inside: unknown }).inside = to; };
  host.vx += (0.5 - host.vx) * 0.02, host.vy = 0.12 * Math.sin(2 * time), host.x += host.vx * TICK, host.y += host.vy * TICK, turn(host, TICK, 0.2);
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
  if (!prey) swim(you, wishes(), TICK);
  let near = 0;
  for (let i = creatures.length - 1; i >= 0; i--) {
    const one = creatures[i]!, dx = one.x - you.x, dy = one.y - you.y, far = Math.hypot(dx, dy);
    if (one.kind === "bean") {
      if (Math.cos(you.heading) * dx + Math.sin(you.heading) * dy > 0) near = Math.max(near, clamp(1 - (far - 1.0 * you.width) / (1.1 * you.width)));
      if (far < 0.62 * you.width + 0.28 * one.width) creatures.splice(i, 1), (you.width *= play === "grow" ? 1.14 : 1.012), events.push({ kind: "gulp", id: one.id, of: one.kind, colour: one.colour, x: one.x, y: one.y, width: one.width, row: 0, weight: 0.5, isFeast: false });
      continue;
    }
    const way = play === "many" ? 0.6 * time + one.seed * 9 : 0.12 * Math.sin(1.7 * time), fast = (play === "bump" ? 0 : play === "many" ? 1.6 : play === "giant" ? 0.25 : prey ? 0.8 : 1.3) * one.width;
    one.vx += (fast * Math.cos(way) - one.vx) * 0.02, one.vy += (fast * Math.sin(way) - one.vy) * 0.02, one.x += one.vx * TICK, one.y += one.vy * TICK, turn(one, TICK, 0.15);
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
      Object.assign(you, { x: one.x, y: one.y, vx: one.vx, vy: one.vy, heading: one.heading, roll: one.roll, width: 0.96 * one.width, sockOf: 0, sock: 0 });
      creatures.splice(i, 1), events.push({ kind: "sock", id: one.id, state: "done" });
    }
  }
  you.mouth += (near - you.mouth) * 0.16;
  const at = play === "giant" ? { x: creatures[0]?.x ?? you.x, y: 0 } : play === "sock" && creatures[0] ? { x: creatures[0].x - 1.0, y: 0 } : you, soon = 1 - Math.exp(-TICK / 0.25);
  if (play !== "many") view.x += (at.x + 0.4 - view.x) * soon * (play === "hand" ? 0.8 : 2.5), view.y += (at.y - view.y) * soon * 2;
  return events;
}

// ---- A picture of its own, so that nobody waits for another
const gpu = createGpu(canvas), bodies = createBodies(), rows = gpu.texture(32, BODY_ROWS * MOST_BODIES, { format: FLOATS, data: bodies.rows }), still = gpu.target(1, 1, { format: BYTES }), behind = gpu.target(1, 1, { format: BYTES, depth: true, samples: 4 }), picture = gpu.target(1, 1, { format: BYTES, depth: true, samples: 4 });
const seen2 = [1, 1], seen = [0, 0, 1, 1], pixels = [1, 1];
const uniforms = { uBodies: { value: rows }, uView: { value: seen }, uBody: { value: 0 }, uDeep: { value: 0 }, uBehind: { value: still.texture }, uPixels: { value: pixels }, uClock: { value: 0 }, uPicture: { value: picture.texture }, uAt: { value: [0, 0, 0, 1] as number[] }, uTurn: { value: [1, 0, 0, 0] as number[] }, uDye: { value: [1, 1, 1] as readonly number[] } };
const jellyFragment = `${smile}\n${cracks}\n${jellyPlain}`;
const head = "precision highp float;\nprecision highp int;\n", pass = (vertex: string, fragment: string, more: Partial<PassOptions> = {}) => gpu.pass({ vertex: head + vertex, fragment: head + fragment, uniforms, ...more });
const water_ = createWater(), floatsOver = createWaterLayer(gpu, { uSea: { value: seen2 } });
const full = "out vec2 vUv; void main() { vUv = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(vUv * 2.0 - 1.0, 0.0, 1.0); }";
const water = pass(full, seaFragment), jelly = pass(`${bodied}\n${jellyVertex}`, jellyFragment, { depth: true, side: "both" }), floats = pass(jellyVertex, jellyFragment, { depth: true, side: "both", defines: { FLOATS: 1 } }), show = pass(full, "in vec2 vUv; out vec4 outColor; uniform sampler2D uPicture; void main() { outColor = texture(uPicture, vUv); }");
const meshes = new Map<string, Mesh>();
function meshOf(kind: string): Mesh {
  let mesh = meshes.get(kind);
  if (mesh) return mesh;
  const { position, normal, paint, index, loose } = shapeOf(kind);
  meshes.set(kind, (mesh = new Mesh().send("position", position, 3).send("normal", normal, 3).send("paint", paint, 4).send("place", loose ?? new Float32Array((2 * position.length) / 3), 2).send("index", index, 1)));
  return mesh;
}
function resize(): void {
  const ratio = Math.min(2, devicePixelRatio), w = Math.round(innerWidth * ratio), h = Math.round(innerHeight * ratio), high = play === "many" ? 9 : play === "hand" ? 7.5 : play === "giant" ? 19 : play === "belly" ? 5.2 : 3.9;
  canvas.width = w, canvas.height = h, gpu.resize(picture, w, h, 4), gpu.resize(behind, w, h, 4), gpu.resize(still, w, h), pixels[0] = w, pixels[1] = h;
  view.tall = high * Math.max(1, (0.62 * h) / w), view.wide = (view.tall * w) / h;
}
resize(), addEventListener("resize", resize);
function drawFloating(kind: string, x: number, y: number, z: number, width: number, angle: number, colour: number, round = -1, glow = 0): void {
  uniforms.uAt.value = [x - view.x, y - view.y, z, width], uniforms.uTurn.value = [Math.cos(angle), Math.sin(angle), Math.max(0, round), glow], uniforms.uDye.value = JUICES[colour]!, gpu.draw(floats, meshOf(kind));
}
const drawBody = (one: Creature, deep: number): void => { uniforms.uBody.value = bodies.solved.get(one.id)!.row, uniforms.uDeep.value = deep * Math.max(1, you.width), gpu.draw(jelly, meshOf(one.kind)); };
function draw(): void {
  seen[0] = view.x, seen[1] = view.y, seen[2] = 2 / view.wide, seen[3] = 2 / view.tall, uniforms.uClock.value = time;
  gpu.refill(rows);
  const others = creatures.filter(({ id }) => bodies.solved.has(id)), beans = creatures.filter(({ kind }) => kind === "bean");
  uniforms.uBehind.value = still.texture, gpu.into(still), gpu.draw(water, 3);
  // What one sees through you: the water, whoever is in you, and your meals.
  gpu.into(behind), gpu.draw(water, 3), others.forEach((one) => truth.inside || drawBody(one, -3)), uniforms.uDeep.value = 0;
  for (const one of beans) drawFloating(one.kind, one.x, one.y, 0, one.width, 0.4 * Math.sin(time + 9 * one.seed), one.colour);
  if (truth.inside) uniforms.uBehind.value = still.texture, drawBody(you, -1), (uniforms.uDeep.value = 0);
  for (const { kind, x, y, z, width, turn: angle, colour, round, glow } of bodies.floating) drawFloating(kind, x, y, z, width, angle, colour, round, glow);
  gpu.into(picture), gpu.draw(water, 3), others.forEach((one) => truth.inside || drawBody(one, -6)), uniforms.uDeep.value = -3;
  for (const one of beans) drawFloating(one.kind, one.x, one.y, 0, one.width, 0.4 * Math.sin(time + 9 * one.seed), one.colour);
  uniforms.uBehind.value = behind.texture;
  if (truth.inside) drawBody(creatures[0]!, 6);
  else drawBody(you, 2);
  for (const { row, kind } of bodies.torn) uniforms.uBody.value = row, uniforms.uDeep.value = 6, gpu.draw(jelly, meshOf(kind));
  seen2[0] = seen[2]!, seen2[1] = seen[3]!, floatsOver.draw({ dt: 0, truth, bodies, water: water_, events: [] });
  gpu.into(null), gpu.draw(show, 3);
}
let left = 0;
bodies.step(TICK, truth, []);
function step(dt: number): number {
  const events: GameEvent[] = [];
  for (left += dt; left > 0.5 * TICK; left -= TICK) events.push(...rules());
  const from = performance.now();
  water_.step(dt, truth, events), bodies.step(dt, truth, events);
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
