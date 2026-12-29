import bodied from "../body/bodied.glsl?raw";
import cracks from "../body/cracks.glsl?raw";
import juiceIn from "../body/juice.glsl?raw";
import { JUICE } from "../body/juice.ts";
import { BODY_ROWS, MOST_BODIES } from "../body/rows.ts";
import type { Bodies, Colour } from "../contract.ts";
import { BYTES, FLOATS, HALVES, Mesh, type Gpu, type Uniforms } from "../picture/gl.ts";
import common from "./shaders/common.glsl?raw";
import creatureFragment from "./shaders/creature.frag.glsl?raw";
import creatureVertex from "./shaders/creature.vert.glsl?raw";
import full from "./shaders/full.vert.glsl?raw";
import glowFragment from "./shaders/glow.frag.glsl?raw";
import glowVertex from "./shaders/glow.vert.glsl?raw";
import layFragment from "./shaders/lay.frag.glsl?raw";
import netFragment from "./shaders/net.frag.glsl?raw";
import raysFragment from "./shaders/rays.frag.glsl?raw";
import seaFragment from "./shaders/sea.frag.glsl?raw";
import showFragment from "./shaders/show.frag.glsl?raw";
import weedFragment from "./shaders/weed.frag.glsl?raw";
import solvedVertex from "./shaders/solved.vert.glsl?raw";
import { kindOf, shapeOf, type LookId } from "./shapes.ts";

/** The one sign of the game, the same in all seas. `gold`: 1 it fits, -1 it is about as large as you. `cold`: it is larger. `tail`: only that is gold. */
export interface Sign { readonly gold: number; readonly cold: number; readonly tail: number }
export const SIGNS = { food: { gold: 1, cold: 0, tail: 0 }, even: { gold: -1, cold: 0, tail: 0 }, large: { gold: 0, cold: 1, tail: 0 }, sock: { gold: 0, cold: 1, tail: 1 }, none: { gold: 0, cold: 0, tail: 0 } } as const satisfies Record<string, Sign>;

/** One creature as it is drawn. Places are beside the middle of the view. */
export interface Drawn extends Sign {
  readonly kind: LookId;
  readonly x: number; readonly y: number; readonly width: number;
  readonly heading: number; /** How far the current has turned it over. */ readonly tumbled?: number; readonly roll: number; readonly bend: number; readonly beat: number;
  readonly dye: Colour;
  /** The light in its middle. */
  readonly heart?: Colour;
  /** Its own small differences, 0 to 1. What stands on the ground has -1, and a meal 2 more. That has no eyes, and `bend` says how round it is. */
  readonly seed?: number;
  /** How far away it is, 0 to 1: that much of it is water. Of a meal: how much of it has melted. Of all that are near: how much taller it is just now, as it trembles. */
  readonly far: number;
  /** The solver has bent it: its rows, and the juice that is its own there. */
  readonly row?: number;
  readonly own?: Colour;
}
/** Light around a creature, and how much light it takes there. */
interface Patch { readonly x: number; readonly y: number; readonly wide: number; readonly high: number; readonly way: number; readonly light: Colour; readonly much: number; readonly takes?: number }

const PARTS = ["place", "way", "look", "dye", "heart"] as const, NAMES = { place: "eachPlace", way: "eachWay", look: "eachLook", dye: "eachDye", heart: "eachHeart" } as const;
type Part = (typeof PARTS)[number];
/** Many of one shape, whose own numbers are sent for each picture. */
class Many {
  readonly mesh = new Mesh();
  count = 0;
  private numbers = Object.fromEntries(PARTS.map((part) => [part, new Float32Array(64)])) as Record<Part, Float32Array>;
  add(own: Record<Part, readonly number[]>): void {
    const i = 4 * this.count++;
    for (const part of PARTS) {
      if (i + 4 > this.numbers[part].length) { const more = new Float32Array(2 * i); more.set(this.numbers[part]), (this.numbers[part] = more); }
      this.numbers[part].set(own[part], i);
    }
  }
  send(): Mesh {
    for (const part of PARTS) this.mesh.send(NAMES[part], this.numbers[part], 4, 4 * this.count);
    return this.mesh;
  }
}

const GOLD: Colour = [1.0, 0.66, 0.20], VIOLET: Colour = [0.46, 0.10, 1.0], DARK: Colour = [0, 0, 0], AURA: Colour = [1, 0.90, 0.78], NOTHING = [0, 0, 0, 0] as const;
const mixed = (a: Colour, b: Colour, part: number): Colour => a.map((v, i) => v + (b[i]! - v) * part) as unknown as Colour;

/** A light, and how much of it there is, 0 to 1. */
export interface Glow { readonly x: number; readonly y: number; readonly size: number; readonly much: number }
/** What is drawn, one after the other as it is given. */
export interface Shown {
  /** Far away between the hills. */
  readonly far: readonly Drawn[];
  /** What stands on the ground and does not bend. */
  readonly stones: readonly Drawn[];
  readonly all: readonly Drawn[];
  /** Your heart, which shines through whatever floats before it. */
  readonly heart?: Glow;
}

