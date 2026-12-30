import type { Creature } from "../contract.ts";
import { clamp, ease, smooth, wrap } from "../core.ts";
import type { Drawn } from "./draw.ts";

/**
 * Small ones of a shoal are drawn a little apart from each other and from large dark ones, where they would lie on one another, and the farther from you the later they turn: so one can follow
 * where each goes. Near your mouth each is where it is.
 */
export function createShoals() {
  /** Beside where it is, and how it lies. */
  const known = new Map<number, { x: number; y: number; pitch: number; roll: number; seen: number }>();
  let turn = 0;
  return (all: Drawn[], who: readonly Creature[], large: readonly Drawn[], { x: atX, y: atY, width: wide }: Drawn, dt: number): void => {
    turn++;
    const its = who.map(({ id, pitch, roll }) => { let is = known.get(id); if (!is) known.set(id, (is = { x: 0, y: 0, pitch, roll, seen: turn })); is.seen = turn; return is; }), dark = large.filter(({ cold }) => cold > 0.5);
    for (const [i, one] of all.entries()) {
      const is = its[i]!, { speed, width, pitch, roll } = who[i]!, far = Math.hypot(one.x - atX, one.y - atY) / wide, x = one.x + is.x, y = one.y + is.y, late = ease(dt, 0.001 + 0.10 * (0.4 + 1.2 * who[i]!.seed) * clamp(far - 1.1, 0, 4));
      let byX = 0, byY = 0;
      const from = (toX: number, toY: number, room: number): void => { const dx = (x - toX) / (1.8 * room), dy = (y - toY) / room, off = Math.hypot(dx, dy); if (off < 1 && off > 0) byX += (dx / off) * (1 - off), byY += (dy / off) * (1 - off); };
      for (const [k, other] of all.entries()) if (k !== i) from(other.x + its[k]!.x, other.y + its[k]!.y, 1.7 * width);
      for (const other of dark) from(other.x, other.y, 0.7 * other.width);
      const swims = clamp(2 * speed / width - 0.4), most = 3.6 * width, less = Math.exp(-1.2 * dt);
      is.x = clamp(is.x * less + 14 * width * byX * swims * dt, -most, most), is.y = clamp(is.y * less + 14 * width * byY * swims * dt, -most, most);
      is.pitch += wrap(pitch - is.pitch) * late, is.roll += (roll - is.roll) * late;
      const much = smooth(1.0, 1.9, far);
      all[i] = { ...one, x: one.x + much * is.x, y: one.y + much * is.y, heading: is.roll < 0 ? Math.PI - is.pitch : is.pitch, roll: is.roll };
    }
    if (turn % 300 === 0) for (const [id, { seen }] of known) if (seen < turn - 2) known.delete(id);
  };
}
