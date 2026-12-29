import { clamp, mix, smooth, noseX, noseY } from "../core.ts";
import { BODY_ROWS } from "./rows.ts";
import { ALONG, AROUND, EDGES, LIP, type Skin } from "./skin.ts";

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
  /** No link of the spine turns faster than so many radians a second: a beat of the tail needs 15. Without that its end snaps over from one side to the other within one picture. */
  whips: 17,
  /** What the water holds back in a second, across the body and along it. */
  water: [11, 1.1],
  /** It beats its tail: beats a second at rest and for each width a second, how far it bends (radians for its whole length), and how much of that is towards whoever looks. */
  beat: { rest: 0.75, more: 0.42, least: 0.20, most: 0.95, wave: 0.85, deep: 0.55 },
  /** It leans into a turn, by so much for each radian a second, and rolls so quickly, later towards the tail. */
  lean: 0.075, rolls: 13, late: 0.16,
  /** It turns round sideways, past whoever looks: how often its head would swing, how much of that is lost, how much later each joint behind it comes, and how much more it bends meanwhile. */
  round: { often: 2.5, damp: 0.72, late: 0.021, bends: 1.9 },
  /** The skin: how fast a wave runs through it, how often it swings by itself, how soon that dies, how hard its volume is kept, and how much it hangs back. */
  skin: { runs: 2.3, swings: 2.1, dies: 2.2, keeps: 240, hangs: 0.085 },
  /** Along its length: longer as it shoots off, with its own swing. */
  long: { often: 2.5, damp: 0.17, much: 0.030, most: 0.30 },
  /** Pressed flat by a hard turn, a bump and a gulp, and it swings after: how much of its height for each width a second, squared. */
  flat: { often: 2.9, damp: 0.13, much: 0.013, most: 0.26 },
  /** A meal goes from the mouth to the belly within so many seconds. */
  meal: { goes: 0.34, from: 0.06, to: 0.42, /** So long the mouth stays open for it. */ passes: 0.11 },
  mouth: { often: 5.0, damp: 0.75, snaps: 26 },
  /** A push from inside: how far out it goes, and within how many seconds it is there and gone again. */
  poke: { out: 0.30, there: 0.055, gone: 0.36 },
  /** How far it swells as it is about to burst, and how fast its skin flies apart then, in widths a second. */
  strain: { swells: 0.15, flies: 7 },
  grows: { often: 2.0, damp: 0.55 },
  /** What swims in it: how far it is left behind for each width a second, squared, and how it swings after. */
  inside: { much: 0.0060, often: 2.3, damp: 0.12, most: 0.07 },
} as const;

/** What a body has to be told in each step. */
export interface Lead {
  /** Its middle. */
  readonly x: number; readonly y: number; readonly vx: number; readonly vy: number;
  /** How it lies, as in the contract. */
  readonly pitch: number; readonly roll: number; readonly bend: number; readonly width: number;
  /** How far the mouth is open, how wide that is (half of it, in widths), and where to: an angle beside where its nose points. */
  readonly mouth: number;
  readonly gape: number;
  readonly aims: number;
}
interface Meal { age: number; readonly radius: number; /** Whether it has got to the belly. */ isIn: boolean }
/** Somebody pushes from inside: at a place along it, and which way as a place around it. */
interface Poke { readonly s: number; readonly k: number; readonly much: number; age: number }
interface Swing { at: number; speed: number }
const swing = (one: Swing, to: number, often: number, damp: number, dt: number): void => { const w = 6.2832 * often; one.speed += (w * w * (to - one.at) - 2 * damp * w * one.speed) * dt, one.at += one.speed * dt; };

