import { guarded } from "../guard.ts";
import bodied from "../body/bodied.glsl?raw";
import cracks from "../body/cracks.glsl?raw";
import mouth from "../body/mouth.glsl?raw";
import belly from "../body/juice.glsl?raw";
import { JUICE } from "../body/juice.ts";
import { clamp, mix, smooth } from "../core.ts";
import { BODY_ROWS, MOST_BODIES } from "../body/rows.ts";
import type { Bodies, Colour } from "../contract.ts";
import { BYTES, FLOATS, HALVES, Mesh, type Gpu, type Uniforms } from "../picture/gl.ts";
import common from "./shaders/common.glsl?raw";
import creatureFragment from "./shaders/creature.frag.glsl?raw";
import creatureVertex from "./shaders/creature.vert.glsl?raw";
import full from "./shaders/full.vert.glsl?raw";
import glowFragment from "./shaders/glow.frag.glsl?raw";
import glowVertex from "./shaders/glow.vert.glsl?raw";
import burstFragment from "./shaders/burst.frag.glsl?raw";
import layFragment from "./shaders/lay.frag.glsl?raw";
import netFragment from "./shaders/net.frag.glsl?raw";
import raysFragment from "./shaders/rays.frag.glsl?raw";
import seaFragment from "./shaders/sea.frag.glsl?raw";
import showFragment from "./shaders/show.frag.glsl?raw";
import splatFragment from "./shaders/splat.frag.glsl?raw";
import splatVertex from "./shaders/splat.vert.glsl?raw";
import weedFragment from "./shaders/weed.frag.glsl?raw";
import wetFragment from "./shaders/wet.frag.glsl?raw";
import swims from "./shaders/swims.glsl?raw";
import solvedVertex from "./shaders/solved.vert.glsl?raw";
import { createSelf, type Self } from "./self.ts";
import { armedOf, arms as makesArms, isMade, kindOf, lookOf, LOOKS, shapeOf, type LookId } from "./shapes.ts";

/** The one sign of the game, the same in all seas. `gold`: 1 it fits, -1 it is about as large as you. `cold`: it is larger. `tail`: only that is gold. */
export interface Sign { readonly gold: number; readonly cold: number; readonly tail: number }
export const SIGNS = { food: { gold: 1, cold: 0, tail: 0 }, /** A toy has its own colour, and no light. */ even: { gold: -0.3, cold: 0, tail: 0 }, /** Once feared, now to be had from behind: its own colour again, and only its tail glows. */ former: { gold: 0, cold: 0.3, tail: 1 }, large: { gold: 0, cold: 1, tail: 0 }, sock: { gold: 0, cold: 1, tail: 1 }, none: { gold: 0, cold: 0, tail: 0 } } as const satisfies Record<string, Sign>;

/** One creature as it is drawn. Places are beside the middle of the view. */
export interface Drawn extends Sign {
  readonly kind: LookId;
  readonly x: number; readonly y: number; readonly width: number;
  readonly heading: number; /** How far the current has turned it over, the way in which its nose goes up. */ readonly tumbled?: number; readonly roll: number; readonly bend: number; readonly beat: number;
  readonly dye: Colour;
  /** How large its eyes have got, 0 to 1, as it is about to be eaten. */
  readonly startled?: number;
  /** How far a hunter has made itself large, 0 to 1. */
  readonly open?: number;
  /** How bright the light on its rod is, 0 to 1 and more. */
  readonly lit?: number;
  /** How far that rod is bowed aside, and below -1 how much darker than others whoever holds it is. */
  readonly bow?: readonly [x: number, y: number, shy: number];
  /** The lips through which it goes: fourteen numbers, uGate, uGateHow, uRoom and uEnds of solved.vert.glsl. */
  readonly gate?: readonly number[];
  /** What form of yourself, if it is you. */
  readonly self?: Self;
  /** The light in its middle. */
  readonly heart?: Colour;
  /** Its own small differences, 0 to 1. What stands on the ground has -1, and a meal 2 more. That has no eyes, and `bend` says how round it is. */
  readonly seed?: number;
  /** How far away it is, 0 to 1: that much of it is water. Of all that are near: how much taller it is just now, as it trembles. */
  readonly far: number;
  /** The solver has bent it: its rows, and the juice that is its own there. */
  readonly row?: number;
  readonly own?: Colour;
  /** How far it is that, 0 to 1: whom the solver has just taken or leaves is in between. */
  readonly shows?: number;
  /** Where its spine is then: places beside the middle of the view, x and y, near its nose, in its middle and near its tail. */
  readonly spine?: readonly number[];
  /** How many arms it still has, if it has lost any. */
  readonly arms?: number;
  /** Only the near half of its lips, 1, or only its eyes, 2. */
  readonly part?: 1 | 2;
  /** Its nose is nearer to whoever looks than its tail. */
  readonly isTurned?: boolean;
}
/** Light around a creature, and how much light it takes there. */
export interface Patch { readonly x: number; readonly y: number; readonly wide: number; readonly high: number; readonly way: number; readonly light: Colour; readonly much: number; readonly takes?: number }

