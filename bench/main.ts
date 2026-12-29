import { ALONG, Body, ROWS, type Near } from "../src/body/index.ts";
import { clamp, smooth } from "../src/body/math.ts";
import bodied from "../src/body/bodied.glsl?raw";
import { FISH, skinOf } from "../src/body/shape.ts";
import { swim, swimmer } from "../src/body/swim.ts";
import { BYTES, createGpu, FLOATS, Mesh, type PassOptions } from "../src/picture/gl.ts";
import jellyFragment from "./jelly.frag.glsl?raw";
import jellyVertex from "./jelly.vert.glsl?raw";
import seaFragment from "./sea.frag.glsl?raw";

// A place to look at bodies by themselves. ?play=swim|gulp|grow|sock|hand, and ?still lets a script move the time (window.bench).
const query = new URLSearchParams(location.search), canvas = document.querySelector("canvas")!, note = document.querySelector("p")!, TICK = 1 / 120, MOST = 8;
const gpu = createGpu(canvas), data = new Float32Array(4 * ALONG * ROWS * MOST), bodies = gpu.texture(ALONG, ROWS * MOST, { format: FLOATS, data }), behind = gpu.target(1, 1, { format: BYTES, depth: true, samples: 4 }), still = gpu.target(1, 1, { format: BYTES }), picture = gpu.target(1, 1, { format: BYTES, depth: true, samples: 4 });
const view = [0, 0, 0.1, 0.1], pixels = [1, 1], eye = [0, 0, 0];
const spot = [0, 0, 0, 0], dye = [1, 1, 1];
const uniforms = { uSpot: { value: spot }, uDye: { value: dye }, uBodies: { value: bodies }, uView: { value: view }, uBody: { value: 0 }, uDeep: { value: 0 }, isSock: { value: false }, uBehind: { value: still.texture }, uPixels: { value: pixels }, uClock: { value: 0 }, uEye: { value: eye }, uEyeSize: { value: 0.1 }, uPicture: { value: picture.texture } };
const head = "precision highp float;\nprecision highp int;\n", shader = (vertex: string, fragment: string, more: Partial<PassOptions> = {}) => gpu.pass({ vertex: head + vertex, fragment: head + fragment, uniforms, ...more });
const full = "out vec2 vUv; void main() { vUv = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(vUv * 2.0 - 1.0, 0.0, 1.0); }";
const bean = shader("in vec3 position; uniform vec4 uSpot; uniform vec4 uView; uniform vec3 uDye; out vec3 vWorld; out vec3 vNormal; out vec3 vRest; out vec3 vDye; out float vThick; out float vWide; out float vBag; void main() { vNormal = position; vec3 p = position * vec3(1.25, 0.85, 0.85); vWorld = uSpot.xyz + uSpot.w * p; vRest = position; vDye = uDye; vBag = 0.0; vThick = 1.7 * uSpot.w * abs(position.z); vWide = 2.0 * uSpot.w; gl_Position = vec4((vWorld.xy - uView.xy) * uView.zw, -(vWorld.z - 1.0) * 0.02, 1.0); }", jellyFragment, { depth: true });
const sea = shader(full, seaFragment), jelly = shader(`${bodied}\n${jellyVertex}`, jellyFragment, { depth: true, side: "both" }), eyes = shader(`${bodied}\n${jellyVertex}`, jellyFragment, { depth: true, side: "both", defines: { EYES: 1 } }), show = shader(full, "in vec2 vUv; out vec4 outColor; uniform sampler2D uPicture; void main() { outColor = texture(uPicture, vUv); }");

const skin = skinOf(FISH), fish = new Mesh().send("position", skin.position, 3).send("normal", skin.normal, 3).send("place", skin.fin, 2).send("index", skin.index, 1);
const beads = new Mesh(), points: number[] = [], sides: number[] = [], corners: number[] = [];
for (const side of [1, -1]) { const first = points.length / 3; for (let r = 0; r <= 14; r++) for (let i = 0; i <= 20; i++) { const a = (Math.PI * r) / 14, b = (2 * Math.PI * i) / 20; points.push(Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)), sides.push(side); if (r < 14 && i < 20) { const k = first + 21 * r + i; corners.push(k, k + 1, k + 21, k + 1, k + 22, k + 21); } } }
beads.send("position", Float32Array.from(points), 3).send("which", Float32Array.from(sides), 1).send("index", Uint32Array.from(corners), 1);