export class Body {
  readonly skin: Skin;
  /** Where the joints are, x and y in turn, and how fast. */
  readonly at = new Float64Array(2 * JOINTS);
  private readonly go = new Float64Array(2 * JOINTS);
  /** The same towards whoever looks: only as it turns round it leaves the plane of the picture. */
  private readonly deep = new Float64Array(JOINTS);
  private readonly goDeep = new Float64Array(JOINTS);
  /** Where each joint looks: 0 to the right, half round to the left, and in between at whoever looks. The head is a spring. */
  private readonly round: Swing = { at: 0, speed: 0 };
  /** Where the head is to look, which comes softly. */
  private readonly rounds = new Float64Array(JOINTS);
  /** How far each joint leans to whoever looks in a turn, which way its back looks, and which way it goes on ahead there. */
  private readonly roll = new Float64Array(JOINTS);
  private readonly backs = new Float64Array(3 * JOINTS);
  private readonly ways = new Float64Array(3 * JOINTS);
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
  private keeps = 0;
  private readonly leans: Swing = { at: 0, speed: 0 };
  /** How far it lies over somebody: then its own jelly is only a veil. */
  private readonly covers = new Float32Array(ALONG);
  /** How far what swims in it has been left behind: heart and meals, and a little the eyes. Beside its place, in its widths. */
  readonly lags: readonly [Swing, Swing] = [{ at: 0, speed: 0 }, { at: 0, speed: 0 }];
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
  /** How soft it is, as many times as it should be. */
  jelly = 1;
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
  /** Which way each link of the spine went last. */
  private readonly links = new Float64Array(3 * JOINTS);

  /** Half as wide a mouth may open at most: no wider than the snout is, or all of a long one would be drawn in. */
  private readonly widest: number;
  constructor(skin: Skin, lead: Lead, dye: readonly [number, number, number]) {
    this.own = dye, this.skin = skin, this.widest = 0.8 * Math.max(...skin.radius.subarray(0, AROUND * Math.max(2, Math.round((0.45 / skin.long) * (ALONG - 1))))), this.size = { at: lead.width, speed: 0 }, this.wasX = lead.vx, this.wasY = lead.vy;
    for (let i = 0; i < JOINTS; i++) this.at[2 * i] = lead.x - ((i / (JOINTS - 1)) * this.long - this.ahead) * noseX(lead), this.at[2 * i + 1] = lead.y - ((i / (JOINTS - 1)) * this.long - this.ahead) * noseY(lead);
    this.round.at = Math.acos(clamp(lead.roll, -1, 1)), this.rounds.fill(this.round.at), this.frames();
    for (let i = 0; i < ALONG; i++) this.dye.set(dye, 3 * i);
  }
  get width(): number { return this.size.at; }
  /** From nose to tail as it is now. */
  get long(): number { return this.skin.long * this.width * (1 + this.stretch.at); }

  /** From its middle to its nose. */
  private get ahead(): number { return this.long * (this.skin.nose / this.skin.long); }

