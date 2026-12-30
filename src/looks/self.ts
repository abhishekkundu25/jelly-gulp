import type { Colour } from "../contract.ts";
import { clamp, mix, smooth } from "../core.ts";
import { formOf, made, type Look } from "./forms.ts";
import { skinning, type Skin } from "./shapes.ts";

/** What you are: a form, how far grown up in it, 0 to 1, and how far you have gone over into the next one. */
export interface Self { readonly form: number; readonly grown: number; readonly part: number; /** How far a light has run through you as you have come into the next place, and 0 most of the time. */ readonly rises: number; /** The colour of whoever melts in you just now. */ readonly tide?: Colour }
/** All of it that the chip is told: the light of your form, which goes over too. */
export interface Lit { readonly skin: Colour; readonly shimmer: readonly number[]; readonly traits: readonly number[]; readonly gift: readonly number[]; readonly shines: number; /** So high its trunk is where 1 is the length of its front. */ readonly tall: number }

/** Two shapes with the same points, and when each point goes from the one to the other. */
interface Pair { readonly from: Skin; readonly to: Skin; readonly begins: Float32Array | null; /** What both forms have gets another colour on the way. */ readonly isDyed?: boolean }
/** A fin that opens needs so much of the whole time, and its tip comes so much later than its foot. An old one begins to fold so late. */
const OPENS = 0.60, TIPS = 0.30, FOLDS = 0.40, /** Milliseconds for that with each picture. */ MUCH = 0.5;

export function createSelf() {
  let pair: Pair | null = null, name = "", at = -1, made_ = 0, moved = 0;
  const position = { of: new Float32Array(0) }, normal = { of: new Float32Array(0) }, loose = { of: new Float32Array(0) }, paint = { of: new Uint8Array(0) };
  /** The shapes at both ends of what you go through as a form: young and grown up, and then this one and the young next one, each with the fins of both, folded or not. */
  const ENDS = {
    young: (n: number) => { const one = { look: formOf(n), there: 1, grown: 0 }; return [[one], one] as const; },
    old: (n: number) => { const one = { look: formOf(n), there: 1, grown: 1 }; return [[one], one] as const; },
    leaves: (n: number) => { const one = { look: formOf(n), there: 1, grown: 1 }; return [[one, { look: formOf(n + 1), there: 0, grown: 0 }], one] as const; },
    arrives: (n: number) => { const next = { look: formOf(n + 1), there: 1, grown: 0 }; return [[{ look: formOf(n), there: 0, grown: 1 }, next], next] as const; },
  } as const;
  type End = readonly [which: keyof typeof ENDS, n: number];
  const keyOf = ([which, n]: End): string => `${which} ${formOf(n).name} ${formOf(n + 1).name}`, ends = new Map<string, Skin>();
  function* endsWith([which, n]: End): Generator<void, Skin> { const [all, whose] = ENDS[which](n); return yield* skinning(made(all, whose), 1.08 * whose.look.high); }
  /** The one that is being made. */
  let open: { readonly key: string; readonly goes: Generator<void, Skin> } | null = null;
  /** Goes on with one for so many milliseconds. */
  function makes(end: End, much: number): void {
    const key = keyOf(end), start = performance.now();
    if (open?.key !== key) open = { key, goes: endsWith(end) };
    do { const { done, value } = open.goes.next(); if (done) return ends.set(key, value), void (open = null); } while (performance.now() - start < much);
  }
  const endOf = (...end: End): Skin => { const key = keyOf(end); if (!ends.has(key)) makes(end, Infinity); return ends.get(key)!; };
  /** Each of them takes some milliseconds, so they are made long before, a little with each picture. Those of forms that are over go. */
  function ahead(n: number): void {
    const wanted: readonly End[] = [["young", n], ["old", n], ["leaves", n], ["arrives", n], ["young", n + 1], ["old", n + 1]], next = wanted.find((end) => !ends.has(keyOf(end)));
    if (next) makes(next, MUCH);
    else if (ends.size > wanted.length) for (const key of ends.keys()) if (!wanted.some((end) => keyOf(end) === key)) ends.delete(key);
  }
  function pairOf({ form, part }: Self): Pair {
    if (!part) return { from: endOf("young", form), to: endOf("old", form), begins: null };
    // The others are half open before the old fins go into their feet: you are never without.
    const from = endOf("leaves", form), to = endOf("arrives", form), begins = new Float32Array(from.position.length / 3), far = ({ position: p }: Skin, i: number): number => p[3 * i]! ** 2 + p[3 * i + 1]! ** 2 + p[3 * i + 2]! ** 2;
    for (let i = 0; i < begins.length; i++) { const what = from.finish[4 * i + 1]!, isFin = what > 0.75 && what < 2.5; begins[i] = !isFin ? 0.10 : far(to, i) > far(from, i) ? TIPS * from.finish[4 * i + 3]! : FOLDS; }
    return { from, to, begins, isDyed: from.paint.some((v, i) => v !== to.paint[i]) };
  }
  const between = (a: readonly number[], b: readonly number[], part: number): number[] => a.map((v, i) => mix(v, b[i]!, part));
  return {
    /** The shape as it is now, and how often it has been made anew and its points have moved. */
    shape(self: Self): { readonly skin: Skin; readonly made: number; readonly moved: number; readonly isDyed: boolean } {
      const asked = `${self.form}${self.part ? " goes over" : ""}${formOf(self.form).name}`, isNew = asked !== name;
      if (isNew) made_++, (pair = pairOf(self)), (name = asked), (at = -1), (position.of = new Float32Array(pair.from.position)), (normal.of = new Float32Array(pair.from.normal)), (loose.of = new Float32Array(pair.from.loose)), (paint.of = new Uint8Array(pair.from.paint));
      const { from, to, begins, isDyed = false } = pair!, part = self.part || self.grown, hasMoved = isNew || Math.abs(part - at) > (begins ? 0 : 0.01);
      if (hasMoved) {
        moved++, (at = part);
        for (let i = 0; i < position.of.length; i++) { const at = (i / 3) | 0, k = begins ? smooth(0, 1, clamp((part - begins[at]!) / OPENS)) : part; if (begins && i % 3 === 0) loose.of[2 * at] = mix(from.loose[2 * at]!, to.loose[2 * at]!, k); position.of[i] = mix(from.position[i]!, to.position[i]!, k), (normal.of[i] = mix(from.normal[i]!, to.normal[i]!, k)); }
      }
      if (hasMoved && begins && isDyed) for (let i = 0; i < paint.of.length; i++) paint.of[i] = mix(from.paint[i]!, to.paint[i]!, smooth(0, 1, clamp((part - begins[i >> 2]!) / OPENS)));
      ahead(self.form);
      return { skin: { ...from, position: position.of, normal: normal.of, loose: loose.of, paint: paint.of }, made: made_, moved, isDyed };
    },
    lit({ form, part }: Self): Lit {
      const a: Look = formOf(form), b = formOf(form + 1), k = smooth(0.15, 0.8, part);
      return { skin: between(a.skin, b.skin, k) as unknown as Colour, shimmer: between(a.shimmer, b.shimmer, k), traits: between(a.traits, b.traits, k), gift: between(a.gift ?? a.shimmer.slice(0, 3), b.gift ?? b.shimmer.slice(0, 3), k), shines: mix(a.shines, b.shines, k), tall: 1.08 * mix(a.high, b.high, smooth(0, 1, clamp((part - 0.10) / OPENS))) };
    },
  };
}
