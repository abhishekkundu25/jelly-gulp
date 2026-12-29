import type { Colour } from "../contract.ts";
import { clamp, smooth } from "../core.ts";
import { light } from "../looks/light.ts";
import type { Body } from "./body.ts";
import type { Exports } from "./flesh.ts";
import { ALONG, AROUND } from "./skin.ts";

// The juice in your clear belly (native/src/juice.rs): it lies in the frame of the body, and what the body does comes in as forces.

/** The map of it that the picture gets: so many points, and the place that they lie over, in widths: how far behind the nose, and how high. */
export const JUICE = { wide: 64, high: 56, left: -0.06, low: -0.65, across: 1.5, up: 1.3, bubbles: 16 } as const;
const STATIONS = 32;
export const FEEL = {
  /** How hard it is drawn down, widths a second twice, and how much of what the body does it feels. */
  falls: 26, feels: 1.0, most: 70,
  /** How much of the room is the wall of jelly. */
  wall: 0.86,
  /** So full it is at first, as a part of the belly, and it goes back to that; it is never fuller than `most`, whatever was eaten. */
  rests: 0.27, fullest: 0.36,
  /** So many drops come with a meal for its size, and so quickly the rest is drunk, drops a second. */
  meal: 700, least: 50, drinks: 40,
  /** A jet takes so much of it out, within so many seconds, and after that it comes back in so many. */
  squirts: 0.62, goes: 1.5, comes: 2.6,
} as const;

export class Juice {
  readonly map: Uint8Array;
  readonly bubbles: Float32Array;
  /** How fresh the last meal in it is, 0 to 1. */
  fresh = 0;
  /** Where its front is behind the nose, and how far it has drawn back from the mouth, 0 to 1. */
  readonly front: [number, number] = [0, 0];
  private drawn = 0;
  /** Where up is on the straight body, from the nose backwards and to its back. */
  readonly up: [number, number] = [0, 1];
  private readonly forces: Float32Array;
  private readonly above: Float32Array;
  private readonly below: Float32Array;
  private vx = 0; private vy = 0; private vz = 0; private x = 0; private y = 0; private z = 0;
  private px = 0; private py = 0;
  private wx = 0; private wy = 0; private wz = 0; private turn = 0; private round = 0;
  /** How much of it a jet has taken, 0 to 1, and drops that are still to come back. */
  private gone = 0; private back = 0;
  private isNew = true; private count = 0; private thirst = 0; private room = 1;

  private readonly code: Exports;

  constructor(code: Exports) {
    this.code = code;
    const floats = (of: number, length: number): Float32Array => new Float32Array(code.memory.buffer, code.juice_address(of), length);
    this.map = new Uint8Array(code.memory.buffer, code.juice_address(0), 4 * JUICE.wide * JUICE.high), this.forces = floats(1, 11), this.above = floats(2, STATIONS), this.below = floats(3, STATIONS), this.bubbles = floats(4, 4 * JUICE.bubbles);
  }

  /** The belly of this body, with your own juice in it: two sorts of honey. */
  fill(body: Body): void {
    const { skin } = body, { forces, above, below } = this, most = 0.60 * skin.long;
    for (let i = 0; i < STATIONS; i++) {
      // Its room is that of the body, but for a wall of jelly, and round at its end.
      const u = ((i / (STATIONS - 1)) * most) / skin.long * (ALONG - 1), a = Math.min(ALONG - 2, Math.floor(u)), t = u - a, at = (k: number): number => skin.radius[AROUND * a + k]! * (1 - t) + skin.radius[AROUND * (a + 1) + k]! * t, s = i / (STATIONS - 1), ends = Math.sqrt(clamp(1 - smooth(0.62, 1, s) ** 2, 0.02));
      above[i] = FEEL.wall * at(0) * ends - 0.01, below[i] = -FEEL.wall * at(6) * ends + 0.01;
    }
    forces[7] = 0.055, forces[8] = most - 0.02, forces[9] = most, this.isNew = true;
    // Four drops fill a cell of 0.05.
    this.room = 0;
    for (let i = 0; i < STATIONS; i++) this.room += (((above[i]! - below[i]!) * most) / (STATIONS - 1)) * 1600;
    this.code.juice_empty(), this.code.juice_pour(0.6 * FEEL.rests * this.room, 0.42 * most, -0.12, 0.30, 0, 1.0, 0.74, 0.30), (this.count = this.code.juice_pour(0.4 * FEEL.rests * this.room, 0.5 * most, -0.05, 0.22, 0, 1.0, 0.56, 0.36));
    this.isNew = true;
  }

