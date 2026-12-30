import type { Layer, Picture, Scene, Truth } from "../contract.ts";
import { mix, smooth } from "../core.ts";
import { createCast, sinksAt, tallOf, wayOf } from "../looks/cast.ts";
import { createLooks, madeShown, weedShown } from "../looks/draw.ts";
import { numbersOf } from "../looks/light.ts";
import { lookIn, placeAt } from "../seas/ground.ts";
import { seaOf } from "../seas/index.ts";
import { noise } from "../looks/noise.ts";
import floats from "../water/float.frag.glsl?raw";
import { createRibbonLayer, createWaterLayer, createWeedLayer } from "../water/layer.ts";
import { BYTES, createGpu, type Uniforms } from "./gl.ts";
import { pace } from "./pace.ts";

/** Seconds in which the ground of a new sea is there, and in which all that stands on it comes out of the water. */
const GROWS = 0.9, COMES = 1.5, TURN = 2 * Math.PI;

/** How the pattern of the sea goes along with what one sees: hills, weed, shafts and the net of light. */
const PATTERN = {
  /** The view is so high for each unit of it when a sea begins, times the square root of its shape. */
  tall: 18.7,
  /** It grows with the view, to this power: so one sees the world get smaller, but it never becomes dust. */
  grows: 0.62,
  /** Seconds in which it finds back to that after a pull. */
  rests: 7,
} as const;

/** Where the pattern has come to, and how large it is. It is counted on from picture to picture, so that no change of numbers ever moves it. */
function createPattern() {
  let drift = 0, scale = 0, x = 0, tall = 1, width = 1;
  return {
    get drift() { return drift; },
    get scale() { return scale; },
    follow({ dt, truth: { view, you, phase }, events }: Scene): void {
      const wanted = ((view.tall * Math.sqrt(view.wide / view.tall)) / PATTERN.tall) ** PATTERN.grows;
      if (events.some(({ kind }) => kind === "arrived")) { const by = width / you.width; scale /= by, x /= by, tall /= by; }
      if (!scale || Math.abs(view.x - x) > view.wide || view.tall / tall > 1.5 || tall / view.tall > 1.5) scale = wanted;
      else {
        scale *= (view.tall / tall) ** PATTERN.grows, drift += (view.x - x) / scale;
        if (phase !== "pulling") scale *= (wanted / scale) ** (1 - Math.exp(-dt / PATTERN.rests));
      }
      x = view.x, tall = view.tall, width = you.width;
    },
  };
}

