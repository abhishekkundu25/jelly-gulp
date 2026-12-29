import type { Colour, Current, Layer, Scene } from "../contract.ts";
import { clamp } from "../core.ts";
import { groundAt } from "../seas/ground.ts";
import { Mesh, type Gpu, type Uniforms } from "../picture/gl.ts";
import ribbonFragment from "./ribbon.frag.glsl?raw";
import ribbonVertex from "./ribbon.vert.glsl?raw";
import fragment from "./float.frag.glsl?raw";
import { CURRENTS, SONG } from "../rules/currents.ts";
import { quick } from "../rules/numbers.ts";
import { SWIM } from "../rules/swim.ts";
import songFragment from "./song.frag.glsl?raw";
import songVertex from "./song.vert.glsl?raw";
import streamFragment from "./stream.frag.glsl?raw";
import streamVertex from "./stream.vert.glsl?raw";
import springFragment from "./spring.frag.glsl?raw";
import springVertex from "./spring.vert.glsl?raw";
import weedFragment from "./weed.frag.glsl?raw";
import weedVertex from "./weed.vert.glsl?raw";
import vertex from "./float.vert.glsl?raw";
import { AT, EACH, MOST, RIBBON, type Clouds } from "./index.ts";

/** So many pearls of a dash there are at most (src/rules/boost.ts). */
const TRAIL = 80;
/** The drops in the pearls of a dash, by the juice that they are: brighter than that, since they are small. */
const PEARLS: Readonly<Record<number, Colour>> = { 0: [1, 0.16, 0.42], 1: [1, 0.47, 0.10], 3: [0.16, 0.92, 0.62], 4: [0.20, 0.52, 1], 5: [0.62, 0.30, 1] };
/** Draws clouds of juice, its drops and bubbles over the creatures, all of them flat tiles in one go. */
export function createWaterLayer(gpu: Gpu, shared: Uniforms, own = fragment, hasClouds = true): Layer {
  const most = MOST.clouds + MOST.drops + MOST.spray + MOST.bubbles + MOST.grains + MOST.rings + TRAIL, place = new Float32Array(4 * most), dye = new Float32Array(4 * most), look = new Float32Array(4 * most), mesh = new Mesh(), pass = gpu.pass({ vertex, fragment: own, uniforms: shared, over: true, side: "both" });
  return {
    prepare() { place[0] = 1e6, mesh.send("eachPlace", place, 4, 4).send("eachDye", dye, 4, 4).send("eachLook", look, 4, 4), gpu.strips(pass, mesh, 4, 1); },
    draw({ truth: { view, trail, sea: { look: { juices } } }, water }: Scene) {
      const { clouds, drops, bubbles, grains, rings } = water as Clouds;
      let count = 0;
      ([[clouds, 0], [drops, 1], [bubbles, 2], [grains, 3], [rings, 4]] as const).forEach(([{ data, count: many }, kind]) => {
        if (!kind && !hasClouds) return;
        for (let n = 0; n < many; n++) {
          const a = EACH * n, part = data[a + AT.AGE]! / data[a + AT.LIFE]!, i = 4 * count, x = data[a + AT.X]! - view.x, y = data[a + AT.Y]! - view.y;
          // A cloud gets larger and thinner, a drop melts, a bubble is there at once.
          const size = data[a + AT.SIZE]! * (kind === 0 ? 0.55 + 2.0 * Math.sqrt(part) : kind === 1 ? 1 - 0.75 * part ** 2 : kind === 2 ? clamp(8 * part) * (1 + 0.3 * part) : kind === 3 ? 1 : 0.6 + 2.4 * Math.sqrt(part));
          if (Math.abs(x) > 0.5 * view.wide + size || Math.abs(y) > 0.5 * view.tall + size) continue;
          place[i] = x, place[i + 1] = y, place[i + 2] = size, place[i + 3] = kind;
          dye[i] = data[a + AT.RED]!, dye[i + 1] = data[a + AT.RED + 1]!, dye[i + 2] = data[a + AT.RED + 2]!, dye[i + 3] = kind === 0 ? 0.62 * Math.min(1, 9 * part) * (1 - part) ** 1.4 : kind === 1 ? 1 - part ** 3 : kind === 2 ? 1 - clamp(6 * part - 5) : kind === 3 ? 0.75 * clamp(6 * part) * clamp(3 - 3 * part) : 0.22 * clamp(12 * part) * (1 - part) ** 1.3;
          look[i] = data[a + AT.OWN]!, look[i + 1] = part, count++;
        }
      });
      // What you have lost: pearls of clear jelly with a drop of juice in each. They are round and shine from the first moment, and get a rim of gold once they can be eaten.
      for (const { x: atX, y: atY, radius, colour, left, seed } of trail) {
        const gone = 1 - left, x = atX - view.x, y = atY - view.y + 0.3 * radius * Math.sin(24 * gone + 6.28 * seed) * clamp(8 * gone), size = radius * clamp(0.35 + 70 * gone) * clamp(0.3 + 5 * left), tint = PEARLS[colour] ?? juices[colour]!;
        if (count >= most || Math.abs(x) > 0.5 * view.wide + 3 * size || Math.abs(y) > 0.5 * view.tall + 3 * size) continue;
        const i = 4 * count++;
        place[i] = x, place[i + 1] = y, place[i + 2] = 2 * size, place[i + 3] = 5;
        dye[i] = tint[0], dye[i + 1] = tint[1], dye[i + 2] = tint[2], dye[i + 3] = clamp(6 * left), look[i] = seed, look[i + 1] = gone;
      }
      if (!count) return;
      mesh.send("eachPlace", place, 4, 4 * count).send("eachDye", dye, 4, 4 * count).send("eachLook", look, 4, 4 * count);
      gpu.strips(pass, mesh, 4, count);
    },
  };
}

