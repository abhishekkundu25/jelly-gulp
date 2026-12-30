import type { Colour, Creature, View } from "../contract.ts";
import { dice, noseX, noseY } from "../core.ts";
import { unpack } from "./juice-module.ts";

// Juice that flies about in the water: it hangs together in tongues, tears into drops, curls with the water, runs around bodies, hangs there for
// some seconds, and shrinks until nothing is left. It is worked out in native/juice, and the picture melts its spots into one body (`Shown.clouds`).
//
//   const juice = new Juice();                                              once
//   juice.wear(sea.look.juices);                                            with each sea
//   juice.burst({ x, y, width, heading, colours: [4, 2, 0], drops: BURST.greatest }, view);
//   juice.jet(x, y, way, 0.5, 6 * width, 0.1 * width, colour, 20, view);    a crack, a gulp, a tail
//   juice.step(dt, view, flow, bodies);                                     in each step; costs nothing while nothing flies
//   juice.shrinks(oldWidth);                                                with `arrived`
//   clouds: juice.spots(view)                                               in each picture: { count, place, dye } for the looks

/** The same as in native/juice/src. */
const MOST = 1536, MOST_BALLS = 96, BALL = 8, NX = 25, NY = 17, GAP = 0.1;
/** So much of whoever bursts is juice. */
const FILLS = 0.55;
/** One in there is never less or more of the height of what one sees than this. */
const LEAST = 0.05, LARGEST = 0.22;
/** The flow is asked for so much farther than what one sees, and one in so many of its places anew in each step: the water changes slowly. */
const BEYOND = 1.25, TURNS = 4;
/** How wide a spot is, in gaps between two drops, and how thick. */
const SPOT = { wide: 3.3, much: 0.26 } as const;
/** Hidden steps before the first picture, two at a time. */
const REHEARSALS = 14;
/** The thread of a dash: so many drops, raspberry as the first pearl. */
const THREAD = 9, PEARL: Colour = [1, 0.16, 0.42];
/** So long a burst needs to get from the middle of who bursts to where it really is. */
const OPENS = 0.085;
/** Drops in a usual burst, and in the greatest. */
export const BURST = { usual: 400, greatest: 1000 } as const;

interface Exports {
  readonly memory: WebAssembly.Memory;
  prepare(): void; clear(): void; flying(): number; address(of: number): number;
  throw(colour: number, mass: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, lasts: number): void;
  burst(count: number, colours: number, x: number, y: number, a: number, b: number, cos: number, sin: number, vx: number, vy: number, fast: number, lasts: number): void;
  change(x: number, y: number, by: number): void;
  step(dt: number, balls: number, x: number, y: number, apart: number): void;
  spots(x: number, y: number, unit: number, wide: number, much: number, farX: number, farY: number): number;
}

/** A place along a body that the juice runs around, and how wide it is there. All in the sea. */
export interface Round { readonly x: number; readonly y: number; readonly radius: number; readonly vx: number; readonly vy: number; /** The next one belongs to the same body. */ readonly joined: boolean }
export interface Burst {
  readonly x: number; readonly y: number;
  /** How wide and how long who bursts is, and which way it lies. */
  readonly width: number; readonly long?: number; readonly heading?: number;
  /** Indices into the colours. Each gets a part of the body to itself, and they run into each other as it flies apart. */
  readonly colours: readonly number[];
  readonly drops?: number;
  /** How fast it goes as a whole, in units, and how fast it flies apart, in widths a second. */
  readonly vx?: number; readonly vy?: number; readonly fast?: number;
  /** Seconds until it begins to melt. */
  readonly lasts?: number;
}
export interface Spots { count: number; readonly place: Float32Array; readonly dye: Float32Array }

export class Juice {
  private readonly code: Exports;
  private readonly balls: Float32Array; private readonly flow: Float32Array; private readonly palette: Float32Array; private readonly row: Uint32Array;
  private readonly shown: Spots;
  /** The last burst: where its middle is, how far it reaches, and seconds since then. */
  private opens: { readonly x: number; readonly y: number; readonly wide: number; age: number } | null = null;
  private readonly random = dice(31);
  private readonly speed: [number, number] = [0, 0];
  private turn = 0;
  private rehearsed = 0;
  /** The place of the sea beside which all numbers in there are, and how much of the sea one is. */
  private x = 0; private y = 0; private unit = 0;

