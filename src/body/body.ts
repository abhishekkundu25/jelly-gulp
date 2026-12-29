import { clamp, mix, smooth } from "../core.ts";
import { BODY_ROWS } from "./rows.ts";
import { ALONG, AROUND, LIP, type Skin } from "./skin.ts";

// Soft bodies that swim. Each is a spine that bends in water, and a skin around it that is filled with jelly: it is pushed out by what is
// inside, hangs back when the body is flung about, swings, and is stretched over whatever goes in. All of it is worked out in widths of
// the body, so that a small one and the giant are the same, only slower. The shader (bodied.glsl) bends any shape along with that.

/** Joints of a spine, and steps of the water for each step of the rules. */
const JOINTS = 13, SUBSTEPS = 2;
/** The first of them are the head, which is led and does not bend. */
const STIFF = 4;

/** Everything that can be tuned, in widths and seconds. */
export const FEEL = {
  /** How hard the spine is to bend, behind the head and at the tail, as swings a second. */
  stiff: [5.0, 2.4],
  /** No sharper than this between two joints, in radians. */
  bends: 0.20,
  /** What the water holds back in a second, across the body and along it. */
  water: [11, 1.1],
  /** It beats its tail: beats a second at rest and for each width a second, how far it bends (radians for its whole length), and how much of that is towards whoever looks. */
  beat: { rest: 0.75, more: 0.42, least: 0.20, most: 0.95, wave: 0.85, deep: 0.55 },
  /** It leans into a turn, by so much for each radian a second, and rolls so quickly, later towards the tail. */
  lean: 0.075, rolls: 13, late: 0.16,
  /** The skin: how fast a wave runs through it, how often it swings by itself, how soon that dies, how hard its volume is kept, and how much it hangs back. */
  skin: { runs: 2.3, swings: 2.1, dies: 2.2, keeps: 240, hangs: 0.085 },
  /** Along its length: longer as it shoots off, with its own swing. */
  long: { often: 2.5, damp: 0.17, much: 0.030, most: 0.30 },
  /** Pressed flat by a hard turn, a bump and a gulp, and it swings after: how much of its height for each width a second, squared. */
  flat: { often: 2.9, damp: 0.13, much: 0.013, most: 0.26 },
  /** A meal goes from the mouth to the belly within so many seconds. */
  meal: { goes: 0.34, from: 0.06, to: 0.42 },
  mouth: { often: 6.5, damp: 0.42, snaps: 26 },
  /** A push from inside: how far out it goes, and within how many seconds it is there and gone again. */
  poke: { out: 0.30, there: 0.055, gone: 0.36 },
  /** How far it swells as it is about to burst, and how fast its skin flies apart then, in widths a second. */
  strain: { swells: 0.15, flies: 7 },
  grows: { often: 2.0, damp: 0.55 },
} as const;

/** What a body has to be told in each step. */
export interface Lead {
  /** Its middle. */
  readonly x: number; readonly y: number; readonly vx: number; readonly vy: number;
  readonly heading: number; readonly bend: number; readonly width: number;
  /** 1 when its back is up while it swims to the right, -1 to the left. */
  readonly roll: number;
  /** How far the mouth is open, how wide that is (half of it, in widths), and where to: an angle beside its heading. */
  readonly mouth: number;
  readonly gape: number;
  readonly aims: number;
}
interface Meal { age: number; readonly radius: number }
/** Somebody pushes from inside: at a place along it, and which way as a place around it. */
interface Poke { readonly s: number; readonly k: number; readonly much: number; age: number }
interface Swing { at: number; speed: number }
const swing = (one: Swing, to: number, often: number, damp: number, dt: number): void => { const w = 6.2832 * often; one.speed += (w * w * (to - one.at) - 2 * damp * w * one.speed) * dt, one.at += one.speed * dt; };