  /** A meal bursts in there: its colour shoots through the juice, with air. `x` and `y` on the straight body, `size` in widths. */
  pop(x: number, y: number, size: number, own: Colour): void {
    const dye = light(own);
    this.fresh = 1;
    this.count = this.code.juice_pour(Math.round(FEEL.least + FEEL.meal * size * size), x, y, 0.10 + 0.32 * size, 2.6 + 5 * size, ...dye);
    this.code.juice_blow(Math.round(3 + 12 * size), x, y, 0.3 + 0.4 * size, 0.02 + 0.045 * size);
  }

  /** The body has just taken a step of the rules. */
  feels(body: Body, dt: number, own: Colour): void {
    // How fast and how hard is told by the time that has gone: without any there is nothing to feel (the same in `juice_step`).
    if (!(dt > 0)) return;
    const { forces } = this, w = body.width, s = 0.30, [x, y, z] = body.place(s), { ox, oy, oz, ax, ay, az } = body.frame(s);
    if (this.isNew) this.x = x, this.y = y, this.z = z, this.vx = this.vy = this.vz = 0, this.wx = ax, this.wy = ay, this.wz = az, this.px = this.py = 0, this.turn = this.round = 0, this.isNew = false;
    // Somewhere else all of a sudden: that is no throw.
    if (Math.hypot(x - this.x, y - this.y) > 0.5 * w) this.x = x, this.y = y, this.z = z, this.vx = this.vy = this.vz = 0;
    const soon = 1 - Math.exp(-dt / 0.025), vx = (x - this.x) / (dt * w), vy = (y - this.y) / (dt * w), vz = (z - this.z) / (dt * w), gx = (vx - this.vx) / dt, gy = (vy - this.vy) / dt, gz = (vz - this.vz) / dt;
    this.x = x, this.y = y, this.z = z, this.vx = vx, this.vy = vy, this.vz = vz;
    // Backwards along the body is x there, and its back y. It falls down, and stays behind.
    const most = FEEL.most, back = clamp(FEEL.feels * (gx * ax + gy * ay + gz * az), -most, most) + FEEL.falls * ay, up = -clamp(FEEL.feels * (gx * ox + gy * oy + gz * oz), -most, most) - FEEL.falls * oy;
    this.px += (back - this.px) * soon, this.py += (up - this.py) * soon;
    // How it turns: in the plane of its back, and round past whoever looks.
    const dx = -(ax - this.wx) / dt, dy = -(ay - this.wy) / dt, dz = -(az - this.wz) / dt, turn = clamp(dx * ox + dy * oy + dz * oz, -9, 9), aside = Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - turn * turn)), was = this.turn;
    this.wx = ax, this.wy = ay, this.wz = az, this.turn += (turn - this.turn) * soon, this.round += (Math.min(12, aside) - this.round) * soon;
    forces[0] = this.px, forces[1] = this.py, forces[2] = this.turn, forces[3] = clamp((this.turn - was) / dt, -90, 90), forces[4] = this.round, forces[5] = s * body.skin.long, forces[6] = 0;
    // Before an open mouth it draws back, in one surface, and comes again behind the meal.
    const [half, edge] = body.lips(), from = 0.055 + (half > 0.02 ? edge + 0.55 * half : 0);
    forces[7]! += clamp(from - forces[7]!, -1.6 * dt, 3.5 * dt), this.drawn = clamp((forces[7]! - 0.055) / 0.12), forces[10] = 2.4 * this.drawn, this.front[0] = forces[7]!, this.front[1] = this.drawn;
    this.code.juice_step(dt, 1);
    this.gone = clamp(this.gone + dt * (body.dash > 0.02 ? body.dash / FEEL.goes : -1 / FEEL.comes));
    const rests = FEEL.rests * (1 - FEEL.squirts * this.gone), lacks = rests - this.count / this.room;
    // What has gone comes back little by little, in the colour that you have.
    if (body.dash < 0.02 && lacks > 0.01 && (this.back += (dt * FEEL.rests * FEEL.squirts * this.room) / FEEL.comes) > 8) (this.count = this.code.juice_pour(8, 0.30 * body.skin.long, -0.08, 0.10, 0.6, ...light(own))), (this.back = 0);
    this.fresh *= Math.exp(-dt / 0.5), this.thirst += dt * ((body.dash > 0.02 ? 9 : 1) * FEEL.drinks * clamp((this.count / this.room - rests) / 0.08) + 6 * Math.max(0, this.count - FEEL.fullest * this.room));
    if (this.thirst > 4) { const sip = Math.floor(this.thirst); (this.count = this.code.juice_drink(sip)), (this.thirst -= sip); }
    const size = Math.hypot(ay, oy) || 1;
    this.up[0] = -ay / size, this.up[1] = oy / size;
  }
  /** A sip from the water. */
  sip(own: Colour): void { this.count = this.code.juice_pour(16, 0.18, -0.05, 0.05, 1.5, ...light(own)); }
  show(): void { this.code.juice_show(); }
}
