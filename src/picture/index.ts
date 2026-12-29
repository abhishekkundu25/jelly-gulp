import type { Colour, Picture, Scene, Truth } from "../contract.ts";
import { PULL } from "../contract.ts";
import { clamp, mix } from "../core.ts";
import { createCreatures } from "../looks/index.ts";
import { createGpu, type Uniforms } from "./gl.ts";
import { pace } from "./pace.ts";
import { createWaterLayer, createWeedLayer } from "../water/layer.ts";
import develop from "./shaders/develop.frag.glsl?raw";
import full from "./shaders/full.vert.glsl?raw";
import water from "./shaders/water.frag.glsl?raw";

/** Points drawn for each one that is seen, for smooth edges. */
const SAMPLES = 4;

/** Puts the layers of a picture one over the other: the water with its light and ground, the creatures, and then all of it onto the page. */
export function createPicture(canvas: HTMLCanvasElement): Picture {
  const gpu = createGpu(canvas), quick = pace(), scene = gpu.target(4, 4, { depth: true, samples: SAMPLES });
  /** The same for all layers. `uSea` turns a place beside the middle of the view into one on the screen. */
  const shared: Uniforms = {
    uSea: { value: [1, 1] }, uView: { value: [0, 0, 1, 1] }, uTime: { value: 0 }, uTall: { value: 1 },
    uHigh: { value: [1, 1, 1] }, uMiddle: { value: [1, 1, 1] }, uLow: { value: [1, 1, 1] }, uGround: { value: [1, 1, 1] }, uLight: { value: [1, 1, 1] }, uScene: { value: scene.texture },
  };
  const back = gpu.pass({ vertex: full, fragment: water, uniforms: shared }), out = gpu.pass({ vertex: full, fragment: develop, uniforms: shared }), creatures = createCreatures(gpu, shared), floats = createWaterLayer(gpu, shared), weedBehind = createWeedLayer(gpu, shared, false), weedBefore = createWeedLayer(gpu, shared, true);
  let width = 1, height = 1, ratio = 1, time = 0, isPaced = true;
  function size(): void {
    canvas.width = Math.max(1, Math.round(width * ratio * quick.share)), canvas.height = Math.max(1, Math.round(height * ratio * quick.share));
    gpu.resize(scene, canvas.width, canvas.height);
  }
  return {
    resize(toWidth, toHeight, toRatio) { (width = toWidth), (height = toHeight), (ratio = toRatio), size(), quick.rest(); },
    setPace(isOn) { if (isOn !== isPaced) (isPaced = isOn), quick.rest(); },
    draw(now: Scene) {
      const { dt, truth: { view, sea, next, pull, you } } = now;
      if (isPaced && quick.took(dt, true, ratio)) size();
      time = (time + dt) % 3600;
      // On the way to the next sea its water comes in little by little.
      const part = next ? clamp(-Math.log(pull) / Math.log(PULL)) : 0, dye = (of: Colour, to?: Colour): number[] => of.map((c, i) => (to ? mix(c, to[i]!, part) : c));
      // How far one has swum never gets to the chip, only where the pattern of the water has come to.
      shared["uView"]!.value = [view.x % 1000, view.y, view.wide, view.tall], shared["uSea"]!.value = [2 / view.wide, 2 / view.tall], shared["uTime"]!.value = time, shared["uTall"]!.value = next ? sea.tall * ((next.tall * you.width) / sea.tall) ** part : sea.tall;
      const { look } = sea, to = next?.look;
      (["uHigh", "uMiddle", "uLow"] as const).forEach((name, i) => (shared[name]!.value = dye(look.water[i]!, to?.water[i])));
      (shared["uGround"]!.value = dye(look.ground, to?.ground)), (shared["uLight"]!.value = dye(look.light, to?.light));
      gpu.into(scene), gpu.draw(back, 3), weedBehind.draw(now), creatures.draw(now), weedBefore.draw(now), floats.draw(now);
      gpu.into(null, { keep: true }), gpu.draw(out, 3);
    },
    toSea: (x: number, y: number, { view }: Truth) => [view.x + (x / width - 0.5) * view.wide, view.y + (0.5 - y / height) * view.tall],
  };
}