const GOLD = [1, 0.74, 0.22] as const, ROSE = [1, 0.45, 0.62] as const, MINT = [0.36, 0.92, 0.70] as const, BLUE = [0.42, 0.62, 1] as const;
const play = query.get("play") ?? "hand", HIGH = 3.9;
let time = 0, wide = 1;
const me = swimmer(-4, 0, 1.15), mine = new Body(skin, me, GOLD), other = swimmer(0.2, 0.1, 1.8), theirs = new Body(skin, other, ROSE);
/** What somebody wants, in widths of the page from the middle, and where little ones lie. */
let wish: readonly [number, number] = [0, 0], pointer: readonly [number, number] | null = null;
const beans: { x: number; y: number; radius: number; dye: readonly [number, number, number]; isIn: number }[] = [];
let isIn = false, prey: Body | null = null, preyLeads = false;

function resize(): void {
  const ratio = Math.min(2, devicePixelRatio), w = Math.round(innerWidth * ratio), h = Math.round(innerHeight * ratio);
  canvas.width = w, canvas.height = h, gpu.resize(picture, w, h, 4), gpu.resize(behind, w, h, 4), gpu.resize(still, w, h), pixels[0] = w, pixels[1] = h;
  view[3] = 2 / HIGH / Math.max(1, (0.62 * h) / w), view[2] = (view[3] * h) / w, wide = 1 / view[2];
}
resize(), addEventListener("resize", resize);
addEventListener("pointermove", ({ clientX, clientY }) => (pointer = [view[0]! + ((2 * clientX) / innerWidth - 1) / view[2]!, view[1]! - ((2 * clientY) / innerHeight - 1) / view[3]!]));
const to = (x: number, y: number): readonly [number, number] => { const dx = x - me.x, dy = y - me.y, far = Math.hypot(dx, dy), much = smooth(0.15, 1, far / (2.2 * me.width)); return far ? [(dx / far) * much, (dy / far) * much] : [0, 0]; };