/** The juice of a lantern that is none. */
const LURE: Colour = [1, 0.93, 0.80];
const PARTS = ["place", "way", "look", "dye", "heart"] as const, NAMES = { place: "eachPlace", way: "eachWay", look: "eachLook", dye: "eachDye", heart: "eachHeart" } as const;
type Part = (typeof PARTS)[number];
/** Many of one shape, whose own numbers are sent for each picture. */
class Many {
  /** Which shape of you it was sent last. */
  told = -1; made = -1;
  readonly mesh = new Mesh();
  count = 0;
  /** For somebody who looks the other way: the same points in another order. */
  constructor(other?: Many) { if (other) this.mesh.shares(other.mesh); }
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

const GOLD: Colour = [1.0, 0.66, 0.20], VIOLET: Colour = [0.46, 0.10, 1.0], DARK: Colour = [0, 0, 0], AURA: Colour = [1, 0.90, 0.78], COOL: Colour = [0.30, 0.62, 1.0], NOTHING = [0, 0, 0, 0] as const, /** So high above its middle a rod begins (src/looks/deep/angler.ts). */ ROD = 0.52, NO_ARMS = [0, 0, 0] as const, NO_ROLL = [0, 0] as const, NIGHT = [3.3, 4.6, 2.1] as const;
const mixed = (a: Colour, b: Colour, part: number): Colour => a.map((v, i) => v + (b[i]! - v) * part) as unknown as Colour;

/** What is drawn, one after the other as it is given. */
export interface Shown {
  /** Far away between the hills. */
  readonly far: readonly Drawn[];
  /** What stands on the ground and does not bend. */
  readonly stones: readonly Drawn[];
  /** Whoever is at home behind the stones. */
  readonly under?: readonly Drawn[];
  readonly all: readonly Drawn[];
  /** You, what is in you, and whoever has you: before the juice in the water, so that one never loses you. */
  readonly self?: readonly Drawn[];
  /** Thick juice in the water: `place` and `dye` have four numbers for each of `count` spots, see splat.vert.glsl. */
  readonly clouds?: { readonly count: number; readonly place: Float32Array; readonly dye: Float32Array } | undefined;
  /** Lights of a moment, and how far time stands still just now, 0 to 1. */
  /** In a dark sea: how dark it is, and what glows. */
  readonly dark?: { readonly much: number; readonly lamps: readonly Patch[]; readonly at: (x: number, y: number) => number };
  readonly flashes?: { readonly patches: readonly Patch[]; readonly still: number };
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
export function createLooks(gpu: Gpu, uniforms: Uniforms, start: readonly string[] = LOOKS, /** For a bench, which has no solver: you are drawn like all others. */ isBench = false) {
  const linear = { format: HALVES, filter: "linear" } as const, behind = gpu.target(4, 4, { ...linear, samples: 4 }), glow = gpu.target(4, 4, linear), lamps = gpu.target(4, 4, linear), rays = gpu.target(4, 4, linear), net = gpu.target(512, 512, { ...linear, repeats: true }), thick = gpu.target(4, 4, linear), wet = gpu.target(4, 4, { format: BYTES, filter: "linear" });
  const rows = new Float32Array(4 * 32 * BODY_ROWS * MOST_BODIES), bodies = gpu.texture(32, BODY_ROWS * MOST_BODIES, { format: FLOATS, data: rows });
  const inBelly = new Uint8Array(4 * JUICE.wide * JUICE.high), sloshes = gpu.texture(JUICE.wide, JUICE.high, { format: BYTES, data: inBelly, filter: "linear" });
  const shared: Uniforms = { ...uniforms, uBehind: { value: behind.texture }, uGlow: { value: glow.texture }, uLamps: { value: lamps.texture }, uDark: { value: 0 }, uGate: { value: NOTHING }, uGateHow: { value: NOTHING }, uRoom: { value: NOTHING }, uEnds: { value: [0, 0] }, uRays: { value: rays.texture }, uNet: { value: net.texture }, uKeeps: { value: [0, 0, 0, 0] }, uKind: { value: [1, 2, 0] }, uArms: { value: [0, 0, 0] }, uFans: { value: 0 }, uRolls: { value: [0, 0] }, uNight: { value: NIGHT }, uHeart: { value: [0, 0, 1, 0] }, uBodies: { value: bodies }, uBody: { value: 0 }, uShows: { value: 1 }, uLips: { value: [0, 0, 0, 0] }, uShimmer: { value: [0, 0, 0, 0] }, uTraits: { value: [0, 0, 0, 0] }, uOwnFins: { value: 0 }, uChange: { value: [0, 0] }, uTide: { value: [1, 1, 1] }, uGift: { value: [1, 1, 1] }, uOwn: { value: [1, 1, 1] }, uJuice: { value: thick.texture }, uWet: { value: wet.texture }, uStill: { value: 0 }, uMyRim: { value: 0 }, uPart: { value: 0 }, uBelly: { value: sloshes }, uBubbles: { value: new Float32Array(4 * JUICE.bubbles) }, uUp: { value: [0, 1] }, uFresh: { value: 0 }, uFront: { value: [0, 0] } };
  const text = (own: string, ...defines: string[]): string => `${defines.map((name) => `#define ${name}\n`).join("")}${common}\n${own}`, over = { over: true, side: "both" } as const;
  // The chip takes longest for these, so they are asked for first.
  const solved = gpu.pass({ vertex: text(`${bodied}\n${swims}\n${mouth}\n${solvedVertex}`), fragment: text(`${cracks}\n${belly}\n${creatureFragment}`, "SHOWN", "SOLVED"), uniforms: shared, ...over });
  const near = gpu.pass({ vertex: text(`${swims}\n${creatureVertex}`), fragment: isBench ? text(`${belly}\n${creatureFragment}`, "SHOWN", "MINE") : text(creatureFragment, "SHOWN"), uniforms: shared, ...over }), distant = gpu.pass({ vertex: text(`${swims}\n${creatureVertex}`, "FAR"), fragment: text(creatureFragment, "FAR"), uniforms: shared, ...over });
  const whole = (own: string, more: { over?: boolean; adds?: boolean } = {}, ...defines: string[]) => gpu.pass({ vertex: text(full), fragment: text(own, ...defines), uniforms: shared, ...more });
  const netPass = whole(netFragment, {}, "TILE"), water = whole(seaFragment), ground = whole(seaFragment, { over: true }, "NEAR"), show = whole(showFragment, {}, "SHOWN"), raysPass = whole(raysFragment), lay = whole(layFragment, { adds: true });
  const glowPass = gpu.pass({ vertex: text(glowVertex), fragment: text(glowFragment), uniforms: shared, adds: true, side: "both" });
  const splats = new Mesh(), splatPass = gpu.pass({ vertex: text(splatVertex), fragment: text(splatFragment), uniforms: shared, adds: true, side: "both" }), burstPass = whole(burstFragment, {}, "SHOWN"), wetPass = whole(wetFragment, { over: true });
  const many = new Map<string, Many>(), patches = new Many();
  patches.mesh.send("position", Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3).send("index", Uint32Array.of(0, 1, 2, 0, 2, 3), 1);
  const manyOf = (kind: LookId, isTurned: boolean, arms = -1): Many => {
    const name = `${kind}${arms < 0 ? "" : ` with ${arms}`}${isTurned ? " turned" : ""}`;
    let one = many.get(name);
    if (!one) {
      const { position, normal, paint, finish, loose, index, turned } = arms < 0 ? shapeOf(kind) : armedOf(kind, arms), corners = isTurned ? turned : index;
      if (isTurned) one = new Many(manyOf(kind, false, arms));
      else (one = new Many()), one.mesh.send("position", position, 3).send("normal", normal, 3).send("paint", paint, 4).send("finish", finish, 4).send("place", loose, 2);
      many.set(name, one), one.mesh.send("index", position.length < 3 * 65536 ? Uint16Array.from(corners) : corners, 1);
    }
    return one;
  };
  const mine = createSelf();
  /** Your own shape is another one every now and then: only what is new of it goes to the chip. */
  function selfOf(self: Self, isTurned: boolean): Many {
    const { skin: { position, normal, paint, finish, loose, index, turned }, made, moved, isDyed } = mine.shape(self), name = isTurned ? "self turned" : "self", one = many.get(name) ?? new Many();
    many.set(name, one);
    if (one.made !== made) one.mesh.send("paint", paint, 4).send("finish", finish, 4).send("index", isTurned ? turned : index, 1), (one.made = made);
    if (one.told !== moved) one.mesh.send("position", position, 3).send("normal", normal, 3).send("place", loose, 2), isDyed && one.mesh.send("paint", paint, 4), (one.told = moved);
    return one;
  }
  /** In a sea of warm colours your light is cool and your rim dark, or you would be lost in it. Where all is pale the rim is dark too. */
  const isWarm = (): boolean => { const [red = 0, , blue = 0] = shared["uMiddle"]!.value as readonly number[]; return red > blue; }, isPale = (): boolean => { const [red = 0, green = 0, blue = 0] = shared["uMiddle"]!.value as readonly number[]; return 0.21 * red + 0.72 * green + 0.07 * blue > 0.58; };
  /** How pale the water is at a height beside the middle of the view, 0 to 1: as waterAt in common.glsl. */
  const paleAt = (y: number): number => {
    const of = (name: string): readonly number[] => shared[name]!.value as readonly number[], [, middle = 0, , tall = 1] = of("uView"), high = shared["uTall"]!.value as number, t = 0.42 * clamp((middle + y) / high) + 0.58 * clamp(0.5 + y / tall), bright = (name: string): number => { const [red = 0, green = 0, blue = 0] = of(name); return 0.21 * red + 0.72 * green + 0.07 * blue; };
    // Under the surface the light of the waves comes to it.
    return smooth(0.20, 0.44, 0.30 * Math.exp(-0.7 * Math.max(0, high - middle - y)) + mix(mix(bright("uLow"), bright("uMiddle"), smooth(0, 0.40, t)), bright("uHigh"), smooth(0.28, 0.80, t)));
  };
  /** The light of what fits swells and sinks softly, for eyes that do not tell gold from grey. */
  const breath = (seed: number): number => 0.84 + 0.16 * Math.sin((1.7 + 0.5 * seed) * (shared["uTime"]!.value as number) + 6.283 * seed);
  /** Those of a kind that follow each other go in one go, but for those that are solved. */
  function next(all: readonly Drawn[], i: number, pass: typeof near): number {
    const { kind, row, own, shows: fades = 1, part = 0 } = all[i]!, { tall: usual, shows, isWavy = false, arms = NO_ARMS, rolls = NO_ROLL, limbs, spreads = 0, fans = -spreads, heart: place, keeps: whole = 0, hides = false, light = VIOLET, night = NIGHT } = kindOf(kind), self = all[i]!.self, lit = self && mine.lit(self), tall = lit?.tall ?? usual, isMe = kind === "you", [hx, hy, size] = place ?? [0, 0, 1], left = limbs && all[i]!.arms !== undefined && all[i]!.arms! < limbs[0] ? all[i]!.arms! : -1, brighter = left < 0 ? 1 : 1 + 0.32 * (limbs![0] - left), some = left >= 0 ? manyOf(kind, all[i]!.isTurned ?? false, left) : self ? selfOf(self, all[i]!.isTurned ?? false) : manyOf(kind, all[i]!.isTurned ?? false), { lips } = shapeOf(kind);
    // Whoever hides behind its colour drops that as it opens.
    const keeps = hides ? whole * Math.max(0, 1 - 1.4 * (all[i]!.open ?? 0)) : whole;
    some.count = 0;
    do {
      const { x, y, width, heading, tumbled = 0, roll, bend, beat, dye, startled = 0, gold, cold, tail, far, seed = 0.5, heart = place && cold > 0 ? mixed(DARK, light.map((v) => v * brighter) as unknown as Colour, (keeps ? 1 : 0.34) * cold) : DARK } = all[i]!;
      const side = seed <= 1 && Math.cos(heading) < 0 ? -1 : 1, up = (side < 0 ? Math.PI - heading : heading) + tumbled;
      some.add({ place: [x, y, width, roll], way: [Math.cos(up), Math.sin(up), seed <= 1 ? bend * roll : bend, beat], look: [gold > 0 ? gold * breath(seed) : gold, cold, tail * breath(seed), far], dye: [...(lit?.skin ?? dye), isWavy ? 2 + 0.4 * startled : isMe ? 1 : 0.4 * startled], heart: [...heart, seed] });
    } while (++i < all.length && row === undefined && !self && all[i]!.kind === kind && all[i]!.row === undefined);
    shared["uShimmer"]!.value = lit?.shimmer ?? NOTHING, shared["uTraits"]!.value = lit?.traits ?? NOTHING, shared["uOwnFins"]!.value = lit?.shines ?? 0, shared["uChange"]!.value = self?.part ? [self.part, 1] : [self?.rises ?? 0, 0.6], shared["uGift"]!.value = lit?.gift ?? DARK, shared["uTide"]!.value = self?.part && self.tide ? self.tide : (lit?.shimmer ?? NOTHING).slice(0, 3).map((v) => v * v);
    shared["uArms"]!.value = arms, shared["uFans"]!.value = fans, shared["uRolls"]!.value = [rolls[0] / tall, rolls[1]], shared["uNight"]!.value = night, shared["uKeeps"]!.value = keeps ? [...light, keeps] : [0, 0, 0, 0], shared["uKind"]!.value = [1 / tall, 2 / tall, shows], shared["uHeart"]!.value = [hx / tall, hy / tall, size / tall, 0], shared["uLips"]!.value = lips ? [...lips, 1] : [0, 0, 0, 0];
    if (row !== undefined) shared["uPart"]!.value = part, shared["uGate"]!.value = all[i - 1]!.gate?.slice(0, 4) ?? NOTHING, shared["uGateHow"]!.value = all[i - 1]!.gate?.slice(4, 8) ?? NOTHING, shared["uRoom"]!.value = all[i - 1]!.gate?.slice(8, 12) ?? (all[i - 1]!.bow ? [...all[i - 1]!.bow!, ROD] : NOTHING), shared["uEnds"]!.value = all[i - 1]!.gate?.slice(12) ?? [0, 0], shared["uBody"]!.value = row, shared["uShows"]!.value = fades, shared["uOwn"]!.value = own ?? DARK;
    gpu.copies(row === undefined ? pass : solved, some.send(), some.count);
    return i;
  }
  function draw(all: readonly Drawn[], pass: typeof near): void {
    // Whoever cannot be drawn is not there, and all others are.
    for (let i = 0; i < all.length; ) i = guarded(`drawing ${all[i]!.kind}`, () => next(all, i, pass), i + 1);
  }
  /** Whoever carries a light before it (`Kind.lure`): that is drawn as the lantern that it looks like, exactly as those are that swim about, and nobody can tell one from the other. */
  const withLures = (all: readonly Drawn[]): readonly Drawn[] => !all.some(({ kind, seed = 0.5 }) => kindOf(kind).lure && seed <= 1) ? all : all.flatMap((one) => {
    const { lure, tall } = kindOf(one.kind), { seed = 0.5, width, row, heading, roll } = one;
    if (!lure || seed > 1 || seed < 0 || one.part || !isMade("lantern") || (one.lit ?? 1) < 0.04) return [one];
    const [lx, ly, size] = lure.map((v) => v / tall) as [number, number, number], swings = 0.05 * width * Math.sin(1.7 * (shared["uTime"]!.value as number) + 6.28 * seed);
    let { x, y } = one;
    if (row === undefined) { const sin = Math.sin(heading), cos = Math.sqrt(1 - sin * sin); x += roll * width * (lx * cos - ly * sin), y += width * (lx * sin + ly * cos); }
    else {
      // Where the end of its rod is: that hangs on the spine as a fin does, and sways as one (src/body/bodied.glsl).
      const at = (line: number, i: number, k: number): number => rows[4 * (32 * (BODY_ROWS * row + line) + i) + k]!, long = at(3, 0, 1), nose = at(3, 1, 1), i = Math.max(0, Math.min(31, Math.round((31 * (nose - lx + 0.20 * at(3, 0, 3))) / long))), wide = at(0, i, 3);
      x = at(0, i, 0) + wide * ly * at(1, i, 0), y = at(0, i, 1) + wide * ly * at(1, i, 1);
    }
    const { row: _, own: _own, spine: _spine, shows: _shows, heart: _heart, ...plain } = one;
    return [one, { ...plain, kind: "lantern", x: x + (one.bow?.[0] ?? 0), y: y + swings + (one.bow?.[1] ?? 0), width: size * width * Math.min(1.12, 0.4 + 0.6 * (one.lit ?? 1)), bend: 0, startled: 0, far: 0, dye: LURE, ...SIGNS.food }];
  });
  /** What each one throws into the water around it, and on what is near. What fits is a lamp, what is large takes light away. */
  const lightOf = (pixel: number, { kind, x, y, width, heading: asked, roll, gold, cold, tail, dye, heart, spine, part, gate, seed = 0.5 }: Drawn): Patch[] => {
    // On the way through somebody's lips you are drawn twice, and have one light all the same.
    if (gate?.[7] === 1 || seed > 1 || part) return [];
    // As it turns round its light turns with it, through level, and does not jump over to the other side.
    const sin = Math.sin(asked), heading = Math.asin(sin) * roll, tailX = roll * Math.sqrt(1 - sin * sin), { tall } = kindOf(kind), long = width / tall, out: Patch[] = [], more = Math.max(0.62 * width, 9 * pixel), own = dye.map((v) => v ** 2.2) as unknown as Colour, at = { x, y, way: heading };
    if (cold > 0) out.push({ ...at, wide: 1.6 * long, high: 1.5 * width, light: VIOLET, much: 0.10 * cold, takes: 0.55 * cold });
    // Somebody long who bends has its light where it lies.
    if (gold > 0 && spine && long > 2.2 * width) for (let i = 0; i < 6; i += 2) out.push({ x: spine[i]!, y: spine[i + 1]!, way: 0, wide: 0.42 * long + 1.5 * more, high: 0.42 * long + 1.5 * more, light: mixed(GOLD, own, 0.12), much: 0.62 * gold * breath(seed), takes: 0.28 * gold });
    else if (gold > 0) out.push({ ...at, wide: long + 1.7 * more, high: 0.5 * width + 2.0 * more, light: mixed(GOLD, own, 0.12), much: 1.05 * gold * breath(seed), takes: 0.5 * gold });
    // In dark water it is light around you, and in pale water a soft shade: white on white one would lose you.
    if (heart) { const pale = paleAt(y); out.push({ ...at, wide: 1.7 * long, high: 1.7 * width, light: isWarm() ? COOL : AURA, much: (isWarm() ? 0.34 : 0.42) * (1 - 0.92 * pale), takes: Math.max(isWarm() ? 0.42 : 0, 0.50 * pale) }); }
    // An arm is bitten at its tip.
    if (tail < 0) out.push({ x: spine ? spine[0]! : x + 0.78 * long * tailX, y: spine ? spine[1]! : y + 0.78 * long * sin, way: heading, wide: 1.5 * width, high: 1.3 * width, light: GOLD, much: -1.25 * tail * breath(seed), takes: -0.5 * tail });
    if (tail > 0) out.push({ x: spine ? spine[4]! : x - 0.80 * long * tailX, y: spine ? spine[5]! : y - 0.80 * long * sin, way: spine ? Math.atan2(spine[3]! - spine[5]!, spine[2]! - spine[4]!) : heading, wide: Math.min(0.80 * long, 1.7 * width), high: 1.2 * width, light: GOLD, much: 1.25 * tail * breath(seed), takes: 0.5 * tail });
    return out;
  };
  const around = (all: readonly Drawn[], pixel: number): Patch[] => all.flatMap((one) => guarded(`the light of ${one.kind}`, () => lightOf(pixel, one), []));
  /** Juice in the water throws its colours on all that is near. Every sixth spot of it will do. */
  /** Where juice is in the picture, from 0 to 1, with room for how far its skin rolls aside (burst.frag.glsl). */
  const boxOf = ({ count, place }: NonNullable<Shown["clouds"]>): [number, number, number, number] => {
    const [toX, toY] = shared["uSea"]!.value as [number, number], room = 0.7 * (shared["uDrift"]!.value as number[])[1]!;
    let left = Infinity, low = Infinity, right = -Infinity, high = -Infinity;
    for (let i = 0; i < 4 * count; i += 4) { const x = place[i]!, y = place[i + 1]!, r = place[i + 2]! + room; (left = Math.min(left, x - r)), (right = Math.max(right, x + r)), (low = Math.min(low, y - r)), (high = Math.max(high, y + r)); }
    return [0.5 + 0.5 * toX * left, 0.5 + 0.5 * toY * low, 0.5 + 0.5 * toX * right, 0.5 + 0.5 * toY * high];
  };
  const shines = ({ count, place, dye }: NonNullable<Shown["clouds"]>): Patch[] => Array.from({ length: Math.ceil(count / 6) }, (_, n) => {
    const i = 24 * n, size = 3.4 * place[i + 2]!;
    return { x: place[i]!, y: place[i + 1]!, wide: size, high: size, way: 0, light: [dye[i]! ** 2.2, dye[i + 1]! ** 2.2, dye[i + 2]! ** 2.2], much: 0.13 * dye[i + 3]! };
  });
  function drawGlow(all: readonly Patch[], to = glow): void {
    gpu.into(to), (patches.count = 0);
    for (const { x, y, wide, high, way, much, light, takes = 0 } of all) patches.add({ place: [x, y, wide, high], way: [Math.cos(way), Math.sin(way), much, takes], look: NOTHING, dye: [...light, 0], heart: NOTHING });
    gpu.copies(glowPass, patches.send(), patches.count);
  }
  /** One of each kind, far beside the picture, with every shader that may ever draw it: the chip too makes much only for the first one. */
  const unseen = (kind: LookId): Drawn => ({ kind, x: 1e4, y: 0, width: 1, heading: 0, roll: 1, bend: 0, beat: 0, dye: DARK, far: 0, ...SIGNS.none });
  type Pass = typeof near;
  const first = (kind: string): (readonly [Pass, () => void])[] => [[near, () => { gpu.into(null, { keep: true }), draw([unseen(lookOf(kind))], near); }], [distant, () => { gpu.into(behind, { keep: true }), draw([unseen(lookOf(kind))], distant); }]];
  /** All that is needed once: each shape, and each shader with where it draws to. The chip has to work on each shader once more then, so the longest comes first as soon as it can. */
  const firsts: (readonly [Pass, () => void])[] = [
    [solved, () => { gpu.into(null, { keep: true }), draw([{ ...unseen("you"), row: 0 }], near); }], ...start.flatMap(first),
    ...([[net, netPass], [behind, water], [behind, ground], [rays, raysPass], [wet, burstPass], [null, show], [null, wetPass], [null, lay]] as const).map(([to, pass]) => [pass, () => { gpu.into(to, { keep: true }), gpu.draw(pass, 3); }] as const),
    [glowPass, () => drawGlow([{ x: 1e4, y: 0, wide: 1, high: 1, way: 0, light: DARK, much: 0 }])],
    [splatPass, () => { gpu.into(thick), splats.send("eachPlace", Float32Array.of(1e4, 0, 1, 0), 4).send("eachDye", new Float32Array(4), 4), gpu.strips(splatPass, splats, 4, 1); }],
  ], all = firsts.length;
  return {
    /** Makes one more of what is needed once, if there is one whose shader is there already. */
    prepare(): boolean {
      const at = firsts.findIndex(([pass]) => gpu.isCompiled(pass));
      if (at >= 0) firsts.splice(at, 1)[0]![1]();
      return at >= 0;
    },
    /** How much of that is done, up to 1. */
    get made(): number { return 1 - firsts.length / all; },
    /** Somebody who has come later (`bring` in shapes.ts): the chip gets its shape before anyone sees it, one part of it each time. True when it has all. */
    meets(kind: string): boolean {
      const id = lookOf(kind);
      const has = (left: number): boolean => [false, true].every((isTurned) => gpu.fills(manyOf(id, isTurned, left).mesh)), { limbs = [0] } = kindOf(id);
      // Also as it is when it has lost some of its arms.
      if (!has(-1) || !Array.from({ length: limbs[0] }, (_, left) => left).every((left) => makesArms(id, left, 1) && has(left))) return false;
      for (const [, draws] of first(kind)) draws();
      return true;
    },
    /** What a pass has to be told that draws among all this. */
    shared,
    resize(width: number, height: number): void { for (const [target, part] of [[behind, 2], [rays, height > 1400 ? 4 : 2], [glow, 8], [lamps, 8], [thick, 4], [wet, 2]] as const) gpu.resize(target, Math.ceil(width / part), Math.ceil(height / part)); },
    /** `now` is what the solver tells of the bodies. `weed` draws what stands behind all creatures or before them, and `floats` what floats before them. */
    draw({ far, under = [], stones, all: those, self = [], clouds, flashes, dark }: Shown, pixel: number, now?: Pick<Bodies, "rows" | "juice">, weed?: (isBefore: boolean) => void, floats?: () => void): void {
      if (now) rows.set(now.rows), gpu.refill(bodies), inBelly.set(now.juice.map), gpu.refill(sloshes), shared["uBubbles"]!.value = now.juice.bubbles, shared["uUp"]!.value = now.juice.up, shared["uFresh"]!.value = now.juice.fresh, shared["uFront"]!.value = now.juice.front;
      const all = withLures(those);
      shared["uStill"]!.value = flashes?.still ?? 0, shared["uMyRim"]!.value = isWarm() ? 1 : isPale() ? 0.8 : 0;
      gpu.into(thick);
      if (clouds?.count) splats.send("eachPlace", clouds.place, 4, 4 * clouds.count).send("eachDye", clouds.dye, 4, 4 * clouds.count), gpu.strips(splatPass, splats, 4, clouds.count);
      shared["uDark"]!.value = dark?.much ?? 0;
      if (dark) drawGlow(dark.lamps, lamps);
      // The light around what fits is only a glimmer there, as long as no lamp is near. Between a dark sea and a light one it goes over from the one into the other.
      const dims = Math.min(1, (dark?.much ?? 0) / 0.6), dimmed = (some: readonly Patch[]): readonly Patch[] => (dark ? some.map((one) => ({ ...one, much: one.much * mix(1, 0.18 + 0.20 * dark.at(one.x, one.y), dims), takes: (1 - 0.5 * dims) * (one.takes ?? 0) })) : some);
      gpu.into(net, { keep: true }), gpu.draw(netPass, 3), drawGlow([...dimmed(around(under, pixel)), ...dimmed(around(all, pixel)), ...around(self, pixel), ...(clouds ? shines(clouds) : []), ...(flashes?.patches ?? [])]);
      gpu.into(behind, { keep: true }), gpu.draw(water, 3), draw(far, distant), gpu.draw(ground, 3);
      gpu.into(rays, { keep: true }), gpu.draw(raysPass, 3);
      // Only where there is any: a jet is a small part of the picture.
      const box = clouds?.count ? boxOf(clouds) : null;
      if (box) gpu.into(wet), gpu.only(box), gpu.draw(burstPass, 3), gpu.only(null);
      gpu.into(null, { keep: true }), gpu.draw(show, 3), weed?.(false), draw(under, near), draw(stones, near), draw(all, near), box && (gpu.only(box), gpu.draw(wetPass, 3), gpu.only(null)), draw(self, near), weed?.(true), floats?.(), gpu.draw(lay, 3);
    },
  };
}