export class Body {
  readonly skin: Skin;
  /** Where the joints are, x and y in turn, and how fast. */
  readonly at = new Float64Array(2 * JOINTS);
  private readonly go = new Float64Array(2 * JOINTS);
  /** How far each station has rolled around the spine, and how far its back is turned towards whoever looks. */
  private readonly roll = new Float64Array(JOINTS);
  /** How far the skin stands out, in widths, and how fast it moves. */
  readonly out = new Float32Array(ALONG * AROUND);
  private readonly speed = new Float32Array(ALONG * AROUND);
  /** So far out it has to stand at least, because something is in there. */
  private readonly held = new Float32Array(ALONG * AROUND).fill(-9);
  /** How far its fins are laid together at each station, 0 to 1: a tail goes in folded. */
  readonly folds = new Float32Array(ALONG);
  /** Colour along it. */
  readonly dye = new Float32Array(3 * ALONG);
  /** The colour that is its own: what a meal brings runs through it and fades into that. */
  own: readonly [number, number, number];
  readonly mouth: Swing = { at: 0, speed: 0 };
  private readonly stretch: Swing = { at: 0, speed: 0 };
  readonly size: Swing;
  private readonly flat: Swing = { at: 0, speed: 0 };
  /** How wide the mouth is when it is open, as half of that, and where it leans to: up is more than 0. */
  gape = 0.2;
  private readonly leans: Swing = { at: 0, speed: 0 };
  /** How far it lies over somebody: then its own jelly is only a veil. */
  private readonly covers = new Float32Array(ALONG);
  private readonly fins: Swing[] = [{ at: 0, speed: 0 }, { at: 0, speed: 0 }, { at: 0, speed: 0 }];
  private readonly meals: Meal[] = [];
  private readonly pokes: Poke[] = [];
  /** Who sits in it: where along it, how far to the back, and how large, in its widths. */
  within: { readonly s: number; readonly up: number; readonly radius: number } | null = null;
  /** Its face while it pulls itself over somebody, 0 to 1: both eyes together on the forehead, wide with effort, and so far behind the lip. */
  private face = 0;
  private slides = 0.34;
  /** How far its fins are laid against it, since there is no room, and how much light its meals have given it. */
  tucks = 0;
  glow = 0;
  /** How near it is to bursting, 0 to 1, and how much of its bursting is over: less than 0 as long as it is whole. */
  strain = 0;
  bursts = -1;
  private beat = 0;
  private wasX = 0; private wasY = 0;
  private pushX = 0; private pushY = 0;
  time = 0;
  /** The one that it is stretching itself over, and how far it has got, 0 to 1. */
  over: { readonly prey: Body; part: number; readonly from: number; /** Where on that one its lips were at first. */ readonly start: number } | null = null;
  /** How much slower than the smallest it moves. */
  private slow = 1;

  constructor(skin: Skin, lead: Lead, dye: readonly [number, number, number]) {
    this.own = dye, this.skin = skin, this.size = { at: lead.width, speed: 0 }, this.wasX = lead.vx, this.wasY = lead.vy;
    for (let i = 0; i < JOINTS; i++) this.at[2 * i] = lead.x - ((i / (JOINTS - 1)) * this.long - this.ahead) * Math.cos(lead.heading), this.at[2 * i + 1] = lead.y - ((i / (JOINTS - 1)) * this.long - this.ahead) * Math.sin(lead.heading);
    this.roll.fill(Math.acos(clamp(lead.roll, -1, 1)));
    for (let i = 0; i < ALONG; i++) this.dye.set(dye, 3 * i);
  }
  get width(): number { return this.size.at; }
  /** From nose to tail as it is now. */
  get long(): number { return this.skin.long * this.width * (1 + this.stretch.at); }

  /** From its middle to its nose. */
  private get ahead(): number { return this.long * (this.skin.nose / this.skin.long); }