  constructor() {
    const code = (this.code = new WebAssembly.Instance(new WebAssembly.Module(unpack())).exports as unknown as Exports), floats = (of: number, length: number): Float32Array => new Float32Array(code.memory.buffer, code.address(of), length);
    code.prepare();
    this.balls = floats(0, BALL * MOST_BALLS), this.flow = floats(1, 2 * NX * NY), this.palette = floats(2, 32), this.row = new Uint32Array(code.memory.buffer, code.address(5), 8), this.shown = { count: 0, place: floats(3, 4 * MOST), dye: floats(4, 4 * MOST) };
  }

  /**
   * A few steps of a hidden burst, before anybody plays: the browser compiles what it runs for the first time, and that would be in the midst of
   * the first real one. Tells whether that is done.
   */
  prepare(): boolean {
    const view: View = { x: 0, y: 0, wide: 28, tall: 17 }, still = (_x: number, _y: number, out: [number, number]): void => void (out[0] = out[1] = 0);
    if (!this.rehearsed) this.burst({ x: 0, y: 0, width: 3, colours: [0, 1, 2], drops: 300 }, view), this.jet(0, 0, 0, 1, 9, 0.2, 0, 10, view);
    for (let i = 0; i < 2; i++) this.step(1 / 60, view, still, [{ x: 1, y: 0, radius: 0.5, vx: 0, vy: 0, joined: false }]);
    this.spots(view);
    if (++this.rehearsed < REHEARSALS) return false;
    this.clear();
    return true;
  }
  /** The colours of the sea, up to eight. */
  wear(colours: readonly Colour[]): void { colours.slice(0, 8).forEach((colour, i) => this.palette.set(colour, 4 * i)); }
  get drops(): number { return this.code.flying(); }
  clear(): void { this.code.clear(); }
  /** The numbers of the sea are so many times smaller from now on. */
  shrinks(by: number): void { (this.x /= by), (this.y /= by), (this.unit /= by); }

  /** Takes the measure for some new juice: `wanted` is how much of the sea one should be for that. While there is some it only follows when it has to. */
  private look({ x, y, tall }: View, wanted = this.unit): void {
    wanted = Math.max(LEAST * tall, Math.min(LARGEST * tall, wanted));
    if (!this.unit || !this.code.flying()) return void ((this.unit = wanted), (this.x = x), (this.y = y));
    const dx = (x - this.x) / this.unit, dy = (y - this.y) / this.unit, by = wanted > 1.3 * this.unit ? this.unit / wanted : 1, isFar = Math.abs(dx) > 20 || Math.abs(dy) > 20;
    if (by === 1 && !isFar) return;
    this.code.change(isFar ? dx : 0, isFar ? dy : 0, by), (this.unit /= by);
    if (isFar) (this.x = x), (this.y = y);
  }

  /** Somebody bursts: all of its juice flies apart in fingers, and curls back around itself. */
  burst({ x, y, width, long = 1.6 * width, heading = 0, colours, drops = BURST.usual, vx = 0, vy = 0, fast = 6, lasts = 1.5 }: Burst, view: View): void {
    const volume = FILLS * 0.524 * long * width * width;
    this.look(view, Math.cbrt(volume / drops) / GAP);
    // It comes out of a middle: for a few pictures it is not yet as far as it is.
    if (fast) this.opens = { x, y, age: 0, wide: 3 * long };
    const { unit, code } = this, size = Math.cbrt(FILLS), a = (0.5 * size * long) / unit, b = (0.5 * size * width) / unit;
    // They lie as close as in liquid. A small one in the midst of a large one has fewer.
    const count = Math.min(drops, Math.max(12, Math.round(volume / (unit * GAP) ** 3)));
    this.row.set(colours);
    code.burst(count, colours.length, (x - this.x) / unit, (y - this.y) / unit, a, b, Math.cos(heading), Math.sin(heading), vx / unit, vy / unit, (fast * width) / unit, lasts);
  }
  /** Some juice shoots out of a place. `way` is an angle, `wide` how far it spreads, `fast` units a second, and `size` how wide the hole is. */
  jet(x: number, y: number, way: number, wide: number, fast: number, size: number, colour: number, drops: number, view: View, lasts = 1.2): void {
    this.look(view, this.code.flying() ? this.unit : LEAST * view.tall);
    const { random, unit, code } = this;
    for (let i = 0; i < drops; i++) {
      const a = way + wide * (random() - 0.5), go = (fast / unit) * (0.5 + 0.7 * random()), r = (0.5 * size * Math.sqrt(random())) / unit, t = 6.283 * random();
      code.throw(colour, 0.5 + 0.5 * random(), (x - this.x) / unit + r * Math.cos(t), (y - this.y) / unit + r * Math.sin(t), r * (random() - 0.5), go * Math.cos(a), go * Math.sin(a), 0.3 * go * (random() - 0.5), lasts * (0.6 + 0.8 * random()));
    }
  }

