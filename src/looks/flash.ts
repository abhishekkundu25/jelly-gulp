import type { Colour, Scene } from "../contract.ts";
import { ease } from "../core.ts";
import type { Patch } from "./draw.ts";

/** The light of the ember in the kraken. */
const EMBER: Colour = [1.0, 0.34, 0.12];
const WHITE: Colour = [1, 0.95, 0.82];
/** The one of a sock lasts so long, and rises softly: that is no blow. */
const SOCK = 0.401;
interface Flash { readonly x: number; readonly y: number; readonly size: number; readonly much: number; readonly light: Colour; readonly long: number; age: number }

/** Light that is there for a moment, for what does not happen all the time: somebody who is knocked, a sock, and most of all a burst. */
export function createFlashes() {
  const all: Flash[] = [];
  let still = 0, rises = 0, edge = { x: 0, y: 0, way: 0 };
  return ({ dt, events, truth: { you, view, pace, creatures } }: Scene): { readonly patches: Patch[]; /** How far time stands still, 0 to 1: then everything wet flashes. */ readonly still: number } => {
    if (events.some(({ kind }) => kind === "arrived")) all.length = 0;
    const add = (x: number, y: number, size: number, much: number, long: number, light: Colour): void => void all.push({ x, y, size, much, long, light, age: 0 });
    for (const event of events) {
      if (event.kind === "knock") add(event.x, event.y, 1.5 * (creatures.find(({ id }) => id === event.on)?.width ?? you.width), 0.55, 0.28, WHITE);
      else if (event.kind === "burst") add(event.x, event.y, 4.2 * event.width, 1.1, 0.42, WHITE);
      else if (event.kind === "sock" && event.state === "done") add(you.x, you.y, 1.9 * you.width, 0.34, SOCK, WHITE);
    }
    for (const one of all) one.age += dt;
    for (let i = all.length - 1; i >= 0; i--) if (all[i]!.age >= all[i]!.long) all.splice(i, 1);
    still += (1 - Math.min(1, pace) - still) * ease(dt, 0.045);
    // Where an arm of the kraken comes in the edge of the picture glows, from before one sees its tip until it reaches.
    const arm = creatures.find(({ bitten, mood }) => !!bitten && (mood === "hunts" || mood === "winds"));
    rises += ((arm ? 1 : 0) - rises) * ease(dt, 0.25);
    if (arm) {
      const cos = -Math.cos(arm.heading), sin = -Math.sin(arm.heading), px = arm.x - view.x, py = arm.y - view.y, far = Math.min(Math.abs(cos) < 1e-3 ? 1e9 : (Math.sign(cos) * 0.5 * view.wide - px) / cos, Math.abs(sin) < 1e-3 ? 1e9 : (Math.sign(sin) * 0.5 * view.tall - py) / sin);
      edge = { x: px + far * cos, y: py + far * sin, way: arm.heading + Math.PI / 2 };
    }
    const glow: Patch[] = rises > 0.02 ? [{ ...edge, wide: 6.5, high: 3.4, light: EMBER, much: 0.55 * rises }] : [];
    return { still, patches: glow.concat(all.map(({ x, y, size, much, light, long, age }) => { const part = age / long, wide = size * (0.55 + 0.65 * Math.sqrt(part)); return { x: x - view.x, y: y - view.y, wide, high: wide, way: 0, light, much: much * (1 - part) ** 1.6 * (long === SOCK ? Math.min(1, age / 0.07) : 1) }; })) };
  };
}