/** Your own light, mint and rose. */
const LIGHTS = new Float32Array([0.50, 1, 0.84, 1, 1, 0.62, 0.80, 1]);
/** The two ribbons of a dash. */
export function createRibbonLayer(gpu: Gpu, shared: Uniforms, show: (fragment: string) => string): Layer {
  const path = new Float32Array(8 * RIBBON.joints), dye = new Float32Array(8), mesh = new Mesh(), pass = gpu.pass({ vertex: ribbonVertex, fragment: show(ribbonFragment), uniforms: { ...shared, uPath: { value: path } }, over: true, side: "both", defines: { JOINTS: RIBBON.joints } });
  return {
    prepare() { mesh.send("eachDye", dye, 4, 8), gpu.strips(pass, mesh, 2 * RIBBON.joints, 1); },
    draw({ truth: { view }, water }: Scene) {
      const { ribbons } = water as Clouds;
      if (!ribbons.much) return;
      for (let i = 0; i < path.length; i += 4) path[i] = ribbons.path[i]! - view.x, path[i + 1] = ribbons.path[i + 1]! - view.y, path[i + 2] = ribbons.path[i + 2]!, path[i + 3] = ribbons.path[i + 3]!;
      dye.set(LIGHTS), dye[3] = dye[7] = ribbons.much, mesh.send("eachDye", dye, 4, 8), gpu.strips(pass, mesh, 2 * RIBBON.joints, 2);
    },
  };
}

/** Springs: from the ground to the surface a stream of rising bubbles, behind all creatures. */
export function createSpringLayer(gpu: Gpu, shared: Uniforms, show: (fragment: string) => string): Layer {
  const most = 12, place = new Float32Array(4 * most), look = new Float32Array(4 * most), mesh = new Mesh(), pass = gpu.pass({ vertex: springVertex, fragment: show(springFragment), uniforms: shared, over: true, side: "both" });
  return {
    prepare() { place[0] = 1e6, mesh.send("eachPlace", place, 4, 4).send("eachLook", look, 4, 4), gpu.strips(pass, mesh, 4, 1); },
    draw({ truth: { view, springs = [], tall, you } }: Scene) {
      let count = 0;
      for (const { x, wide, isJet, blows, gathers } of springs) {
        if (count >= most || Math.abs(x - view.x) > 0.5 * view.wide + wide || (isJet && blows + gathers <= 0)) continue;
        const i = 4 * count++;
        place[i] = x - view.x, // It comes out of the mouth of its vent (src/looks/cast.ts).
        place[i + 1] = Math.max(groundAt(x) + 0.46 * wide, view.y - 0.55 * view.tall) - view.y, place[i + 2] = 0.8 * wide, place[i + 3] = Math.min(tall + (isJet ? 0.35 * wide * blows : 0), view.y + 0.55 * view.tall) - view.y;
        look[i] = blows, look[i + 1] = gathers, look[i + 2] = isJet ? 1 : 0, look[i + 3] = you.width;
      }
      if (count) mesh.send("eachPlace", place, 4, 4 * count).send("eachLook", look, 4, 4 * count), gpu.strips(pass, mesh, 4, count);
    },
  };
}

