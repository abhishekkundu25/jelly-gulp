import { Form, type Dye } from "./form.ts";

/** A cluster of rock candy: six-sided crystals with blunt tips that lean out of one foot. */
export function candy(): Form {
  const form = new Form(), DYES: readonly Dye[] = [[255, 158, 196], [196, 220, 255], [255, 216, 160]];
  for (const [i, [x, lean, high, wide]] of ([[-0.42, 0.42, 0.95, 0.15], [0.46, -0.46, 0.85, 0.14], [-0.16, 0.14, 1.45, 0.19], [0.22, -0.12, 1.20, 0.17], [-0.62, 0.70, 0.55, 0.12], [0.62, -0.74, 0.50, 0.11], [0.02, 0.02, 0.80, 0.22]] as const).entries()) {
    const at = (k: number, up: number, r: number): [number, number, number] => { const w = (Math.PI / 3) * k + 0.35 + i, a = r * Math.cos(w), z = r * Math.sin(w); return [x + a * Math.cos(lean) - up * Math.sin(lean), up * Math.cos(lean) + a * Math.sin(lean) - 0.10, z]; };
    for (let k = 0; k < 6; k++) {
      if (Math.sin((Math.PI / 3) * (k + 0.5) + 0.35 + i) < -0.05) continue;
      form.facet([at(k, 0, wide), at(k + 1, 0, wide), at(k + 1, high, wide), at(k, high, wide)], { dye: DYES[i % 3]! });
      form.facet([at(k, high, wide), at(k + 1, high, wide), at(k + 1, high + 0.7 * wide, 0.42 * wide), at(k, high + 0.7 * wide, 0.42 * wide)], { dye: DYES[(i + 1) % 3]! });
    }
    form.facet([0, 1, 2, 3, 4, 5].map((k) => at(k, high + 0.7 * wide, 0.42 * wide)), { dye: DYES[i % 3]! });
  }
  return form;
}