/** What goes before a fragment shader that draws light, which is made ready for the screen where it is drawn. */
const SHOWN = `#define SHOWN\n${common}\n`;
/** The weed that src/water bends, in our jelly, and one of its shaders that gives light, for the same screen. */
export const weedShown = SHOWN + weedFragment;
export const madeShown = (fragment: string): string => `${SHOWN}${fragment.replace(/precision \w+ float;/, "").replace("void main()", "void given()")}\nvoid main() { given(); colour *= 0.30 + 0.70 * colour.a; vec3 most = 1.2 * colour.aaa, over = max(colour.rgb - most, 0.0); colour.rgb = developed(min(colour.rgb, most) / max(colour.a, 1e-3)) * colour.a + over; }`;

/**
 * All of the sea that is not juice: `behind` is the water with the hills and what is far, at half the size. The page shows it, and each jelly bends it.
 * `uniforms` are those of the picture: uView, uSea, uDrift, uTime, uTall, uPixel, the colours of the water, uSweets and uNoise.
 */
export function createLooks(gpu: Gpu, uniforms: Uniforms) {
  const linear = { format: HALVES, filter: "linear" } as const, behind = gpu.target(4, 4, { ...linear, samples: 4 }), glow = gpu.target(4, 4, linear), rays = gpu.target(4, 4, linear), net = gpu.target(512, 512, { ...linear, repeats: true });
  const rows = new Float32Array(4 * 32 * BODY_ROWS * MOST_BODIES), bodies = gpu.texture(32, BODY_ROWS * MOST_BODIES, { format: FLOATS, data: rows });
  const sloshes = new Uint8Array(4 * JUICE.wide * JUICE.high), belly = gpu.texture(JUICE.wide, JUICE.high, { format: BYTES, data: sloshes, filter: "linear" });
  const shared: Uniforms = { ...uniforms, uBehind: { value: behind.texture }, uGlow: { value: glow.texture }, uRays: { value: rays.texture }, uNet: { value: net.texture }, uKind: { value: [1, 2, 0] }, uHeart: { value: [0, 0, 1, 0] }, uBodies: { value: bodies }, uJuice: { value: belly }, uBubbles: { value: new Float32Array(4 * JUICE.bubbles) }, uUp: { value: [0, 1] }, uBody: { value: 0 }, uOwn: { value: [1, 1, 1] } };
  const text = (own: string, ...defines: string[]): string => `${defines.map((name) => `#define ${name}\n`).join("")}${common}\n${own}`, over = { over: true, side: "both" } as const;
  const whole = (own: string, more: { over?: boolean; adds?: boolean } = {}, ...defines: string[]) => gpu.pass({ vertex: text(full), fragment: text(own, ...defines), uniforms: shared, ...more });
  const netPass = whole(netFragment, {}, "TILE"), water = whole(seaFragment), ground = whole(seaFragment, { over: true }, "NEAR"), show = whole(showFragment, {}, "SHOWN"), raysPass = whole(raysFragment), lay = whole(layFragment, { adds: true });
  const near = gpu.pass({ vertex: text(creatureVertex), fragment: text(creatureFragment, "SHOWN"), uniforms: shared, ...over }), distant = gpu.pass({ vertex: text(creatureVertex, "FAR"), fragment: text(creatureFragment, "FAR"), uniforms: shared, ...over });
  const solved = gpu.pass({ vertex: text(`${bodied}\n${solvedVertex}`), fragment: text(`${cracks}\n${juiceIn}\n${creatureFragment}`, "SHOWN", "SOLVED"), uniforms: shared, ...over });
  const glowPass = gpu.pass({ vertex: text(glowVertex), fragment: text(glowFragment), uniforms: shared, adds: true, side: "both" });
  const heartPass = gpu.pass({ vertex: text(glowVertex), fragment: text(glowFragment), uniforms: shared, ...over });
  const many = new Map<LookId, Many>(), patches = new Many();
  patches.mesh.send("position", Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3).send("index", Uint32Array.of(0, 1, 2, 0, 2, 3), 1);
  const manyOf = (kind: LookId): Many => {
    let one = many.get(kind);
    if (!one) {
      const { position, normal, paint, finish, loose, index } = shapeOf(kind);
      many.set(kind, (one = new Many()));
      one.mesh.send("position", position, 3).send("normal", normal, 3).send("paint", paint, 4).send("finish", finish, 4).send("place", loose, 2).send("index", index, 1);
    }
    return one;
  };
  /** The light of what fits swells and sinks softly, for eyes that do not tell gold from grey. */
  const breath = (seed: number): number => 0.84 + 0.16 * Math.sin((1.7 + 0.5 * seed) * (shared["uTime"]!.value as number) + 6.283 * seed);
  /** Those of a kind that follow each other go in one go, but for those that are solved. */
  function draw(all: readonly Drawn[], pass: typeof near): void {
    for (let i = 0; i < all.length; ) {
      const { kind, row, own } = all[i]!, { tall, shows, isWavy = false, heart: place } = kindOf(kind), isMe = kind === "you", [hx, hy, size] = place ?? [0, 0, 1], some = manyOf(kind);
      some.count = 0;
      do {
        const { x, y, width, heading, tumbled = 0, roll, bend, beat, dye, gold, cold, tail, far, seed = 0.5, heart = place && cold > 0 ? mixed(DARK, VIOLET, 0.34 * cold) : DARK } = all[i]!;
        const side = seed <= 1 && Math.cos(heading) < 0 ? -1 : 1, up = (side < 0 ? Math.PI - heading : heading) + side * tumbled;
        some.add({ place: [x, y, width, roll], way: [Math.cos(up), Math.sin(up), bend * side, beat], look: [gold > 0 ? gold * breath(seed) : gold, cold, tail * breath(seed), far], dye: [...dye, isWavy ? 2 : isMe ? 1 : 0], heart: [...heart, seed] });
      } while (++i < all.length && row === undefined && all[i]!.kind === kind && all[i]!.row === undefined);
      shared["uKind"]!.value = [1 / tall, 2 / tall, shows], shared["uHeart"]!.value = [hx / tall, hy / tall, size / tall, 0];
      if (row !== undefined) shared["uBody"]!.value = row, shared["uOwn"]!.value = own ?? DARK;
      gpu.copies(row === undefined ? pass : solved, some.send(), some.count);
    }
  }
  /** What each one throws into the water around it, and on what is near. What fits is a lamp, what is large takes light away. */
  const around = (all: readonly Drawn[], pixel: number): Patch[] => all.flatMap(({ kind, x, y, width, heading, gold, cold, tail, dye, heart, seed = 0.5 }) => {
    if (seed > 1) return [];
    const { tall } = kindOf(kind), long = width / tall, out: Patch[] = [], more = Math.max(0.62 * width, 9 * pixel), own = dye.map((v) => v ** 2.2) as unknown as Colour, at = { x, y, way: heading };
    if (cold > 0) out.push({ ...at, wide: 1.6 * long, high: 1.5 * width, light: VIOLET, much: 0.10 * cold, takes: 0.55 * cold });
    if (gold > 0) out.push({ ...at, wide: long + 1.7 * more, high: 0.5 * width + 2.0 * more, light: mixed(GOLD, own, 0.12), much: 1.05 * gold * breath(seed), takes: 0.5 * gold });
    if (heart) out.push({ ...at, wide: 1.7 * long, high: 1.7 * width, light: AURA, much: 0.42 });
    if (tail > 0) out.push({ x: x - 0.80 * long * Math.cos(heading), y: y - 0.80 * long * Math.sin(heading), way: heading, wide: 0.80 * long, high: 1.2 * width, light: GOLD, much: 1.25 * tail * breath(seed), takes: 0.5 * tail });
    return out;
  });
  function drawGlow(all: readonly Patch[]): void {
    gpu.into(glow), (patches.count = 0);
    for (const { x, y, wide, high, way, much, light, takes = 0 } of all) patches.add({ place: [x, y, wide, high], way: [Math.cos(way), Math.sin(way), much, takes], look: NOTHING, dye: [...light, 0], heart: NOTHING });
    gpu.copies(glowPass, patches.send(), patches.count);
  }
  function drawHeart({ x, y, size, much }: Glow): void {
    patches.count = 0, patches.add({ place: [x, y, size, size], way: [1, 0, much * (0.92 + 0.08 * Math.sin(1.9 * (shared["uTime"]!.value as number))), 0.86 * much], look: NOTHING, dye: [1.0, 0.42, 0.26, 0], heart: NOTHING });
    gpu.copies(heartPass, patches.send(), 1);
  }
  return {
    /** What a pass has to be told that draws among all this. */
    shared,
    resize(width: number, height: number): void { for (const [target, part] of [[behind, 2], [rays, height > 1400 ? 4 : 2], [glow, 8]] as const) gpu.resize(target, Math.ceil(width / part), Math.ceil(height / part)); },
    /** `now` is what the solver tells of the bodies. `weed` draws what stands behind all creatures or before them, and `juice` what floats before them. */
    draw({ far, stones, all, heart }: Shown, pixel: number, now?: Pick<Bodies, "rows" | "juice">, weed?: (isBefore: boolean) => void, juice?: () => void): void {
      if (now) rows.set(now.rows), gpu.refill(bodies), sloshes.set(now.juice.map), gpu.refill(belly), (shared["uBubbles"]!.value = now.juice.bubbles), (shared["uUp"]!.value = now.juice.up);
      gpu.into(net, { keep: true }), gpu.draw(netPass, 3), drawGlow(around(all, pixel));
      gpu.into(behind, { keep: true }), gpu.draw(water, 3), draw(far, distant), gpu.draw(ground, 3);
      gpu.into(rays, { keep: true }), gpu.draw(raysPass, 3);
      gpu.into(null, { keep: true }), gpu.draw(show, 3), weed?.(false), draw(stones, near), draw(all, near), heart && drawHeart(heart), weed?.(true), juice?.(), gpu.draw(lay, 3);
    },
  };
}
