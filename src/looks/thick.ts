import type { Colour, Scene } from "../contract.ts";
import { mix } from "../core.ts";
import { AT, EACH, type Clouds } from "../water/index.ts";
import type { Shown } from "./draw.ts";

/** What lies beside a juice in the row of a sea's juices, so that a burst is never of one colour. That row goes round like a rainbow. */
function beside(own: Colour, juices: readonly Colour[], random: number): Colour {
  let at = 0, least = Infinity;
  juices.forEach((juice, i) => { const far = Math.hypot(...juice.map((v, k) => v - own[k]!)); if (far < least) (least = far), (at = i); });
  const step = random < 0.44 ? 0 : random < 0.66 ? 1 : random < 0.88 ? juices.length - 1 : 2, other = juices[(at + step) % juices.length]!;
  return step ? (own.map((v, k) => mix(v, other[k]!, 0.85)) as unknown as Colour) : own;
}

/** The clouds of juice in the water as soft spots that add up (splat.vert.glsl): where many are it is thick, and one body. */
export function createThick() {
  let place = new Float32Array(1200), dye = new Float32Array(1200);
  return ({ truth: { view, sea: { look: { juices } } }, water }: Scene): NonNullable<Shown["clouds"]> => {
    const { clouds: { data, count: many } } = water as Clouds;
    if (4 * many > place.length) place = new Float32Array(8 * many), dye = new Float32Array(8 * many);
    let count = 0;
    for (let n = 0; n < many; n++) {
      const a = EACH * n, part = data[a + AT.AGE]! / data[a + AT.LIFE]!, own = data[a + AT.OWN]!;
      // It spreads, and in the end it draws itself together to a drop and is gone.
      const size = data[a + AT.SIZE]! * (0.85 + 1.1 * Math.sqrt(part)) * (1 - part ** 4), x = data[a + AT.X]! - view.x, y = data[a + AT.Y]! - view.y, i = 4 * count;
      if (Math.abs(x) > 0.5 * view.wide + size || Math.abs(y) > 0.5 * view.tall + size) continue;
      const colour = beside([data[a + AT.RED]!, data[a + AT.RED + 1]!, data[a + AT.RED + 2]!], juices, (own * 7.31) % 1);
      place[i] = x, place[i + 1] = y, place[i + 2] = size, place[i + 3] = own;
      dye[i] = colour[0], dye[i + 1] = colour[1], dye[i + 2] = colour[2], dye[i + 3] = 0.62 * Math.min(1, 14 * part) * (0.55 + 0.9 * own), count++;
    }
    // And what flies about after somebody has burst (src/water/juice.ts).
    const { juice } = water as Clouds;
    if (juice.drops) {
      const more = juice.spots(view), all = 4 * (count + more.count);
      if (all > place.length) { const was = place, wasDye = dye; place = new Float32Array(2 * all), dye = new Float32Array(2 * all), place.set(was), dye.set(wasDye); }
      place.set(more.place.subarray(0, 4 * more.count), 4 * count), dye.set(more.dye.subarray(0, 4 * more.count), 4 * count), (count += more.count);
    }
    return { count, place, dye };
  };
}
