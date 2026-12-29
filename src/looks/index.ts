import { softFish } from "../body/fish.ts";
import { BODY_ROWS, MOST_BODIES } from "../body/rows.ts";
import bodied from "../body/bodied.glsl?raw";
import cracks from "../body/cracks.glsl?raw";
import smile from "../body/smile.glsl?raw";
import solvedOne from "../body/solved.vert.glsl?raw";
import type { Layer, Scene, Shape } from "../contract.ts";
import { FLOATS, Mesh, type Gpu, type Uniforms } from "../picture/gl.ts";
import { beanShape } from "./plain.ts";
import jelly from "./jelly.frag.glsl?raw";
import many from "./many.vert.glsl?raw";

/** At most so many of one kind at once. */
const MOST = 160;

const MAKES: Readonly<Record<string, () => Shape>> = { you: softFish, fish: softFish, bean: beanShape };
const made = new Map<string, Shape>();
/** The skin of a kind at rest, the same one each time. The solver binds its lattice to it. */
export function shapeOf(kind: string): Shape {
  let shape = made.get(kind);
  if (!shape) made.set(kind, (shape = (MAKES[kind] ?? softFish)()));
  return shape;
}

/** Draws all creatures, each kind at once: those that bend by themselves. */
export function createCreatures(gpu: Gpu, shared: Uniforms): Layer {
  const pass = gpu.pass({ vertex: many, fragment: jelly, uniforms: shared, depth: true, over: true }), kinds = new Map<string, { mesh: Mesh; count: number; place: Float32Array; way: Float32Array; look: Float32Array; dye: Float32Array }>();
  function kindOf(id: string) {
    let kind = kinds.get(id);
    if (kind) return kind;
    const { position, normal, paint, index, loose } = shapeOf(id), mesh = new Mesh();
    mesh.send("position", position, 3).send("normal", normal, 3).send("paint", paint, 4).send("index", index, 1).send("place", loose ?? new Float32Array((2 * position.length) / 3), 2);
    kinds.set(id, (kind = { mesh, count: 0, place: new Float32Array(4 * MOST), way: new Float32Array(4 * MOST), look: new Float32Array(4 * MOST), dye: new Float32Array(4 * MOST) }));
    return kind;
  }
  // Those that are solved: src/body bends them.
  const rows = new Float32Array(4 * 32 * BODY_ROWS * MOST_BODIES), bodies = gpu.texture(32, BODY_ROWS * MOST_BODIES, { format: FLOATS, data: rows }), own = { ...shared, uBodies: { value: bodies }, uBody: { value: 0 }, uLook: { value: [0, 0, 0, 0] as number[] }, uDye: { value: [1, 1, 1, 0] as number[] } };
  const solvedPass = gpu.pass({ vertex: `precision highp float;\nprecision highp int;\n${bodied}\n${solvedOne}`, fragment: jelly.replace(/void main\(\) ?\{/, `${smile}\n${cracks}\nvoid main() {`), defines: { SOLVED: 1 }, uniforms: own, depth: true, over: true });
  /** Tail beats so far, by the number of the creature. */
  const beats = new Map<number, number>();
  return {
    draw({ dt, truth, water, bodies: { solved, rows: now, floating, torn } }: Scene) {
      const { view, sea: { look: { juices } }, you } = truth;
      for (const kind of kinds.values()) kind.count = 0;
      for (const one of [...truth.creatures, you]) {
        if (solved.has(one.id) || one.heldBy === you.id) continue;
        const kind = kindOf(one.kind), i = 4 * kind.count;
        if (kind.count >= MOST) continue;
        kind.count++;
        const beat = ((beats.get(one.id) ?? 6.28 * one.seed) + dt * (3 + (3.2 * one.speed) / one.width)) % 6283;
        beats.set(one.id, beat);
        // Whoever is in a belly floats there.
        const isIn = one.heldBy === you.id, part = Math.min(1, one.held), size = one.width * (isIn ? 1 - 0.55 * Math.max(0, one.held - 1) : 1);
        const x = isIn ? you.x + (one.x - you.x) * (1 - part) - part * 0.15 * you.width * Math.cos(you.heading) + 0.18 * you.width * Math.sin(2 * beat) * part : one.x, y = isIn ? you.y + (one.y - you.y) * (1 - part) : one.y;
        kind.place.set([x - view.x, y - view.y, size, one.roll], i);
        kind.way.set([Math.cos(one.heading + (water.tumbles.get(one.id) ?? 0)), Math.sin(one.heading + (water.tumbles.get(one.id) ?? 0)), one.bend, beat], i);
        kind.look.set([one.fit === "food" && !isIn ? 1 : 0, one.mouth, isIn ? one.held : 0, one.seed], i);
        kind.dye.set([...juices[one.colour]!, one.kind === "you" ? 1 : 0], i);
      }
      for (const one of floating) {
        const kind = kindOf(one.kind), i = 4 * kind.count;
        if (kind.count >= MOST) continue;
        kind.count++;
        kind.place.set([one.x - view.x, one.y - view.y, one.width, 1], i), kind.way.set([Math.cos(one.turn), Math.sin(one.turn), 0, 0], i), kind.look.set([-one.glow, one.round, 1 + 0.6 * one.melted, one.seed], i), kind.dye.set([...juices[one.colour]!, 0], i);
      }
      for (const { mesh, count, place, way, look, dye } of kinds.values()) {
        if (!count) continue;
        mesh.send("eachPlace", place, 4, 4 * count).send("eachWay", way, 4, 4 * count).send("eachLook", look, 4, 4 * count).send("eachDye", dye, 4, 4 * count);
        gpu.copies(pass, mesh, count);
      }
      rows.set(now), gpu.refill(bodies);
      // Whoever is within another one comes first, and you last.
      const host = truth.inside && truth.creatures.find(({ id }) => id === truth.inside!.by), order = [...truth.creatures.filter((one) => one !== host), you, ...(host ? [host] : [])];
      for (const one of order) {
        const row = solved.get(one.id)?.row;
        if (row === undefined || (one !== you && one.heldBy)) continue;
        own.uBody.value = row, own.uLook.value = [one.fit === "food" ? 1 : 0, one.mouth, 0, one.seed], own.uDye.value = [1, 1, 1, one === you ? 1 : 0];
        gpu.draw(solvedPass, kindOf(one.kind).mesh);
      }
      for (const { row, kind } of torn) own.uBody.value = row, own.uLook.value = [0, 0, 0, 0], own.uDye.value = [1, 1, 1, 0], gpu.draw(solvedPass, kindOf(kind).mesh);
      if (beats.size > 400) beats.clear();
    },
  };
}
