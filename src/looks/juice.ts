import type { Colour, GameEvent, Truth } from "../contract.ts";
import { POPS } from "../body/belly.ts";
import { clamp } from "../core.ts";
import type { Inside } from "./draw.ts";
import { light } from "./light.ts";

/** How it moves. Lengths in your widths, seconds. */
const FEEL = {
  /** Its surface lies so far beside your middle. */
  level: -0.10,
  /** How strongly a push counts beside its own weight, how often it swings, and how soon that dies. */
  push: 0.045, often: 1.9, damp: 0.13,
  /** The two longest waves: swings a second, how soon they die, what sets them off, and the most of it. */
  waves: [{ often: 2.9, damp: 0.10, much: 0.0045, most: 0.13 }, { often: 4.6, damp: 0.12, much: 0.0022, most: 0.055 }],
  /** A colour that comes in: from how wide to how wide it spreads, within how many seconds, and how long it is there. */
  blob: { from: 0.12, to: 0.62, spreads: 0.9, stays: 5.5, fresh: 0.55 },
} as const;
const MOST = 6;
interface Swing { at: number; speed: number }
interface Blob { x: number; y: number; vx: number; vy: number; age: number; much: number; readonly dye: Colour }
const swing = (one: Swing, to: number, often: number, damp: number, dt: number): void => { const w = 6.2832 * often; one.speed += (w * w * (to - one.at) - 2 * damp * w * one.speed) * dt, one.at += one.speed * dt; };

/** The juice in your belly: how its surface sloshes, and the colours that shoot into it. Only for the eye. */
export function createJuice() {
  const leanX: Swing = { at: 0, speed: 0 }, leanY: Swing = { at: 0, speed: 0 }, waves: readonly Swing[] = [{ at: 0, speed: 0 }, { at: 0, speed: 0 }], blobs: Blob[] = [];
  let vx = 0, vy = 0, pushX = 0, pushY = 0, turn = 1, isNew = true;
  return (dt: number, { you, view, sea: { look: { juices } } }: Truth, events: readonly GameEvent[]): Inside => {
    const goX = (you.speed * Math.cos(you.heading)) / you.width, goY = (you.speed * Math.sin(you.heading)) / you.width;
    if (events.some(({ kind }) => kind === "arrived")) isNew = true;
    if (dt > 0) {
      const part = 1 - Math.exp(-dt / 0.035), ax = isNew ? 0 : clamp((goX - vx) / dt, -90, 90), ay = isNew ? 0 : clamp((goY - vy) / dt, -90, 90);
      pushX += (ax - pushX) * part, pushY += (ay - pushY) * part, vx = goX, vy = goY, isNew = false;
      for (let left = dt; left > 1e-9; left -= 1 / 240) {
        const h = Math.min(left, 1 / 240);
        swing(leanX, clamp(FEEL.push * pushX, -0.75, 0.75), FEEL.often, FEEL.damp, h), swing(leanY, clamp(FEEL.push * pushY, -0.45, 0.8), FEEL.often, FEEL.damp, h);
        waves.forEach((wave, i) => { const { often, damp, much, most } = FEEL.waves[i]!; swing(wave, clamp(much * (i ? -pushY : pushX), -most, most), often, damp, h); });
      }
      for (const event of events) if (event.kind === "gulp") {
        const size = clamp(0.35 * (event.width / you.width) + 0.7 * event.weight, 0.25, 1);
        turn = -turn, blobs.push({ x: 0.34, y: -0.10, vx: -2.2 - 1.2 * size, vy: turn * (0.6 + 1.2 * size), age: -POPS, much: 0.75 + 0.5 * size, dye: light(juices[event.colour]!) });
        if (blobs.length > MOST) blobs.shift();
      }
      // A sip of the juice that hangs in the water.
      for (const event of events) if (event.kind === "sip") { blobs.push({ x: 0.5, y: 0, vx: -2, vy: 0.4, age: 0, much: 0.5, dye: light(juices[event.colour]!) }); if (blobs.length > MOST) blobs.shift(); }
      for (const blob of blobs) {
        const before = blob.age;
        if ((blob.age += dt) < 0) continue;
        // It pops: all of the juice jumps.
        if (before < 0) waves[0]!.speed += 2.6 * blob.much, waves[1]!.speed -= 1.5 * blob.much, leanY.speed -= 2.0 * blob.much;
        // It shoots in, is slowed down, and then goes round with all the rest.
        const quiet = Math.exp(-4.2 * dt), dx = blob.x - 0.18, dy = blob.y + 0.12;
        blob.vx = blob.vx * quiet + (-0.7 * dy - 0.9 * dx - 0.05 * pushX) * dt, blob.vy = blob.vy * quiet + (0.7 * dx - 1.3 * dy) * dt, blob.x += blob.vx * dt, blob.y += blob.vy * dt;
        blob.x = clamp(blob.x, -0.35, 0.75), blob.y = clamp(blob.y, -0.42, 0.25);
      }
      while (blobs[0] && blobs[0].age > FEEL.blob.stays) blobs.shift();
    }
    const upX = leanX.at, upY = 1 + leanY.at, long = Math.hypot(upX, upY) || 1, { from, to, spreads, stays, fresh } = FEEL.blob, numbers: number[] = [], dyes: number[] = [];
    for (let i = 0; i < MOST; i++) {
      const blob = blobs[i];
      if (!blob) { numbers.push(0, 0, 1, 0), dyes.push(0, 0, 0, 0); continue; }
      const { x, y, age, much, dye } = blob;
      numbers.push(x, y, age < 0 ? from : from + (to - from) * (1 - Math.exp(-age / (0.4 * spreads))), much * clamp(12 * age) * (1 - (age / stays) ** 2)), dyes.push(...dye, Math.exp(-Math.max(age, 0) / fresh));
    }
    // The middle of the belly lies a little behind the middle of the head.
    return { level: [you.x - view.x + 0.10 * you.width * Math.cos(you.heading), you.y - view.y + 0.10 * you.width * Math.sin(you.heading), you.width, FEEL.level], slosh: [upX / long, upY / long, clamp(waves[0]!.at, -0.16, 0.16), clamp(waves[1]!.at, -0.09, 0.09)], blobs: numbers, dyes };
  };
}