if (play === "gulp" || play === "hand" || play === "grow") for (let i = 0; i < 9; i++) beans.push({ x: -1.6 + (play === "hand" ? 0 : 2.6 * i), y: play === "hand" ? -3 + 0.8 * i : 0.25 * Math.sin(2.1 * i), radius: (play === "grow" ? 0.26 : 0.17) + 0.09 * (i % 3), dye: [ROSE, MINT, BLUE][i % 3]!, isIn: -1 });
/** What the hand of code wants at a time. */
function acts(): readonly [number, number] {
  if (play === "swim") return time < 1.1 ? [0.55, 0] : time < 1.9 ? [0.6, 0.62] : time < 2.7 ? [-0.75, 0.25] : time < 3.4 ? [-0.6, -0.5] : time < 3.9 ? [0, 0] : time < 4.7 ? [1, 0.05] : [0, 0];
  if (play === "tremble") return [0.6 + 0.35 * Math.sin(41 * time) * Math.sin(17 * time), 0.40 * Math.sin(53 * time) + 0.3 * Math.sin(1.4 * time)];
  if (play === "sock") return time < 0.95 ? [1, 0.03] : [0.25, 0];
  if (play === "hand") return pointer ? to(...pointer) : [0, 0];
  return [0.62, 0.05 * Math.sin(3 * time)];
}
const SOCK = 0.55;
export function step(): void {
  time += TICK, wish = acts();
  mine.near = null;
  if (play === "sock") {
    swim(other, 0.26, 0.06 * Math.sin(2 * time), TICK, mine.over ? 0.5 : 1);
    const [tx, ty] = theirs.place(0.97), reach = Math.hypot(tx - mine.at[0]!, ty - mine.at[1]!);
    if (!isIn) {
      mine.near = { x: tx, y: ty, radius: 0.32 * other.width };
      if (!mine.over && reach < 0.75 * me.width) mine.over = { prey: theirs, part: 0, from: mine.long }, prey = theirs;
    }
    if (mine.over) {
      mine.over.part = Math.min(1, mine.over.part + TICK / SOCK);
      if (mine.over.part >= 1) {
        // From now on it is where that one was, and nearly as large.
        Object.assign(me, { x: other.x, y: other.y, vx: other.vx, vy: other.vy, heading: other.heading, turn: 0, width: 0.98 * other.width }), mine.takesOver(me), isIn = true, preyLeads = true, mine.gulp(0.0, ROSE, 0.55);
      }
    }
  }
  if (!mine.over) swim(me, wish[0], wish[1], TICK);
  const near = beans.filter(({ isIn }) => isIn < 0).map((one) => ({ one, far: Math.hypot(one.x - mine.at[0]!, one.y - mine.at[1]!) })).sort((a, b) => a.far - b.far)[0];
  if (near && near.far < 4) {
    const { one, far } = near;
    mine.near = { x: one.x, y: one.y, radius: one.radius } satisfies Near;
    if (far < 0.55 * me.width) one.isIn = time, mine.gulp(one.radius, one.dye), (me.width *= play === "grow" ? 1.13 : 1.015);
  }
  if (!isIn) theirs.step(other, TICK);
  mine.step(mine.over ? other : me, TICK);
  if (play !== "sock" && play !== "hand") view[0] = me.x + 0.5, view[1] = 0.9 * me.y;
  else if (play === "sock") view[0] += ((isIn ? me.x : other.x - 0.9) - view[0]!) * 0.12, view[1] = 0;
}
let cost = 0;
const spots = new Float32Array(8 * 12);
function drawBeans(): void { for (let i = 0; i < beans.length; i++) if (spots[8 * i + 3]) (spot.splice(0, 4, ...spots.subarray(8 * i, 8 * i + 4))), (dye.splice(0, 3, ...spots.subarray(8 * i + 4, 8 * i + 7))), gpu.draw(bean, beads); }
function drawBody(body: Body, row: number, deep: number): void {
  uniforms.uBody.value = row, uniforms.uDeep.value = deep, [eye[0], eye[1], eye[2]] = body.skin.eyes.at, uniforms.uEyeSize.value = body.skin.eyes.size;
  gpu.draw(jelly, fish), gpu.draw(eyes, beads);
}
export function draw(): void {
  uniforms.uClock.value = time;
  mine.write(data, 0);
  if (!isIn && play === "sock") theirs.write(data, 1);
  beans.forEach((bean, i) => { const a = 8 * i; spots[a] = bean.x, spots[a + 1] = bean.y, spots[a + 2] = 0, spots[a + 3] = bean.isIn < 0 ? bean.radius : 0, spots.set(bean.dye, a + 4); });
  gpu.refill(bodies);
  uniforms.uBehind.value = still.texture, gpu.into(still), gpu.draw(sea, 3), gpu.into(behind), gpu.draw(sea, 3);
  if (prey && !isIn) drawBody(theirs, 1, -2);
  drawBeans(), gpu.into(picture), gpu.draw(sea, 3), drawBeans();
  if (play === "sock" && !isIn) drawBody(theirs, 1, -6);
  uniforms.uBehind.value = behind.texture, uniforms.isSock.value = !!mine.over && mine.over.part < 0.9, drawBody(mine, 0, 0), uniforms.isSock.value = false;
  gpu.into(null), gpu.draw(show, 3);
}
void clamp, void preyLeads, void wide;
if (!query.has("still")) {
  let last = -1, late = 0, sum = 0, count = 0;
  const frame = (now: number): void => {
    requestAnimationFrame(frame);
    const dt = last < 0 ? TICK : Math.min(0.05, (now - last) / 1000), from = performance.now();
    last = now;
    for (late += dt; late > 0.5 * TICK; late -= TICK) step();
    sum += performance.now() - from, draw();
    if (++count === 60) cost = sum / 60, (note.textContent = `${cost.toFixed(2)} ms a picture for the bodies`), (sum = count = 0);
  };
  requestAnimationFrame(frame);
}
declare global { interface Window { bench: unknown } }
window.bench = { step, draw, mine, me, get time() { return time; } };
