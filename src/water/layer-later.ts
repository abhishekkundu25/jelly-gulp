import type { Current, Layer, Scene } from "../contract.ts";
import { clamp } from "../core.ts";
import { groundAt } from "../seas/ground.ts";
import { Mesh, type Gpu, type Uniforms } from "../picture/gl.ts";
import { CURRENTS, SONG } from "../rules/currents.ts";
import { quick } from "../rules/numbers.ts";
import { SWIM } from "../rules/swim.ts";
import songFragment from "./song.frag.glsl?raw";
import songVertex from "./song.vert.glsl?raw";
import streamFragment from "./stream.frag.glsl?raw";
import streamVertex from "./stream.vert.glsl?raw";
import springFragment from "./spring.frag.glsl?raw";
import springVertex from "./spring.vert.glsl?raw";

// What only later levels draw: jets out of the ground, and currents with the song of the whale. Their shaders come after the start too.

/** Springs: from the ground to the surface a stream of rising bubbles, behind all creatures. */
export function createSpringLayer(gpu: Gpu, shared: Uniforms, show: (fragment: string) => string): Layer {
  const most = 12, place = new Float32Array(4 * most), look = new Float32Array(4 * most), mesh = new Mesh(), pass = gpu.pass({ vertex: springVertex, fragment: show(springFragment), uniforms: shared, over: true, side: "both" });
  return {
    prepare() { place[0] = 1e6, mesh.send("eachPlace", place, 4, 4).send("eachLook", look, 4, 4), gpu.strips(pass, mesh, 4, 1); },
    draw({ truth: { view, springs = [], tall, you } }: Scene) {
      let count = 0;
      const there = (shared["uGroundAt"]!.value as readonly number[])[3]!;
      for (const { x, wide, isJet, blows, gathers } of springs) {
        if (count >= most || Math.abs(x - view.x) > 0.5 * view.wide + wide || (isJet && blows + gathers <= 0)) continue;
        const i = 4 * count++;
        place[i] = x - view.x, // It comes out of the mouth of its vent (src/looks/cast.ts).
        place[i + 1] = Math.max(groundAt(x) + 0.46 * wide, view.y - 0.55 * view.tall) - view.y, place[i + 2] = 0.8 * wide, place[i + 3] = Math.min(tall + (isJet ? 0.35 * wide * blows : 0), view.y + 0.55 * view.tall) - view.y;
        look[i] = there * blows, look[i + 1] = there * gathers, look[i + 2] = isJet ? 1 : 0, look[i + 3] = you.width;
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