  /** Something so wide has gone in. */
  gulp(radius: number, dye: readonly [number, number, number], much = 0.3): void {
    this.meals.push({ age: 0, radius: Math.min(radius / this.width, 0.60), isIn: false });
    // The mouth stays open until it is through, and closes softly behind it.
    if (radius > 0.02) this.keeps = FEEL.meal.passes, this.gape = Math.max(this.gape, Math.min(0.40, 1.12 * radius / this.width + 0.03));
    else this.mouth.speed -= FEEL.mouth.snaps * 0.5;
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
  bump(x: number, y: number, hard: number): void {
    // Its flesh does the most of it, and softly.
    const much = hard * (1 - 0.75 * clamp(this.jelly));
    const [mx, my] = this.place(0.35), { ox, oy, ax, ay } = this.frame(0.35), dx = x - mx, dy = y - my, up = dx * ox + dy * oy, ahead = dx * ax + dy * ay, s = clamp(0.35 - ahead / this.long, 0.06, 0.8);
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
    for (let i = 0; i < JOINTS; i++) this.deep[i]! /= by, this.goDeep[i]! /= by;
    this.size.at /= by, this.size.speed /= by, this.wasX /= by, this.wasY /= by;
  }

  step(lead: Lead, dt: number): void {
    this.time += dt, this.slow = clamp(this.width ** -0.35, 0.25, 1.6);
    this.glow *= Math.exp(-dt / 1.1);
    const { bend, width } = lead, cos = noseX(lead), sin = noseY(lead);
    swing(this.size, width, FEEL.grows.often, FEEL.grows.damp, dt);
    const w = this.width, ax = (lead.vx - this.wasX) / (dt * w), ay = (lead.vy - this.wasY) / (dt * w), part = 1 - Math.exp(-dt / 0.03);
    this.wasX = lead.vx, this.wasY = lead.vy, this.pushX += (clamp(ax, -60, 60) - this.pushX) * part, this.pushY += (clamp(ay, -60, 60) - this.pushY) * part;
    const forward = this.pushX * cos + this.pushY * sin;
    swing(this.stretch, clamp(FEEL.long.much * forward, -0.16, FEEL.long.most), FEEL.long.often * this.slow, FEEL.long.damp, dt), this.stretch.at = clamp(this.stretch.at, -0.15, 0.36);
    const { over } = this;
    this.keeps = Math.max(0, this.keeps - dt);
    swing(this.mouth, over ? 1 - smooth(0.93, 1, over.part) : Math.max(lead.mouth, this.keeps > 0 ? 1 : 0), FEEL.mouth.often, FEEL.mouth.damp, dt), this.mouth.at = clamp(this.mouth.at, -0.30, 1.25);
    this.face += ((over ? 1 : 0) - this.face) * (1 - Math.exp(-dt / (over ? 0.05 : 0.13)));
    if (over) this.slides = mix(0.36, 0.60, smooth(0, 1, over.part));
    if (over) this.gape += (0.40 - this.gape) * (1 - Math.exp(-dt / 0.04));
    else if (lead.mouth > 0.02 && !this.keeps) this.gape += (Math.min(lead.gape, this.widest) - this.gape) * (1 - Math.exp(-dt / 0.02));
    swing(this.leans, over ? 0 : lead.mouth * clamp(lead.aims, -0.8, 0.8), 6, 0.6, dt);
    const aside = this.pushY * cos - this.pushX * sin;
    swing(this.flat, clamp(-FEEL.flat.much * Math.abs(aside) + 0.4 * FEEL.flat.much * Math.min(0, forward) * -1, -FEEL.flat.most, FEEL.flat.most), FEEL.flat.often * this.slow, FEEL.flat.damp, dt), this.flat.at = clamp(this.flat.at, -0.26, 0.20);
    swing(this.lags[0], clamp(-FEEL.inside.much * this.pushX * this.jelly, -FEEL.inside.most, FEEL.inside.most), FEEL.inside.often * this.slow, FEEL.inside.damp, dt), swing(this.lags[1], clamp(-FEEL.inside.much * this.pushY * this.jelly, -FEEL.inside.most, FEEL.inside.most), FEEL.inside.often * this.slow, FEEL.inside.damp, dt);
    this.rolls(lead, bend, dt);
    if (this.over) this.links.fill(0), this.pull(lead, dt);
    else this.bend(lead, dt);
    this.frames();
    this.fill();
    this.skins(dt);
    this.flows(dt);
  }

  /** The spine: its head is led, the rest hangs on, beats, and is held by the water. */
  private bend(lead: Lead, dt: number): void {
    const { at, go, deep, goDeep, rounds, links, width: w, slow } = this, { x, y, bend: turn } = lead, link = this.long / (JOINTS - 1), h = dt / SUBSTEPS, fast = Math.hypot(lead.vx, lead.vy) / w, { beat, stiff, water } = FEEL;
    const works = clamp(fast / 5 + 0.025 * Math.hypot(this.pushX, this.pushY)), much = mix(beat.least, beat.most, works), side = lead.roll < 0 ? -1 : 1, flips = clamp(Math.abs(this.round.speed) / 7);
    this.beat += 6.2832 * (beat.rest + beat.more * fast) * slow * dt;
    // The head swings a little against the tail. It goes up or down, and looks to a side.
    const pitch = lead.pitch - 0.10 * much * Math.sin(this.beat + 0.6), flat = Math.cos(pitch), aheadX = flat * Math.cos(this.round.at), aheadY = Math.sin(pitch), aheadZ = flat * Math.sin(this.round.at);
    for (let i = 0; i < STIFF; i++) {
      const back = (i / (JOINTS - 1)) * this.long - this.ahead, a = 2 * i, px = x - back * aheadX, py = y - back * aheadY, pz = -back * aheadZ;
      go[a] = (px - at[a]!) / dt, go[a + 1] = (py - at[a + 1]!) / dt, goDeep[i] = (pz - deep[i]!) / dt, at[a] = px, at[a + 1] = py, deep[i] = pz;
    }
    const climbs = side * clamp(turn, -6, 6);
    for (let n = 0; n < SUBSTEPS; n++) for (let i = STIFF; i < JOINTS; i++) {
      // `b` goes from the joint before to the one before that, towards the tail.
      const a = 2 * i, s = i / (JOINTS - 1);
      let bx = at[a - 2]! - at[a - 4]!, by = at[a - 1]! - at[a - 3]!, bz = deep[i - 1]! - deep[i - 2]!;
      const size = Math.hypot(bx, by, bz) || 1;
      bx /= size, by /= size, bz /= size;
      // Which way its back looks there: up, and backwards as it goes up steeply.
      const hx = Math.cos(rounds[i]!), hz = Math.sin(rounds[i]!), up = Math.sqrt(Math.max(0, 1 - by * by));
      let ox = by * hx, oy = up, oz = by * hz;
      const slip = ox * bx + oy * by + oz * bz;
      ox -= slip * bx, oy -= slip * by, oz -= slip * bz;
      const high = Math.hypot(ox, oy, oz) || 1;
      ox /= high, oy /= high, oz /= high;
      // How it would lie by itself: in a wave that runs back and grows, and bent into the turn.
      const curve = -(1.9 * much * s * s * Math.sin(this.beat - 6.2832 * beat.wave * s) + 0.22 * climbs * s) / (JOINTS - 1), c = Math.cos(curve), d = Math.sin(curve), tx = bx * c + ox * d, ty = by * c + oy * d, tz = bz * c + oz * d;
      const hard = 6.2832 * mix(stiff[0], stiff[1], (s - 0.3) / 0.7) * slow, k = hard * hard;
      let gx = go[a]! + k * (at[a - 2]! + tx * link - at[a]!) * h, gy = go[a + 1]! + k * (at[a - 1]! + ty * link - at[a + 1]!) * h, gz = goDeep[i]! + k * (deep[i - 1]! + tz * link - deep[i]!) * h;
      const along = gx * tx + gy * ty + gz * tz, keeps = Math.exp(-water[0] * mix(0.8, 1.5, s) * h), l = along * (Math.exp(-water[1] * h) - keeps);
      gx = l * tx + gx * keeps, gy = l * ty + gy * keeps, gz = l * tz + gz * keeps;
      let dx = at[a]! + gx * h - at[a - 2]!, dy = at[a + 1]! + gy * h - at[a - 1]!, dz = deep[i]! + gz * h - deep[i - 1]!;
      const far = Math.hypot(dx, dy, dz) || 1, most = FEEL.bends * mix(0.7, 1.25, s) * mix(1, FEEL.round.bends, flips), straight = (dx * bx + dy * by + dz * bz) / far;
      if (straight < Math.cos(most)) {
        // Too sharp: only as far as it can bend, to the same side.
        let ex = dx / far - straight * bx, ey = dy / far - straight * by, ez = dz / far - straight * bz;
        const off = Math.hypot(ex, ey, ez) || 1, e = Math.sin(most) / off, f = Math.cos(most);
        ex *= e, ey *= e, ez *= e, dx = f * bx + ex, dy = f * by + ey, dz = f * bz + ez;
      } else dx /= far, dy /= far, dz /= far;
      // It swings, and never snaps over.
      const old = 3 * i, wx = links[old]!, wy = links[old + 1]!, wz = links[old + 2]!, same = clamp(dx * wx + dy * wy + dz * wz, -1, 1), whip = FEEL.whips * slow * h;
      if (wx * wx + wy * wy + wz * wz > 0.5 && same < Math.cos(whip)) {
        let ex = dx - same * wx, ey = dy - same * wy, ez = dz - same * wz;
        const off = Math.hypot(ex, ey, ez) || 1, e = Math.sin(whip) / off, f = Math.cos(whip);
        ex *= e, ey *= e, ez *= e, dx = f * wx + ex, dy = f * wy + ey, dz = f * wz + ez;
      }
      links[old] = dx, links[old + 1] = dy, links[old + 2] = dz;
      const nx = at[a - 2]! + dx * link, ny = at[a - 1]! + dy * link, nz = deep[i - 1]! + dz * link;
      go[a] = (nx - at[a]!) / h, go[a + 1] = (ny - at[a + 1]!) / h, goDeep[i] = (nz - deep[i]!) / h, at[a] = nx, at[a + 1] = ny, deep[i] = nz;
    }
  }

  /** At each joint: which way it goes on ahead, and which way its back looks, with its lean. */
  private frames(): void {
    const { at, deep, rounds, roll, backs, ways } = this;
    for (let i = 0; i < JOINTS; i++) {
      const p = Math.max(0, i - 1), q = Math.min(JOINTS - 1, i + 1);
      let ax = at[2 * p]! - at[2 * q]!, ay = at[2 * p + 1]! - at[2 * q + 1]!, az = deep[p]! - deep[q]!;
      const size = Math.hypot(ax, ay, az) || 1;
      ax /= size, ay /= size, az /= size;
      const hx = Math.cos(rounds[i]!), hz = Math.sin(rounds[i]!), up = Math.sqrt(Math.max(0, 1 - ay * ay));
      let ox = -ay * hx, oy = up, oz = -ay * hz;
      const slip = ox * ax + oy * ay + oz * az;
      ox -= slip * ax, oy -= slip * ay, oz -= slip * az;
      const high = Math.hypot(ox, oy, oz) || 1;
      ox /= high, oy /= high, oz /= high;
      // To its side, the one that is turned to whoever looks.
      let bx = ay * oz - az * oy, by = az * ox - ax * oz, bz = ax * oy - ay * ox;
      const near = bz < 0 ? -1 : 1, c = Math.cos(roll[i]!), s = near * Math.sin(roll[i]!) * Math.abs(bz);
      bx *= s, by *= s, bz *= s;
      backs[3 * i] = c * ox + bx, backs[3 * i + 1] = c * oy + by, backs[3 * i + 2] = c * oz + bz, ways[3 * i] = ax, ways[3 * i + 1] = ay, ways[3 * i + 2] = az;
    }
  }
  private readonly is = { ox: 0, oy: 0, oz: 0, ax: 0, ay: 0, az: 0 };
  /** At a place from nose to tail: where its back looks (`o`) and where it goes on ahead (`a`). The same record each time. */
  frame(s: number): { readonly ox: number; readonly oy: number; readonly oz: number; readonly ax: number; readonly ay: number; readonly az: number } {
    const { backs, ways, is } = this, u = clamp(s) * (JOINTS - 1), i = 3 * Math.min(JOINTS - 2, Math.floor(u)), t = u - i / 3;
    is.ox = mix(backs[i]!, backs[i + 3]!, t), is.oy = mix(backs[i + 1]!, backs[i + 4]!, t), is.oz = mix(backs[i + 2]!, backs[i + 5]!, t);
    is.ax = mix(ways[i]!, ways[i + 3]!, t), is.ay = mix(ways[i + 1]!, ways[i + 4]!, t), is.az = mix(ways[i + 2]!, ways[i + 5]!, t);
    return is;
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
        const [px, py, pz] = prey.place(there), soon = 1 - Math.exp(-dt / 0.02);
        this.deep[i]! += (pz - this.deep[i]!) * soon, this.goDeep[i] = 0;
        const nx = at[a]! + (px - at[a]!) * soon, ny = at[a + 1]! + (py - at[a + 1]!) * soon;
        go[a] = (nx - at[a]!) / dt, go[a + 1] = (ny - at[a + 1]!) / dt, at[a] = nx, at[a + 1] = ny;
      } else for (let n = 0; n < SUBSTEPS; n++) {
        // What has not got there yet hangs on in line with the tail that it goes over.
        this.deep[i]! += (this.deep[i - 1]! - this.deep[i]!) * 0.15, this.goDeep[i] = 0;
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
  place(s: number): readonly [x: number, y: number, z: number] {
    const { at, deep } = this, u = clamp(s) * (JOINTS - 1), i = Math.min(JOINTS - 2, Math.floor(u)), t = u - i, a = Math.max(0, i - 1), b = i, c = b + 1, d = Math.min(JOINTS - 1, i + 2);
    const p = (A: number, B: number, C: number, D: number): number => 0.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t * t * t);
    return [p(at[2 * a]!, at[2 * b]!, at[2 * c]!, at[2 * d]!), p(at[2 * a + 1]!, at[2 * b + 1]!, at[2 * c + 1]!, at[2 * d + 1]!), p(deep[a]!, deep[b]!, deep[c]!, deep[d]!)];
  }

  /** It looks to the side that it swims to: its head flips round first, and the tail comes after it like a whip. And it leans into a turn. */
  private rolls(lead: Lead, turn: number, dt: number): void {
    const { roll, rounds, round, slow } = this, side = lead.roll < 0 ? -1 : 1, to = Math.acos(clamp(lead.roll, -1, 1));
    // The rules say how far round it is, in one soft movement. Nothing swings here by itself.
    round.speed = (to - round.at) / dt, round.at = to, rounds[0] = to;
    for (let i = 1; i < JOINTS; i++) rounds[i]! += (rounds[i - 1]! - rounds[i]!) * (1 - Math.exp((-dt * slow) / FEEL.round.late));
    const want = this.over ? 0 : clamp(FEEL.lean * turn * side, -0.5, 0.5);
    roll[0]! += (want - roll[0]!) * (1 - Math.exp(-FEEL.rolls * slow * dt));
    for (let i = 1; i < JOINTS; i++) roll[i]! += (roll[i - 1]! - roll[i]!) * (1 - Math.exp((-dt * slow * JOINTS) / FEEL.late / 6));
    const ways = [Math.sin(this.beat - 5.4) * 0.9, 0.4 * Math.sin(0.55 * this.beat) - 0.03 * (this.pushX * noseX(lead) + this.pushY * noseY(lead)), Math.sin(0.5 * this.beat + 1)] as const;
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

  /** Half as wide the meal is that has just got to the belly, in its widths, or 0. Told once. */
  lands(): number {
    for (const meal of this.meals) if (!meal.isIn && meal.age > 0.55 * FEEL.meal.goes) return (meal.isIn = true), meal.radius;
    return 0;
  }
  /** The ring of its lips just now: half as wide it is, and how far behind the nose it lies. */
  lips(): readonly [half: number, back: number] {
    const half = this.over ? 0 : clamp(this.mouth.at, 0, 1.1) * Math.min(0.40, this.gape), e = Math.min(EDGES - 1.01, half * EDGES), i = Math.floor(e), { edges } = this.skin;
    return [half, edges[i]! + (edges[i + 1]! - edges[i]!) * (e - i)];
  }
  /** How much there is of its meals on their way in at a place from nose to tail, about 0 to 1. Its flesh makes room for that. */
  lump(s: number): number {
    let sum = 0;
    for (const { age, radius } of this.meals) { const { goes, from, to } = FEEL.meal, t = age / goes, away = ((s - mix(from, to, 1 - (1 - clamp(t)) ** 1.7)) * this.skin.long) / (0.10 + 0.7 * radius); sum += radius * 2 * Math.exp(-away * away) * (1 - smooth(0.9, 1.8, t)); }
    return Math.min(1, sum);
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
      const s = i / (ALONG - 1), { ox, oy } = this.frame(s), hangs = feel.hangs * (1 - 0.55 * clamp(this.jelly)) * smooth(0.03, 0.2, s), across = -(this.pushX * ox + this.pushY * oy) * hangs * 9;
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
      if (u < least) { const soon = this.over || this.within ? u + (least - u) * 0.45 : u + (least - u) * 0.24; speed[j] = (soon - out[j]!) / dt * 0.5, (u = soon); }
      // The head is firmer: however far it was stretched, it does not swing back to a point.
      const low = this.over ? -0.18 : j < 6 * AROUND ? -0.05 : -0.24;
      if (u < low) u = low, speed[j] = 0;
      // Where nothing is behind it, it only swells softly, or a hard turn would draw it to a point.
      const high = Math.max(0.10 + 0.25 * this.strain, least);
      if (u > high && !this.over && this.bursts < 0) u = high + (u - high) * 0.72, speed[j]! *= 0.8;
      // And never faster than soft jelly goes, but for one that is pulled over somebody or bursts.
      if (!this.over && !this.within && this.bursts < 0) u = clamp(u, out[j]! - 0.95 * dt, out[j]! + 0.95 * dt);
      out[j] = Math.min(u, 3);
    }
  }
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
  write(to: Float32Array, row: number, fromX: number, fromY: number, off: Float32Array): void {
    const { out, dye, beat, fins, mouth } = this, wide = 4 * ALONG, first = row * BODY_ROWS * wide, w = this.width, slim = 1 / Math.sqrt(1 + (this.over ? 0 : this.stretch.at)), deep = FEEL.beat.deep * mix(0.5, 1, clamp(Math.hypot(this.go[0]!, this.go[1]!) / (4 * w)));
    // With its mouth open it turns a little to whoever looks, or one would see only the edge of it, and leans to where it goes.
    const faces = Math.max(0, mouth.at) * (0.35 + this.gape);
    for (let i = 0; i < ALONG; i++) {
      const s = i / (ALONG - 1), a = first + 4 * i, [x, y, z] = this.place(s), { ox, oy, oz, ax, ay, az } = this.frame(s), front = Math.max(0, 1 - s / 0.30) ** 2, lean = 0.42 * w * this.leans.at * front;
      to[a] = x + ox * lean - fromX, to[a + 1] = y + oy * lean - fromY, to[a + 2] = z + oz * lean + (this.over ? 0.34 : 0.05) * w * faces * front, to[a + 3] = w * mix(1, slim, smooth(0, 0.2, s));
      // The tail also beats to its sides, which one sees as it gets shorter and longer.
      const beats = w * deep * 0.45 * s * s * s * Math.sin(beat - 5.0 * s + 1.2);
      to[a]! += beats * (ay * oz - az * oy), to[a + 1]! += beats * (az * ox - ax * oz), to[a + 2]! += beats * (ax * oy - ay * ox);
      to[a + wide] = ox, to[a + wide + 1] = oy, to[a + wide + 2] = oz, to[a + wide + 3] = this.folds[i]!;
      to[a + 2 * wide] = dye[3 * i]!, to[a + 2 * wide + 1] = dye[3 * i + 1]!, to[a + 2 * wide + 2] = dye[3 * i + 2]!, to[a + 2 * wide + 3] = this.covers[i]!;
      // What the flesh does beside that: all of the station, and each place around it beside that.
      const o = 4 * (ALONG * (AROUND + 1) * row + i), dx = off[o]!, dy = off[o + 1]!, dz = off[o + 2]!;
      to[a]! += dx, to[a + 1]! += dy, to[a + 2]! += dz;
      for (let k = 0; k < AROUND; k++) { const b = a + (4 + k) * wide, p = o + 4 * ALONG * (k + 1), per = 1 / Math.max(0.11, this.skin.radius[AROUND * i + k]!); to[b] = out[AROUND * i + k]!, to[b + 1] = (off[p]! - dx) * per, to[b + 2] = (off[p + 1]! - dy) * per, to[b + 3] = (off[p + 2]! - dz) * per; }
    }
    const a = first + 3 * wide;
    to[a] = mouth.at, to[a + 1] = this.skin.long, to[a + 2] = fins[0]!.at, to[a + 3] = fins[1]!.at, to[a + 4] = fins[2]!.at, to[a + 5] = this.skin.nose, to[a + 6] = this.over ? 1 : 0, to[a + 7] = this.gape, to[a + 8] = this.time % 1000, to[a + 9] = this.flat.at, to[a + 10] = this.strain, to[a + 11] = Math.max(0, this.bursts), to[a + 12] = this.face, to[a + 13] = this.slides, to[a + 14] = Math.cos(this.round.at) < 0 ? -1 : 1, to[a + 15] = this.skin.edge;
    // How far its skin is out where the two eyes sit on the forehead.
    for (const [n, back] of [0, 0.28].entries()) { const i = Math.min(ALONG - 1, Math.round(((this.slides + back) / this.skin.long) * (ALONG - 1))); to[a + 18 + n] = this.skin.radius[AROUND * i + 2]!; }
    to[a + 16] = this.tucks, to[a + 17] = this.glow, to[a + 20] = this.lags[0].at * w, to[a + 21] = this.lags[1].at * w, [to[a + 22], to[a + 23]] = this.lips();
  }
}
const COS = Float32Array.from({ length: AROUND }, (_, k) => Math.cos((2 * Math.PI * k) / AROUND));
