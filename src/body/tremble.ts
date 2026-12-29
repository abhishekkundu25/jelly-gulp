import type { GameEvent, Truth } from "../contract.ts";
import { clamp } from "../core.ts";

/** How often the small ones swing, how soon that dies, and how far at most: as a part of their height. */
const OFTEN = 4.2, DAMP = 0.09, MOST = 0.30;
interface Swing { at: number; speed: number; wasSpeed: number; seen: number }
/** Something that goes through the water from a place outwards, so fast, and shakes whoever it passes. */
interface Wave { readonly x: number; readonly y: number; readonly much: number; far: number; readonly reach: number }

/** The many that no solver moves are jelly all the same: they tremble as you come near, as they shoot off, and when a wave goes through them. */
export function createTrembles() {
  const all = new Map<number, Swing>(), waves: Wave[] = [], out = new Map<number, number>();
  let turn = 0, time = 0;
  return {
    /** How much taller each one is just now, below 0 how much flatter. */
    out: out as ReadonlyMap<number, number>,
    /** A wave from a place in the sea. `shake` is told whom of the large ones it passes. */
    wave(x: number, y: number, much: number, reach: number): void { waves.push({ x, y, much, far: 0, reach }); },
    step(dt: number, { you, creatures, giant }: Truth, events: readonly GameEvent[], soft: number, shake: (id: number, x: number, y: number, much: number) => void): void {
      turn++, time += dt;
      const h = dt / 2, w = 6.2832 * OFTEN;
      for (const event of events) if (event.kind === "burst") waves.push({ x: event.x, y: event.y, much: 1, far: 0, reach: 6 * event.width });
      const large = creatures.find(({ id }) => id === giant.id);
      for (const one of creatures) {
        let is = all.get(one.id);
        if (!is) all.set(one.id, (is = { at: 0, speed: 0, wasSpeed: one.speed, seen: turn }));
        is.seen = turn;
        if (one.heldBy) { is.at *= 0.9, is.speed *= 0.9; continue; }
        const dx = one.x - you.x, dy = one.y - you.y, gap = (Math.hypot(dx, dy) - 0.5 * (you.width + one.width)) / you.width, near = clamp(1.3 - gap) * clamp(0.3 + you.speed / (3 * you.width));
        // It cannot keep still as you come, and a jolt of its own makes it swing.
        let push = near * 9 * Math.sin(6.2832 * (OFTEN + 0.8 * one.seed) * time + 6.2832 * one.seed) - 0.5 * clamp((one.speed - is.wasSpeed) / (dt * one.width), -40, 40);
        if (large && one !== large) push += clamp(1.6 - (Math.abs(one.y - large.y) + 0.6 * Math.abs(one.x - large.x)) / large.width) * 10 * Math.sin(12 * time + one.x);
        is.wasSpeed = one.speed;
        for (const wave of waves) { const away = Math.hypot(one.x - wave.x, one.y - wave.y), was = wave.far; if (away > was && away <= was + dt * wave.reach * 2.5) { const much = wave.much * (1 - away / wave.reach); if (much > 0) is.speed += 7 * much, shake(one.id, wave.x, wave.y, much); } }
        for (let n = 0; n < 2; n++) is.speed += (push * soft - w * w * is.at - 2 * DAMP * w * is.speed) * h, is.at = clamp(is.at + is.speed * h, -MOST, MOST);
        out.set(one.id, is.at);
      }
      for (const wave of waves) { const away = Math.hypot(you.x - wave.x, you.y - wave.y); if (away > wave.far && away <= wave.far + dt * wave.reach * 2.5) shake(you.id, wave.x, wave.y, wave.much * (1 - away / wave.reach)); wave.far += dt * wave.reach * 2.5; }
      while (waves[0] && waves[0].far > waves[0].reach) waves.shift();
      if (turn % 120 === 0) for (const [id, { seen }] of all) if (seen < turn - 2) all.delete(id), out.delete(id);
    },
  };
}