  /** Something so wide has gone in. */
  gulp(radius: number, dye: readonly [number, number, number], much = 0.3): void {
    this.meals.push({ age: 0, radius: Math.min(radius / this.width, 0.60) });
    this.mouth.speed -= FEEL.mouth.snaps * 0.5;
    // Its colour begins at the mouth and runs through it.
    for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) this.dye[3 * i + k]! += (dye[k]! - this.dye[3 * i + k]!) * clamp(3 * much * (1 - i / 9));
    this.stretch.speed -= 1.6 * radius / this.width, this.flat.speed += 6 * Math.min(0.5, radius / this.width);
  }

  /** A push from inside. `turn`: 0 to its back, 1.57 to whoever looks. */
  poke(s: number, turn: number, much: number): void {
    this.pokes.push({ s, k: (turn / 6.2832) * AROUND, much, age: 0 }), this.flat.speed += 1.1 * Math.cos(2 * turn) * much, this.stretch.speed -= 0.5 * much;
    if (this.pokes.length > 6) this.pokes.shift();
  }
  /** Something has run into it from a place in the sea: it is pressed in there, and swings after. */
  bump(x: number, y: number, much: number): void {
    const [mx, my] = this.place(0.35), [ox, oy, ax, ay] = this.turns(0.35), dx = x - mx, dy = y - my, up = (dx * ox + dy * oy) * Math.cos(this.roll[2]!), ahead = dx * ax + dy * ay, s = clamp(0.35 - ahead / this.long, 0.06, 0.8);
    for (let i = 0; i < ALONG; i++) for (let k = 0; k < AROUND; k++) { const away = ((i / (ALONG - 1) - s) * this.skin.long) / 0.42; this.speed[AROUND * i + k]! -= 9 * much * Math.exp(-away * away) * Math.max(0, 0.35 + 0.65 * COS[k]! * Math.sign(up || 1)); }
    if (Math.abs(up) > Math.abs(ahead) * 0.7) this.flat.speed -= 5.5 * much;
    else this.stretch.speed -= 4.5 * much, this.flat.speed += 3 * much;
  }
  /** Its skin tears all over and flies apart. */
  burst(): void {
    this.bursts = 0, this.within = null;
    for (let j = 0; j < this.speed.length; j++) this.speed[j] = FEEL.strain.flies * (0.7 + 0.6 * Math.abs(Math.sin(12.9 * j)));
  }

  /** It has pulled itself over the other one, and is that large from now on. Nothing moves by that. */
  takesOver(lead: Lead): void {
    const long = this.long, was = this.width;
    this.over = null, this.size.at = lead.width, this.size.speed = 0, this.wasX = lead.vx, this.wasY = lead.vy, this.pushX = this.pushY = 0;
    this.stretch.at = clamp(long / (this.skin.long * lead.width) - 1, -0.22, 0.40);
    const { out, skin, speed } = this;
    for (let j = 0; j < out.length; j++) speed[j]! *= 0.15, out[j] = Math.max(j < 5 * AROUND ? 0 : -0.12, ((out[j]! + skin.radius[j]!) * was) / lead.width - skin.radius[j]!);
  }

  /** The same in a sea where all is so many times smaller. */
  shrinks(by: number): void {
    for (let i = 0; i < this.at.length; i++) this.at[i]! /= by, this.go[i]! /= by;
    this.size.at /= by, this.size.speed /= by, this.wasX /= by, this.wasY /= by;
  }

  step(lead: Lead, dt: number): void {
    this.time += dt, this.slow = clamp(this.width ** -0.35, 0.25, 1.6);
    this.glow *= Math.exp(-dt / 1.1);
    const { heading, bend, width } = lead, cos = Math.cos(heading), sin = Math.sin(heading);
    swing(this.size, width, FEEL.grows.often, FEEL.grows.damp, dt);
    const w = this.width, ax = (lead.vx - this.wasX) / (dt * w), ay = (lead.vy - this.wasY) / (dt * w), part = 1 - Math.exp(-dt / 0.03);
    this.wasX = lead.vx, this.wasY = lead.vy, this.pushX += (clamp(ax, -60, 60) - this.pushX) * part, this.pushY += (clamp(ay, -60, 60) - this.pushY) * part;
    const forward = this.pushX * cos + this.pushY * sin;
    swing(this.stretch, clamp(FEEL.long.much * forward, -0.16, FEEL.long.most), FEEL.long.often * this.slow, FEEL.long.damp, dt), this.stretch.at = clamp(this.stretch.at, -0.22, 0.40);
    const { over } = this;
    swing(this.mouth, over ? 1 - smooth(0.93, 1, over.part) : lead.mouth, FEEL.mouth.often, FEEL.mouth.damp, dt), this.mouth.at = clamp(this.mouth.at, -0.30, 1.25);
    this.face += ((over ? 1 : 0) - this.face) * (1 - Math.exp(-dt / (over ? 0.05 : 0.13)));
    if (over) this.slides = mix(0.36, 0.60, smooth(0, 1, over.part));
    if (over) this.gape += (0.40 - this.gape) * (1 - Math.exp(-dt / 0.04));
    else if (lead.mouth > 0.02) this.gape += (lead.gape - this.gape) * (1 - Math.exp(-dt / 0.02));
    swing(this.leans, over ? 0 : lead.mouth * clamp(lead.aims, -0.8, 0.8), 6, 0.6, dt);
    const aside = this.pushY * cos - this.pushX * sin;
    swing(this.flat, clamp(-FEEL.flat.much * Math.abs(aside) + 0.4 * FEEL.flat.much * Math.min(0, forward) * -1, -FEEL.flat.most, FEEL.flat.most), FEEL.flat.often * this.slow, FEEL.flat.damp, dt), this.flat.at = clamp(this.flat.at, -0.30, 0.34);
    if (this.over) this.pull(lead, dt);
    else this.bend(lead, dt);
    this.rolls(lead, bend, dt);
    this.fill();
    this.skins(dt);
    this.flows(dt);
  }

  /** The spine: its head is led, the rest hangs on, beats, and is held by the water. */
  private bend(lead: Lead, dt: number): void {
    const { at, go, width: w, slow } = this, { x, y, heading, bend: turn } = lead, link = this.long / (JOINTS - 1), h = dt / SUBSTEPS, fast = Math.hypot(lead.vx, lead.vy) / w, { beat, stiff, water } = FEEL;
    const works = clamp(fast / 5 + 0.025 * Math.hypot(this.pushX, this.pushY)), much = mix(beat.least, beat.most, works);
    this.beat += 6.2832 * (beat.rest + beat.more * fast) * slow * dt;
    // The head swings a little against the tail.
    const nod = -0.10 * much * Math.sin(this.beat + 0.6), look = heading + nod;
    for (let i = 0; i < STIFF; i++) {
      const back = (i / (JOINTS - 1)) * this.long - this.ahead, a = 2 * i, px = x - back * Math.cos(look), py = y - back * Math.sin(look);
      go[a] = (px - at[a]!) / dt, go[a + 1] = (py - at[a + 1]!) / dt, at[a] = px, at[a + 1] = py;
    }
    for (let n = 0; n < SUBSTEPS; n++) for (let i = STIFF; i < JOINTS; i++) {
      const a = 2 * i, s = i / (JOINTS - 1), bx = at[a - 2]! - at[a - 4]!, by = at[a - 1]! - at[a - 3]!, size = Math.hypot(bx, by) || 1;
      // How it would lie by itself: in a wave that runs back and grows, and bent into the turn.
      const curve = (1.9 * much * s * s * Math.sin(this.beat - 6.2832 * beat.wave * s) + 0.22 * clamp(turn, -6, 6) * s) / (JOINTS - 1), c = Math.cos(curve), d = Math.sin(curve), tx = (bx * c - by * d) / size, ty = (bx * d + by * c) / size;
      const hard = 6.2832 * mix(stiff[0], stiff[1], (s - 0.3) / 0.7) * slow, k = hard * hard;
      go[a]! += k * (at[a - 2]! + tx * link - at[a]!) * h, go[a + 1]! += k * (at[a - 1]! + ty * link - at[a + 1]!) * h;
      const along = go[a]! * tx + go[a + 1]! * ty, aside = go[a + 1]! * tx - go[a]! * ty, l = along * Math.exp(-water[1] * h), q = aside * Math.exp(-water[0] * mix(0.8, 1.5, s) * h);
      go[a] = l * tx - q * ty, go[a + 1] = l * ty + q * tx;
      let dx = at[a]! + go[a]! * h - at[a - 2]!, dy = at[a + 1]! + go[a + 1]! * h - at[a - 1]!;
      const off = Math.atan2(bx * dy - by * dx, bx * dx + by * dy), most = FEEL.bends * mix(0.7, 1.25, s);
      if (Math.abs(off) > most) { const e = Math.sign(off) * most; dx = bx * Math.cos(e) - by * Math.sin(e), dy = bx * Math.sin(e) + by * Math.cos(e); }
      const far = Math.hypot(dx, dy) || 1, nx = at[a - 2]! + (dx / far) * link, ny = at[a - 1]! + (dy / far) * link;
      go[a] = (nx - at[a]!) / h, go[a + 1] = (ny - at[a + 1]!) / h, at[a] = nx, at[a + 1] = ny;
    }
  }

  /** Over another one like a sock: the mouth runs along that from its tail to its nose, and what is over it lies as it lies. */
  private pull(lead: Lead, dt: number): void {
    const { prey, part, from, start } = this.over!, { at, go } = this, full = prey.long * 1.10, long = mix(from, full, smooth(0, 0.95, part)), rim = prey.long * mix(start, -0.03, part), link = long / (JOINTS - 1), h = dt / SUBSTEPS;
    this.stretch.at = long / (this.skin.long * this.width) - 1, this.stretch.speed = 0;
    void lead;
    const [endX, endY] = prey.place(1), [beforeX, beforeY] = prey.place(0.8), wayX = endX - beforeX, wayY = endY - beforeY;
    for (let i = 0; i < JOINTS; i++) {
      const a = 2 * i, there = (rim + i * link) / prey.long;
      // The rim itself is always on it, whatever the last digit says.
      if (there <= 1 || !i) {
        const [px, py] = prey.place(there), soon = 1 - Math.exp(-dt / 0.02);
        const nx = at[a]! + (px - at[a]!) * soon, ny = at[a + 1]! + (py - at[a + 1]!) * soon;
        go[a] = (nx - at[a]!) / dt, go[a + 1] = (ny - at[a + 1]!) / dt, at[a] = nx, at[a + 1] = ny;
      } else for (let n = 0; n < SUBSTEPS; n++) {
        // What has not got there yet hangs on in line with the tail that it goes over.
        const quiet = Math.exp(-7 * h), bx = i > 1 ? at[a - 2]! - at[a - 4]! : wayX, by = i > 1 ? at[a - 1]! - at[a - 3]! : wayY, size = Math.hypot(bx, by) || 1, k = 260 * this.slow * this.slow;
        go[a]! += k * (at[a - 2]! + (bx / size) * link - at[a]!) * h, go[a + 1]! += k * (at[a - 1]! + (by / size) * link - at[a + 1]!) * h, go[a]! *= quiet, go[a + 1]! *= quiet;
        let dx = at[a]! + go[a]! * h - at[a - 2]!, dy = at[a + 1]! + go[a + 1]! * h - at[a - 1]!;
        const off = Math.atan2(bx * dy - by * dx, bx * dx + by * dy);
        if (Math.abs(off) > FEEL.bends) { const e = Math.sign(off) * FEEL.bends; dx = bx * Math.cos(e) - by * Math.sin(e), dy = bx * Math.sin(e) + by * Math.cos(e); }
        const far = Math.hypot(dx, dy) || 1, nx = at[a - 2]! + (dx / far) * link, ny = at[a - 1]! + (dy / far) * link;
        go[a] = (nx - at[a]!) / h, go[a + 1] = (ny - at[a + 1]!) / h, at[a] = nx, at[a + 1] = ny;
      }
    }
  }

  /** It begins to stretch over another one, from where its lips are now. */
  begins(prey: Body): void {
    let start = 1, least = Infinity;
    for (let s = 0.55; s <= 1.0001; s += 0.03) { const [x, y] = prey.place(s), far = Math.hypot(x - this.at[0]!, y - this.at[1]!); if (far < least) least = far, start = s; }
    this.over = { prey, part: 0, from: this.long, start };
  }

  /** A place on its spine, from 0 at the nose to 1 at the tip of the tail. */
  place(s: number): readonly [number, number] {
    const { at } = this, u = clamp(s) * (JOINTS - 1), i = Math.min(JOINTS - 2, Math.floor(u)), t = u - i, a = 2 * Math.max(0, i - 1), b = 2 * i, c = b + 2, d = 2 * Math.min(JOINTS - 1, i + 2);
    const p = (k: number): number => 0.5 * (2 * at[b + k]! + (at[c + k]! - at[a + k]!) * t + (2 * at[a + k]! - 5 * at[b + k]! + 4 * at[c + k]! - at[d + k]!) * t * t + (3 * at[b + k]! - at[a + k]! - 3 * at[c + k]! + at[d + k]!) * t * t * t);
    return [p(0), p(1)];
  }

  /** Its back looks up, whichever way it swims, and it leans into a turn. */
  private rolls({ heading, roll: up }: Lead, turn: number, dt: number): void {
    const { roll, slow } = this, want = Math.acos(clamp(up, -1, 1)) + (this.over ? 0 : clamp(FEEL.lean * turn * Math.cos(heading), -0.5, 0.5));
    roll[0]! += (want - roll[0]!) * (1 - Math.exp(-FEEL.rolls * slow * dt));
    for (let i = 1; i < JOINTS; i++) roll[i]! += (roll[i - 1]! - roll[i]!) * (1 - Math.exp((-dt * slow * JOINTS) / FEEL.late / 6));
    const ways = [Math.sin(this.beat - 5.4) * 0.9, 0.4 * Math.sin(0.55 * this.beat) - 0.03 * (this.pushX * Math.cos(heading) + this.pushY * Math.sin(heading)), Math.sin(0.5 * this.beat + 1)] as const;
    this.fins.forEach((fin, i) => swing(fin, clamp(ways[i]!, -1.2, 1.2), 3 * slow, 0.5, dt));
  }

  /** What is inside holds the skin out. */
  private fill(): void {
    const { held, meals, over, skin } = this, w = this.width;
    held.fill(-9);
    for (let i = 0; i < ALONG; i++) if (this.covers[i]! > 0) this.covers[i]! *= 0.955;
    for (let m = meals.length - 1; m >= 0; m--) {
      const meal = meals[m]!, { goes, from, to } = FEEL.meal, t = meal.age / goes;
      if (t > 2.6) { meals.splice(m, 1); continue; }
      const s = mix(from, to, 1 - (1 - clamp(t)) ** 1.7), still = 1 - smooth(1, 2.6, t), radius = meal.radius * mix(1.12, 1.0, clamp(t)) * still;
      for (let i = 0; i < ALONG; i++) {
        const away = ((i / (ALONG - 1) - s) * skin.long) / 1.25, there = radius * radius - away * away;
        if (there > 0) for (let k = 0; k < AROUND; k++) held[AROUND * i + k] = Math.max(held[AROUND * i + k]!, Math.sqrt(there) + 0.05 - skin.radius[AROUND * i + k]!);
      }
    }
    const { within, pokes } = this;
    if (within) {
      const up = within.up;
      // Whoever is in there is seen clearly: around it is only a thin wall.
      for (let i = 0; i < ALONG; i++) this.covers[i] = Math.max(this.covers[i]!, 0.80 * smooth(0.62, 0.45, Math.abs(i / (ALONG - 1) - within.s) * 1.6));
      for (let i = 0; i < ALONG; i++) {
        const away = (i / (ALONG - 1) - within.s) * skin.long / 1.15, there = within.radius ** 2 - away * away;
        if (there > 0) for (let k = 0; k < AROUND; k++) { const j = AROUND * i + k; held[j] = Math.max(held[j]!, Math.sqrt(there) + up * COS[k]! + 0.05 - skin.radius[j]!); }
      }
    }
    for (let n = pokes.length - 1; n >= 0; n--) {
      const poke = pokes[n]!, { out, there, gone } = FEEL.poke, high = out * poke.much * smooth(0, there, poke.age) * (1 - smooth(there, gone, poke.age));
      if (poke.age > gone) { pokes.splice(n, 1); continue; }
      for (let i = 0; i < ALONG; i++) {
        const away = ((i / (ALONG - 1) - poke.s) * skin.long) / 0.46;
        if (Math.abs(away) < 2.2) for (let k = 0; k < AROUND; k++) { const j = AROUND * i + k, off = Math.abs(k - poke.k) % AROUND, aside = Math.min(off, AROUND - off) / 1.9, much = high * Math.exp(-away * away - aside * aside); if (much > 0.02) held[j] = Math.max(held[j]!, much + 0.2 * Math.max(0, this.out[j]!)); }
      }
    }
    if (over) {
      const { prey, part, start } = over, rim = prey.long * mix(start, -0.03, part), long = this.long, pw = prey.width;
      for (let i = 0; i < ALONG; i++) {
        const there = (rim + (i / (ALONG - 1)) * long) / prey.long;
        if (there > 1.02) break;
        this.covers[i]! += (smooth(1.0, 0.90, there) - this.covers[i]!) * 0.25;
        const u = clamp(there) * (ALONG - 1), a = Math.min(ALONG - 2, Math.floor(u)), t = u - a;
        for (let k = 0; k < AROUND; k++) held[AROUND * i + k] = (mix(prey.thick(a, k), prey.thick(a + 1, k), t) * pw * 1.05 + 0.045 * w) / w - skin.radius[AROUND * i + k]!;
      }
      // Its lip is an elastic ring: round and even, and always close around what it has reached.
      const u = clamp(rim / prey.long + 0.03) * (ALONG - 1), a = Math.min(ALONG - 2, Math.floor(u));
      let ring = 0;
      for (let k = 0; k < AROUND; k++) ring = Math.max(ring, mix(prey.thick(a, k), prey.thick(a + 1, k), u - a));
      const wide = Math.max(0.13, (ring * pw * 1.02) / w) - LIP, soon = part > 0.96 ? 0.10 : 0.30;
      for (let j = 0; j < 4 * AROUND; j++) this.out[j]! += (wide - this.out[j]!) * soon, this.speed[j] = 0, held[j] = -9;
      // What it has reached of the other one is laid together, just before the rim gets there.
      // And nobody sees a face through the veil: where that has got to, the other one is only colour.
      for (let i = 0; i < ALONG; i++) prey.covers[i] = -Math.max(-prey.covers[i]!, smooth(rim - 0.24 * pw, rim - 0.06 * pw, (i / (ALONG - 1)) * prey.long));
      for (let i = 0; i < ALONG; i++) { const s = i / (ALONG - 1), want = 0.80 * smooth(0.74, 0.86, s) * smooth(rim - 0.35 * pw, rim + 0.05 * pw, s * prey.long); prey.folds[i]! += (want - prey.folds[i]!) * 0.22; }
    }
  }

  /** How far out its skin is at a place of the grid, in its own widths. */
  private thick(i: number, k: number): number { const j = AROUND * i + k; return (this.skin.radius[j]! + this.out[j]!) * (1 - this.folds[i]! * Math.abs(COS[k]!)); }

  /** The skin: waves run through it, it keeps its volume, and hangs back when it is flung about. */
  private skins(dt: number): void {
    const { out, speed, held, skin, slow } = this, feel = FEEL.skin, dx = skin.long / ALONG, along = (feel.runs * feel.runs) / (dx * dx) * slow * slow, own = (6.2832 * feel.swings * slow) ** 2, quiet = Math.exp(-feel.dies * slow * dt);
    let sum = 0, all = 0;
    for (let j = 0; j < out.length; j++) { const r = skin.radius[j]!; sum += out[j]! * r, all += r; }
    // As long as it is stretched over somebody it cannot keep its volume.
    const full = this.over ? 0 : clamp(-feel.keeps * (sum / all - FEEL.strain.swells * this.strain ** 1.5), -14, 14);
    for (let i = 0; i < ALONG; i++) {
      const s = i / (ALONG - 1), [ox, oy, tx, ty] = this.turns(s), roll = this.rollAt(s), hangs = feel.hangs * smooth(0.03, 0.2, s), px = this.pushX, py = this.pushY, across = -(px * ox + py * oy) * Math.cos(roll) * hangs * 9;
      void tx, void ty;
      const before = i ? AROUND * (i - 1) : 0, after = AROUND * Math.min(ALONG - 1, i + 1), here = AROUND * i;
      for (let k = 0; k < AROUND; k++) {
        const j = here + k, u = out[j]!, left = here + ((k + 1) % AROUND), right = here + ((k + AROUND - 1) % AROUND), r = Math.max(0.16, skin.radius[j]!), round = Math.min(along, (feel.runs * feel.runs * slow * slow) / (r * r * 0.274));
        const pull = along * (out[before + k]! + out[after + k]! - 2 * u) + round * (out[left]! + out[right]! - 2 * u) - own * u + full + across * COS[k]! * Math.min(1, r / 0.3);
        speed[j] = (speed[j]! + pull * dt) * quiet;
      }
    }
    for (let j = 0; j < out.length; j++) {
      let u = out[j]! + speed[j]! * dt;
      const least = held[j]!;
      if (u < least) { const soon = u + (least - u) * 0.45; speed[j] = (soon - out[j]!) / dt * 0.5, (u = soon); }
      // The head is firmer: however far it was stretched, it does not swing back to a point.
      const low = this.over ? -0.18 : j < 6 * AROUND ? -0.05 : -0.24;
      if (u < low) u = low, speed[j] = 0;
      out[j] = Math.min(u, 3);
    }
  }
  /** Which way the back would look at a place, if it did not roll, and which way it goes on ahead there. */
  private turns(s: number): readonly [number, number, number, number] {
    const { at } = this, i = Math.min(JOINTS - 2, Math.floor(s * (JOINTS - 1))), dx = at[2 * i]! - at[2 * i + 2]!, dy = at[2 * i + 1]! - at[2 * i + 3]!, far = Math.hypot(dx, dy) || 1;
    return [-dy / far, dx / far, dx / far, dy / far];
  }
  private rollAt(s: number): number { const u = s * (JOINTS - 1), i = Math.min(JOINTS - 2, Math.floor(u)); return mix(this.roll[i]!, this.roll[i + 1]!, u - i); }

  /** Colour runs through it until it is everywhere. */
  private flows(dt: number): void {
    const { dye } = this, much = Math.min(0.24, 26 * dt * this.slow);
    for (let k = 0; k < 3; k++) for (let i = 1, before = dye[k]!; i < ALONG; i++) { const a = 3 * i + k, now = dye[a]!, after = dye[Math.min(3 * ALONG - 3 + k, a + 3)]!; dye[a] = now + much * (before + after - 2 * now), (before = now); if (i === 1) dye[k]! += much * (dye[a]! - dye[k]!); }
    const back = 1 - Math.exp(-0.9 * dt);
    for (let i = 0; i < 3 * ALONG; i++) dye[i]! += (this.own[i % 3]! - dye[i]!) * back;
    for (const poke of this.pokes) poke.age += dt;
    if (this.bursts >= 0) this.bursts = Math.min(1, this.bursts + dt / 0.42);
    for (const meal of this.meals) meal.age += dt * this.slow;
  }

  /** Writes all that the shader has to know into its rows of the texture, four numbers for each station. */
  write(to: Float32Array, row: number, fromX: number, fromY: number): void {
    const { out, dye, beat, fins, mouth } = this, wide = 4 * ALONG, first = row * BODY_ROWS * wide, w = this.width, slim = 1 / Math.sqrt(1 + (this.over ? 0 : this.stretch.at)), deep = FEEL.beat.deep * mix(0.5, 1, clamp(Math.hypot(this.go[0]!, this.go[1]!) / (4 * w)));
    // With its mouth open it turns a little to whoever looks, or one would see only the edge of it, and leans to where it goes.
    const faces = Math.max(0, mouth.at) * (0.35 + this.gape);
    for (let i = 0; i < ALONG; i++) {
      const s = i / (ALONG - 1), a = first + 4 * i, [x, y] = this.place(s), [ox, oy] = this.turns(s), roll = this.rollAt(s), front = Math.max(0, 1 - s / 0.30) ** 2, lean = 0.42 * w * this.leans.at * front;
      to[a] = x + ox * lean - fromX, to[a + 1] = y + oy * lean - fromY, to[a + 2] = w * (deep * 0.45 * s * s * s * Math.sin(beat - 5.0 * s + 1.2) + 0.34 * faces * front), to[a + 3] = w * mix(1, slim, smooth(0, 0.2, s));
      to[a + wide] = ox * Math.cos(roll), to[a + wide + 1] = oy * Math.cos(roll), to[a + wide + 2] = Math.sin(roll), to[a + wide + 3] = this.folds[i]!;
      to[a + 2 * wide] = dye[3 * i]!, to[a + 2 * wide + 1] = dye[3 * i + 1]!, to[a + 2 * wide + 2] = dye[3 * i + 2]!, to[a + 2 * wide + 3] = this.covers[i]!;
      for (let k = 0; k < AROUND; k++) to[a + (4 + k) * wide] = out[AROUND * i + k]!;
    }
    const a = first + 3 * wide;
    to[a] = mouth.at, to[a + 1] = this.skin.long, to[a + 2] = fins[0]!.at, to[a + 3] = fins[1]!.at, to[a + 4] = fins[2]!.at, to[a + 5] = this.skin.nose, to[a + 6] = this.over ? 1 : 0, to[a + 7] = this.gape, to[a + 8] = this.time % 1000, to[a + 9] = this.flat.at, to[a + 10] = this.strain, to[a + 11] = Math.max(0, this.bursts), to[a + 12] = this.face, to[a + 13] = this.slides, to[a + 14] = Math.cos(this.roll[0]!) < 0 ? -1 : 1, to[a + 15] = this.skin.edge;
    // How far its skin is out where the two eyes sit on the forehead.
    for (const [n, back] of [0, 0.28].entries()) { const i = Math.min(ALONG - 1, Math.round(((this.slides + back) / this.skin.long) * (ALONG - 1))); to[a + 18 + n] = this.skin.radius[AROUND * i + 2]!; }
    to[a + 16] = this.tucks, to[a + 17] = this.glow;
  }
}
const COS = Float32Array.from({ length: AROUND }, (_, k) => Math.cos((2 * Math.PI * k) / AROUND));
