import type { Colour, Picture, Scene, Truth } from "../contract.ts";
import { PULL } from "../contract.ts";
import { clamp, mix } from "../core.ts";
import { createCast } from "../looks/cast.ts";
import { createLooks, madeShown, weedShown } from "../looks/draw.ts";
import { noise } from "../looks/noise.ts";
import floats from "../water/float.frag.glsl?raw";
import { createWaterLayer, createWeedLayer } from "../water/layer.ts";
import { BYTES, createGpu, type Uniforms } from "./gl.ts";
import { pace } from "./pace.ts";

/** Seconds in which the ground of a new sea is there. */
const GROWS = 0.9, TURN = 2 * Math.PI;

/** From a colour as it is seen to light. */
const light = (colour: Colour): Colour => colour.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as unknown as Colour;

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

/** Puts the layers of a picture one over the other. What they are is in src/looks. */
export function createPicture(canvas: HTMLCanvasElement): Picture {
  const gpu = createGpu(canvas), quick = pace(), pattern = createPattern(), cast = createCast();
  /** The same for all layers. `uSea` turns a place beside the middle of the view into one on the screen. */
  const shared: Uniforms = {
    uSea: { value: [1, 1] }, uView: { value: [0, 0, 1, 1] }, uDrift: { value: [0, 1] }, uGroundAt: { value: [0, 0, 1] }, uGrown: { value: 1 }, uTime: { value: 0 }, uTall: { value: 1 }, uPixel: { value: 1 },
    uHigh: { value: [1, 1, 1] }, uMiddle: { value: [1, 1, 1] }, uLow: { value: [1, 1, 1] }, uGround: { value: [1, 1, 1] }, uLight: { value: [1, 1, 1] }, uSweets: { value: [] },
    uNoise: { value: gpu.texture(32, 32, { format: BYTES, data: noise(32), filter: "linear", layers: 32 }) },
  };
  const looks = createLooks(gpu, shared), juice = createWaterLayer(gpu, shared, madeShown(floats)), behind = createWeedLayer(gpu, looks.shared, false, weedShown), before = createWeedLayer(gpu, looks.shared, true, weedShown);
  let width = 1, height = 1, ratio = 1, time = 0, grown = 1, isPaced = true;
  function size(): void {
    canvas.width = Math.max(1, Math.round(width * ratio * quick.share)), canvas.height = Math.max(1, Math.round(height * ratio * quick.share));
    looks.resize(canvas.width, canvas.height);
  }
  return {
    prepare() {
      if (!gpu.areCompiled) return 0;
      const start = performance.now();
      let part = 0;
      while ((part = looks.prepare()) < 1 && performance.now() - start < 6);
      return part;
    },
    resize(toWidth, toHeight, toRatio) { (width = toWidth), (height = toHeight), (ratio = toRatio), size(), quick.rest(); },
    setPace(isOn) { if (isOn !== isPaced) (isPaced = isOn), quick.rest(); },
    draw(now: Scene) {
      const { dt, truth: { view, sea, next, pull, you }, bodies } = now, tell = (name: string, value: number | readonly number[]): void => void (shared[name]!.value = value);
      if (isPaced && quick.took(dt, true, ratio)) size();
      time = (time + dt) % 3600, pattern.follow(now);
      // In a new sea the ground and all that stands on it grows, since the old one was there a moment ago, ten times as small.
      grown = now.events.some(({ kind }) => kind === "arrived") ? 1 / PULL : 1 - (1 - grown) * Math.exp(-dt / GROWS);
      // On the way to the next sea its water comes in little by little.
      const part = next ? clamp(-Math.log(pull) / Math.log(PULL)) : 0, { look } = sea, to = next?.look, both = (of: Colour, with_: Colour | undefined): Colour => (with_ ? (light(of).map((c, i) => mix(c, light(with_)[i]!, part)) as unknown as Colour) : light(of));
      tell("uView", [view.x % 1000, view.y, view.wide, view.tall]), tell("uSea", [2 / view.wide, 2 / view.tall]), tell("uPixel", view.tall / canvas.height), tell("uTime", time), tell("uDrift", [pattern.drift, pattern.scale]);
      tell("uGroundAt", [(0.31 * view.x) % TURN, (0.83 * view.x + 1) % TURN, grown]), tell("uGrown", grown);
      tell("uTall", next ? sea.tall * ((next.tall * you.width) / sea.tall) ** part : sea.tall);
      (["uHigh", "uMiddle", "uLow"] as const).forEach((name, i) => tell(name, both(look.water[i]!, to?.water[i])));
      tell("uGround", both(look.ground, to?.ground)), tell("uLight", both(look.light, to?.light)), tell("uSweets", look.hills.flatMap((hill, i) => both(hill, to?.hills[i])));
      looks.draw(cast(now, grown, time), view.tall / canvas.height, bodies.rows, (isBefore) => (isBefore ? before : behind).draw(now), () => juice.draw(now));
    },
    toSea: (x: number, y: number, { view }: Truth) => [view.x + (x / width - 0.5) * view.wide, view.y + (0.5 - y / height) * view.tall],
  };
}
