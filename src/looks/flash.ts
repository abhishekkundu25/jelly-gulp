import type { Colour, Scene } from "../contract.ts";
import { ease, mix } from "../core.ts";
import type { Patch } from "./draw.ts";

const WHITE: Colour = [1, 0.95, 0.82];
interface Flash { readonly x: number; readonly y: number; readonly size: number; readonly much: number; readonly light: Colour; readonly long: number; age: number }

/** Light that is there for a moment, for what does not happen all the time: a large mouthful, the fifth of a row, somebody who is knocked, a sock, and most of all a burst. */
export function createFlashes() {
  const all: Flash[] = [];
  let still = 0;
  return ({ dt, events, truth: { you, view, pace, creatures, sea: { look: { juices } } } }: Scene): { readonly patches: Patch[]; /** How far time stands still, 0 to 1: then everything wet flashes. */ readonly still: number } => {
    if (events.some(({ kind }) => kind === "arrived")) all.length = 0;
    const dyed = (colour: number): Colour => juices[colour]!.map((v, k) => mix(v ** 2.2, WHITE[k]!, 0.35)) as unknown as Colour, add = (x: number, y: number, size: number, much: number, long: number, light: Colour): void => void all.push({ x, y, size, much, long, light, age: 0 });
    for (const event of events) {
      if (event.kind === "gulp") event.isFeast ? add(you.x, you.y, 3.0 * you.width, 0.42, 0.7, WHITE) : event.weight > 0.6 && add(event.x, event.y, 1.8 * you.width, 0.5 * event.weight, 0.3, dyed(event.colour));
      else if (event.kind === "knock") add(event.x, event.y, 1.5 * (creatures.find(({ id }) => id === event.on)?.width ?? you.width), 0.55, 0.28, WHITE);
      else if (event.kind === "burst") add(event.x, event.y, 4.2 * event.width, 1.1, 0.42, WHITE);
      else if (event.kind === "sock" && event.state === "done") add(you.x, you.y, 2.6 * you.width, 0.9, 0.4, WHITE);
    }
    for (const one of all) one.age += dt;
    for (let i = all.length - 1; i >= 0; i--) if (all[i]!.age >= all[i]!.long) all.splice(i, 1);
    still += (1 - Math.min(1, pace) - still) * ease(dt, 0.045);
    return { still, patches: all.map(({ x, y, size, much, light, long, age }) => { const part = age / long, wide = size * (0.55 + 0.65 * Math.sqrt(part)); return { x: x - view.x, y: y - view.y, wide, high: wide, way: 0, light, much: much * (1 - part) ** 1.6 }; }) };
  };
}