const LINES = [2, -0.9, -0.45, 0, 0.42, 0.88] as const, STREAM = 48, BEND = 15;
/** Currents: threads of light that run along them, and the ring of a song. Behind all creatures. */
export function createStreamLayer(gpu: Gpu, shared: Uniforms, show: (fragment: string) => string): Layer {
  let seen: { one: Current; much: number; isGone: boolean }[] = [];
  const most = 8 * LINES.length, place = new Float32Array(4 * most), look = new Float32Array(4 * most), dye = new Float32Array(4 * most), ring = new Float32Array(8), mesh = new Mesh(), rings = new Mesh();
  const pass = gpu.pass({ vertex: streamVertex, fragment: show(streamFragment), uniforms: shared, over: true, side: "both", defines: { JOINTS: STREAM, ENDS: CURRENTS.ends } }), song = gpu.pass({ vertex: songVertex, fragment: show(songFragment), uniforms: shared, over: true, side: "both" });
  const send = (count: number): void => void mesh.send("eachPlace", place, 4, 4 * count).send("eachLook", look, 4, 4 * count).send("eachDye", dye, 4, 4 * count);
  return {
    prepare() { place[2] = 1, look[0] = 1e6, look[1] = 1e6 + 1, send(1), gpu.strips(pass, mesh, 2 * STREAM, 1), rings.send("eachLook", ring, 4, 4), gpu.strips(song, rings, 4, 1); },
    draw({ dt, truth: { view, currents = [], songs = [], you, time } }: Scene) {
      let count = 0;
      // One that comes or goes, as when the whale is there and all lead to it, does so softly.
      for (const old of seen) { const now = currents.find((one) => one.id === old.one.id && Math.abs(one.y - old.one.y) < 0.3 && Math.abs(one.from - old.one.from) < 2); old.isGone = !now; if (now) old.one = now; old.much = clamp(old.much + (now ? 1 : -1.5) * dt); }
      for (const one of currents) if (!seen.some((old) => old.one === one)) seen.push({ one, much: 0, isGone: false });
      seen = seen.filter(({ much, isGone }) => much > 0 || !isGone);
      for (const { one, much } of seen) {
        if (count + LINES.length > most || one.from > view.x + 0.52 * view.wide || one.to < view.x - 0.52 * view.wide || Math.abs(one.y - view.y) > 0.5 * view.tall + one.high + one.wide && Math.abs(one.ends - view.y) > 0.6 * view.tall) continue;
        const runs = (CURRENTS.fast * SWIM.fast * quick(you.width) * time) % 6500, turn = (view.x / one.long + one.phase) % (2 * Math.PI);
        for (const [n, beside] of LINES.entries()) {
          const i = 4 * count++;
          place.set([one.y, one.high, one.long, turn], i), look.set([one.from - view.x, one.to - view.x, one.ends, one.way], i), dye.set([one.wide, beside, ((0.618 * (n + 200 + (one.id % 100))) % 1) * 0.99 + Math.round(20 * much), (runs * (1 - 0.12 * Math.abs(beside > 1 ? 0 : beside)) - one.way * (view.x % 6500)) ], i);
        }
      }
      if (count) send(count), gpu.strips(pass, mesh, 2 * STREAM, count);
      let sung = 0;
      for (const { x, y, since } of songs) {
        if (sung >= 2) break;
        // From far away a ring would be a straight line: it is bent as if the whale were no farther than `BEND`, and so one sees from which side it comes.
        const long = Math.hypot(x - view.x, y - view.y) || 1, part = Math.min(1, BEND / long), offX = (x - view.x) * part, offY = (y - view.y) * part, far = SONG.spreads * since - long * (1 - part);
        const near = Math.hypot(Math.max(0, Math.abs(offX) - 0.5 * view.wide), Math.max(0, Math.abs(offY) - 0.5 * view.tall)), most = Math.hypot(Math.abs(offX) + 0.5 * view.wide, Math.abs(offY) + 0.5 * view.tall);
        if (far + 1 < near || far < 0 || far - 8 > most) continue;
        ring.set([far, Math.min(1, 0.35 + 1.5 * (1 - since / SONG.lasts)) * Math.min(1, (SONG.lasts - since) / 1.5), offX, offY], 4 * sung++);
      }
      if (sung) rings.send("eachLook", ring, 4, 4 * sung), gpu.strips(song, rings, 4, sung);
    },
  };
}

/** Points along a blade. */
const JOINTS = 15;
/** Weed, those behind the creatures or those before them: each blade is a ribbon of clear jelly that bends as the water does. */
export function createWeedLayer(gpu: Gpu, shared: Uniforms, near: boolean, own = weedFragment): Layer {
  const most = 160, place = new Float32Array(4 * most), look = new Float32Array(4 * most), mesh = new Mesh(), pass = gpu.pass({ vertex: weedVertex, fragment: own, uniforms: shared, over: true, side: "both", defines: { JOINTS } });
  return {
    prepare() { place[0] = 1e6, mesh.send("eachPlace", place, 4, 4).send("eachLook", look, 4, 4), gpu.strips(pass, mesh, 2 * JOINTS, 1); },
    draw({ truth: { view, place: now }, water }: Scene) {
      let count = 0;
      for (const one of water.weeds) {
        if (one.near !== near || count >= most) continue;
        const i = 4 * count++;
        place[i] = one.x - view.x, place[i + 1] = one.y - view.y, place[i + 2] = one.high, place[i + 3] = one.wide;
        look[i] = one.middle, look[i + 1] = one.tip, look[i + 2] = one.seed, look[i + 3] = (near ? 1 : 0) + (one.place < now ? 2 : 0);
      }
      if (count) mesh.send("eachPlace", place, 4, 4 * count).send("eachLook", look, 4, 4 * count), gpu.strips(pass, mesh, 2 * JOINTS, count);
    },
  };
}
