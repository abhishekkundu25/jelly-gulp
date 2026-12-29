import { clamp, ease } from "../../core.ts";
import { type Dye, mixed } from "../../looks/form.ts";
import { shrimp } from "../../looks/shrimp.ts";
import { quick } from "../../rules/numbers.ts";
import { groundAt } from "../../seas/ground.ts";
import type { Find, Piece, Play, Where } from "../find.ts";
import { FEAST } from "../find.ts";

/**
 * Widths, seconds, and speeds for `quick`: it leaps along at more than three times the pace of the others, and after so many seconds in the picture it is off.
 * Whoever comes `near` makes it run, and so often it slips away from
 * right before their nose. After that it is out of breath: only who follows it gets it.
 */
const HOP = { wide: 0.92, far: 3.3, high: 3.9, falls: 11, sinks: 3.6, rests: [0.10, 0.28], stays: 12, slips: 3, before: 1.0, off: 10, apart: 0.55, near: 5, runs: 1.55 } as const;
const HONEY: Dye = [255, 158, 14], CREAM: Dye = [255, 226, 120], WARM = [1.10, 0.46, 0.03] as const, GLINT = [1.0, 0.80, 0.42] as const;

/** A shrimp wrapped in gold: honey below and cream on its back. */
function golden() {
  const form = shrimp();
  return form.changed(() => { /* The shrimp is there already. */ }, () => {
    const { colour, position, place } = form;
    for (let i = 0; i < colour.length / 4; i++) {
      if (colour[4 * i]! < 40 || place[4 * i + 1]! > 2.5) continue;
      const dye = mixed(HONEY, CREAM, clamp(0.5 + 0.9 * position[3 * i + 1]!) ** 2);
      for (let k = 0; k < 3; k++) colour[4 * i + k] = dye[k]!;
      colour[4 * i + 3] = 0, place[4 * i + 2] = Math.max(place[4 * i + 2]!, place[4 * i + 1]! < 0.5 ? 0.22 : 0);
    }
  });
}
function begins({ truth, random, side }: Where): Play {
  const w = HOP.wide, own = quick(w), { view } = truth;
  let x = view.x + side * (0.5 * view.wide + 1), y = groundAt(x) + 0.45 * w, vx = 0, vy = 0, rests = 0, goes = -side, roll = goes, seen = 0, slips = 0, slipped = 9, part = 0, isGone = false, you = truth.you;
  /** A little gold dust stays behind after each leap. */
  const dust: { x: number; y: number; age: number }[] = [];
  const play = {
    get x() { return x; }, get y() { return y; }, get part() { return part; }, get isGone() { return isGone; },
    step(dt: number, { you: me, view }: Where["truth"], _: unknown, __: unknown, since: number): void {
      you = me;
      for (const one of dust) one.age += dt;
      while (dust.length && dust[0]!.age > 0.9) dust.shift();
      if (since >= 0) {
        // Three glad rounds about you, and then up and away.
        const t = since / FEAST, a = -1.2 + 13 * t * (1 - 0.25 * t), r = (0.95 + 0.25 * Math.sin(9 * since)) * me.width + 0.5, up = 5 * me.width * Math.max(0, t - 0.72) ** 1.5, toX = me.x + r * Math.cos(a), toY = me.y + 0.62 * r * Math.sin(a) + 12 * up, k = ease(dt, 0.07);
        roll += (Math.sign(-Math.sin(a)) - roll) * ease(dt, 0.06), x += (toX - x) * k, y += (toY - y) * k;
        if (!dust.length || dust.at(-1)!.age > 0.07) dust.push({ x, y, age: 0 });
        return;
      }
      const off = x - view.x, dx = me.x - x, dy = me.y - y, near = Math.hypot(dx, dy) - 0.5 * me.width, ground = groundAt(x) + 0.42 * w, isDown = y <= ground + 0.02;
      if (Math.abs(off) < 0.5 * view.wide) seen += dt;
      const isOff = seen > HOP.stays, isTired = slips >= HOP.slips && !isOff;
      // Just before somebody has it, it is off to the free side: over them, or below them along the ground.
      if ((slipped += dt) > HOP.apart && !isTired && near < HOP.before) {
        const isAbove = dy < 0.5 * me.width;
        slips++, slipped = 0, goes = me.vx * goes < 0 ? goes : -goes, vx = goes * HOP.off * own, vy = isAbove ? 0.75 * HOP.off * own : 0, rests = 0, y = Math.max(y, ground + 0.03), dust.push({ x, y, age: 0 });
      }
      if (!isOff && Math.abs(off) > 0.36 * view.wide) goes = -Math.sign(off);
      if (isOff && Math.abs(off) > 0.5 * view.wide + 1.5) isGone = true;
      if (isDown) {
        y = Math.max(y, ground), vx *= 1 - ease(dt, 0.04), vy = Math.max(0, vy);
        if ((rests -= dt) < 0) {
          const runs = near < HOP.near;
          if (runs) goes = -Math.sign(dx) || goes;
          vx = goes * (isTired ? 0.6 : runs ? HOP.runs : 0.85 + 0.3 * random()) * HOP.far * own, vy = HOP.high * (0.8 + 0.4 * random()) * own;
          rests = HOP.rests[0] + (HOP.rests[1] - HOP.rests[0]) * random() + (isTired ? 0.35 : 0), dust.push({ x, y: y - 0.2, age: 0 });
        }
      } else vy = Math.max(-HOP.sinks * own, vy - HOP.falls * own * dt);
      if (!isDown && (!dust.length || dust.at(-1)!.age > 0.10)) dust.push({ x: x - 0.2 * goes, y, age: 0.15 });
      x += vx * dt, y = Math.max(ground, y + vy * dt), roll += ((Math.sign(vx) || roll) - roll) * ease(dt, 0.05);
      // Whoever touches it has it, with the mouth or anywhere.
      if (!me.heldBy && slipped > 0.4 && near < 0.40 * w + 0.12 * me.width) part = 1;
    },
    pieces(time: number, since: number): Piece[] {
      const size = since < 0 ? w : w * (1 + 0.25 * Math.sin(Math.min(1, since / 0.5) * Math.PI)) * Math.min(1, 5 * (1 - since / FEAST));
      return [
        ...dust.map(({ x, y, age }, i) => ({ kind: "sprinkle", x: x + 0.2 * Math.sin(7 * i), y: y + 0.45 * age, width: 0.20 * (1 - age / 0.9), dye: [1, 0.82, 0.30] as const, isFirm: true })),
        { kind: "golden-shrimp", x, y, width: size, pitch: clamp(0.16 * vy, -0.5, 0.6) * (since < 0 ? 1 : 0), roll, beat: 16 * time, gold: 1, heart: WARM, isBefore: since >= 0 && y < you.y },
      ];
    },
    shines: (time: number) => [{ x, y, size: 3.0, much: 0.55 + 0.25 * Math.sin(9 * time), light: GLINT }],
  };
  return play;
}
export const find: Find = {
  kinds: { "golden-shrimp": { make: golden, tall: 1.05, shows: 0.30, heart: [0.1, 0.1, 0.5] } }, begins,
  sits: (time) => { const hop = Math.abs(Math.sin(2.6 * time)) ** 0.7 * (Math.sin(0.65 * time) > 0.2 ? 1 : 0); return [{ kind: "golden-shrimp", x: 0, y: -0.02 + 0.16 * hop, width: 0.84, beat: 5 * time, pitch: 0.12 * hop, gold: 0.25, heart: WARM }]; },
};
