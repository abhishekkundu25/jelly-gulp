import type { Layer, Scene } from "../contract.ts";
import { clamp } from "../core.ts";
import { Mesh, type Gpu, type Uniforms } from "../picture/gl.ts";
import fragment from "./float.frag.glsl?raw";
import springFragment from "./spring.frag.glsl?raw";
import springVertex from "./spring.vert.glsl?raw";
import weedFragment from "./weed.frag.glsl?raw";
import weedVertex from "./weed.vert.glsl?raw";
import vertex from "./float.vert.glsl?raw";
import { AT, EACH, MOST, type Clouds } from "./index.ts";

/** Draws clouds of juice, its drops and bubbles over the creatures, all of them flat tiles in one go. */
export function createWaterLayer(gpu: Gpu, shared: Uniforms, own = fragment, hasClouds = true): Layer {
  const most = MOST.clouds + MOST.drops + MOST.spray + MOST.bubbles + MOST.grains + MOST.rings, place = new Float32Array(4 * most), dye = new Float32Array(4 * most), look = new Float32Array(4 * most), mesh = new Mesh(), pass = gpu.pass({ vertex, fragment: own, uniforms: shared, over: true, side: "both" });
  return {
    prepare() { place[0] = 1e6, mesh.send("eachPlace", place, 4, 4).send("eachDye", dye, 4, 4).send("eachLook", look, 4, 4), gpu.strips(pass, mesh, 4, 1); },
    draw({ truth: { view }, water }: Scene) {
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
      if (!count) return;
      mesh.send("eachPlace", place, 4, 4 * count).send("eachDye", dye, 4, 4 * count).send("eachLook", look, 4, 4 * count);
      gpu.strips(pass, mesh, 4, count);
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
        place[i] = x - view.x, place[i + 1] = Math.max(0, view.y - 0.55 * view.tall) - view.y, place[i + 2] = 0.8 * wide, place[i + 3] = Math.min(tall + (isJet ? 0.35 * wide * blows : 0), view.y + 0.55 * view.tall) - view.y;
        look[i] = blows, look[i + 1] = gathers, look[i + 2] = isJet ? 1 : 0, look[i + 3] = you.width;
      }
      if (count) mesh.send("eachPlace", place, 4, 4 * count).send("eachLook", look, 4, 4 * count), gpu.strips(pass, mesh, 4, count);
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