  /**
   * The first squeeze of a dash presses a short thread out of the belly, drops that hang together: its end stays in the water, where the first pearl is going to be, and its beginning goes
   * along with you. `aside` in your widths.
   */
  thread(you: Creature, aside: number, add: (x: number, y: number, vx: number, vy: number, size: number, life: number, dye: Colour) => void): void {
    const cos = noseX(you), sin = noseY(you), off = aside * you.width;
    for (let i = 0; i < THREAD; i++) { const u = i / (THREAD - 1), back = (0.16 - 0.05 * u) * you.width, fast = 7.6 * u * Math.sqrt(you.width); add(you.x - back * cos + off * sin, you.y - back * sin - off * cos, fast * cos, fast * sin, (0.085 - 0.050 * u) * you.width, 0.20 + 0.10 * (1 - u), PEARL); }
  }

  /** Goes on. `flow` tells how fast the water goes at a place of the sea, and `bodies` what lies in the way. */
  step(dt: number, view: View, flow: (x: number, y: number, out: [number, number]) => void, bodies: readonly Round[] = []): void {
    const { balls, speed, code } = this;
    if (this.opens) this.opens.age += dt;
    if (!code.flying()) return;
    this.look(view);
    const { unit } = this, apart = BEYOND * Math.max(view.wide / (NX - 1), view.tall / (NY - 1));
    let n = 0;
    for (const { x, y, radius, vx, vy, joined } of bodies) { if (n === MOST_BALLS) break; const at = BALL * n++; balls[at] = (x - this.x) / unit, balls[at + 1] = (y - this.y) / unit, balls[at + 2] = 0, balls[at + 3] = radius / unit, balls[at + 4] = vx / unit, balls[at + 5] = vy / unit, balls[at + 6] = 0, balls[at + 7] = joined ? 1 : 0; }
    this.turn = (this.turn + 1) % TURNS;
    for (let i = this.turn; i < NX * NY; i += TURNS) flow(view.x + ((i % NX) - (NX >> 1)) * apart, view.y + (Math.floor(i / NX) - (NY >> 1)) * apart, speed), (this.flow[2 * i] = speed[0] / unit), (this.flow[2 * i + 1] = speed[1] / unit);
    code.step(dt, n, (view.x - this.x) / unit, (view.y - this.y) / unit, apart / unit);
  }
  /** What the picture gets, beside the middle of the view. */
  spots(view: View): Spots {
    const { shown, unit, code } = this;
    shown.count = code.flying() ? code.spots(this.x - view.x, this.y - view.y, unit, SPOT.wide, SPOT.much, 0.5 * view.wide, 0.5 * view.tall) : 0;
    if (this.opens && this.opens.age < OPENS) {
      const { place } = shown, part = 0.25 + 0.75 * Math.sin((0.5 * Math.PI * (this.opens.age + 0.012)) / OPENS), x = this.opens.x - view.x, y = this.opens.y - view.y;
      if (part < 1) for (let i = 0; i < 4 * shown.count; i += 4) { const dx = place[i]! - x, dy = place[i + 1]! - y; if (Math.hypot(dx, dy) < this.opens.wide) place[i] = x + dx * part, place[i + 1] = y + dy * part, place[i + 2]! *= 0.55 + 0.45 * part; }
    }
    return shown;
  }
}