/** So many seconds the light takes from one place to the next. */
const LIGHTS = 1.8;
/** Puts the layers of a picture one over the other. What they are is in src/looks. */
export function createPicture(canvas: HTMLCanvasElement, start?: readonly string[]): Picture {
  const gpu = createGpu(canvas), quick = pace(), pattern = createPattern(), cast = createCast();
  /** The same for all layers. `uSea` turns a place beside the middle of the view into one on the screen. */
  const shared: Uniforms = {
    uSea: { value: [1, 1] }, uView: { value: [0, 0, 1, 1] }, uDrift: { value: [0, 1] }, uGroundAt: { value: [0, 0, 1, 1] }, uTime: { value: 0 }, uTall: { value: 1 }, uWaves: { value: new Float32Array(24) }, uPixel: { value: 1 },
    ...Object.fromEntries(Object.entries(numbersOf(lookIn(seaOf(0, 1), 0), undefined, 0)).map(([name, value]) => [name, { value }])),
    uNoise: { value: gpu.texture(32, 32, { format: BYTES, data: noise(32), filter: "linear", layers: 32 }) },
  };
  const looks = createLooks(gpu, shared, start), juice = createWaterLayer(gpu, shared, madeShown(floats), false), ribbons = createRibbonLayer(gpu, shared, madeShown), behind = createWeedLayer(gpu, looks.shared, false, weedShown), before = createWeedLayer(gpu, looks.shared, true, weedShown);
  let grownBy = 1, lit: Scene["truth"]["sea"] | null = null, width = 1, height = 1, ratio = 1, time = 0, grown = 1, came = 1, isPaced = true, atOnce = 1, asked = 0;
  const layers: Layer[] = [juice, ribbons, behind, before];
  /** Currents and jets, as soon as they are there. */
  let later: readonly Layer[] = [];
  function size(): void {
    canvas.width = Math.max(1, Math.round(width * ratio * quick.share)), canvas.height = Math.max(1, Math.round(height * ratio * quick.share));
    looks.resize(canvas.width, canvas.height);
  }
  return {
    prepare() {
      // Two pieces wait while the chip has another, so that it never has nothing to do.
      const { waiting } = gpu;
      if (waiting > 2) return Math.min(looks.made, 0.99);
      const now = performance.now(), isLast = looks.made === 1 && gpu.areCompiled;
      if (isLast && !layers.length) return waiting ? 0.99 : 1;
      // As many at once as the chip has just done between two pictures: with a shader that it has never seen that may be one.
      atOnce = !waiting && now - asked < 25 ? 2 * atOnce : 1, asked = now;
      // The layers onto the page itself, where they are drawn later: for a phone the same shader into another target is another thing to build, and it would do that in the middle of play.
      for (let i = 0; i < atOnce && performance.now() - now < 6; i++) if (isLast) gpu.into(null, { keep: true }), layers.pop()?.prepare?.(); else if (!looks.prepare()) break;
      gpu.mark();
      return Math.min(looks.made, 0.99);
    },
    meets: looks.meets,
    async more() {
      const { createSpringLayer, createStreamLayer } = await import("../water/layer-later.ts"), all = [createStreamLayer(gpu, shared, madeShown), createSpringLayer(gpu, shared, madeShown)], left = [...all];
      return () => {
        if (!gpu.areCompiled) return false;
        gpu.into(null, { keep: true }), left.pop()?.prepare?.();
        if (left.length) return false;
        later = all;
        return true;
      };
    },
    resize(toWidth, toHeight, toRatio) { (width = toWidth), (height = toHeight), (ratio = toRatio), size(), quick.rest(); },
    setPace(isOn) { if (isOn !== isPaced) (isPaced = isOn), quick.rest(); },
    draw(now: Scene) {
      const { dt, truth, truth: { view, sea, next, you }, bodies } = now, tell = (name: string, value: number | readonly number[]): void => void (shared[name]!.value = value);
      // Never as one becomes something else, nor in the first moments of a sea.
      if (isPaced && quick.took(dt, truth.phase === "running" && truth.since > 1.5 && !you.sockOf && !truth.inside, ratio)) size();
      time = (time + dt) % 3600, pattern.follow(now);
      // In a new sea the ground and all that stands on it grows, since the old one was there a moment ago, and it was so much smaller.
      grown = now.events.some(({ kind }) => kind === "arrived") ? grownBy : 1 - (1 - grown) * Math.exp(-dt / GROWS);
      // What stands there is not yet to be seen when one comes, as what stood in the old one has gone into the water by then.
      came = now.events.some(({ kind }) => kind === "arrived") ? 0 : Math.min(1, came + dt / COMES);
      // On the way to the next sea its water comes in little by little.
      const part = wayOf(truth), there = next ? 1 - sinksAt(part) : smooth(0, 1, came);
      if (next) grownBy = 1 / sea.scale.grows;
      tell("uView", [view.x % 1000, view.y, view.wide, view.tall]), tell("uSea", [2 / view.wide, 2 / view.tall]), tell("uPixel", view.tall / canvas.height), tell("uTime", time), tell("uDrift", [pattern.drift, pattern.scale]);
      tell("uGroundAt", [(0.31 * view.x) % TURN, (0.83 * view.x + 1) % TURN, grown, there]);
      tell("uTall", tallOf(truth));
      // The light of the place where one is: it goes over softly as one swims from one into the next.
      const at = placeAt(truth, view.x), isSame = lit === sea && now.events.every(({ kind }) => kind !== "arrived");
      const own = lookIn(sea, truth.place).weed, coming = next && lookIn(next, 0).weed;
      for (const [name, value] of Object.entries(numbersOf(lookIn(sea, at), next ? lookIn(next, 0) : undefined, part))) {
        const was = shared[name]!.value as number | readonly number[], soft = isSame && !next ? 1 - Math.exp(-dt / LIGHTS) : 1;
        tell(name, soft === 1 ? value : typeof value === "number" ? (was as number) + (value - (was as number)) * soft : value.map((v, i) => (was as readonly number[])[i]! + (v - (was as readonly number[])[i]!) * soft));
      }
      // Weed keeps the colour of the place where it stands.
      tell("uWeed", own.flatMap((dye, i) => dye.map((v, k) => (coming ? mix(v, coming[i]![k]!, part) : v)))), tell("uWeedBefore", lookIn(sea, Math.max(0, truth.place - 1)).weed.flat());
      lit = sea;
      const waves = shared["uWaves"]!.value as Float32Array;
      waves.set(now.water.waves);
      for (let i = 0; i < waves.length; i += 4) waves[i]! -= view.x;
      looks.draw(cast(now, grown, there, time), view.tall / canvas.height, bodies, (isBefore) => (isBefore ? before.draw(now) : (later.forEach((layer) => layer.draw(now)), behind.draw(now))), () => (ribbons.draw(now), juice.draw(now)));
    },
    toSea: (x: number, y: number, { view }: Truth) => [view.x + (x / width - 0.5) * view.wide, view.y + (0.5 - y / height) * view.tall],
  };
}
