import type { Lives, Place, Sea } from "../contract.ts";

/** Whoever hunted you in one place is everyday food in the next, the very same one and as large as it was. */
const LATER = { shoal: [4, 6], often: 3, flees: 0.6, habit: "schools" } as const;
const tamed = (one: Lives, by = 1): Lives => ({ kind: one.kind, sizes: [one.sizes[0] / by, one.sizes[1] / by], half: one.half, thick: one.thick, stands: one.stands, ...LATER, ...one.later, wasFeared: true });
/** How much of a kind comes one sea later, two seas later and so on. Then no more. */
const FADES = [1, 0.5, 0.15] as const;
/** Smaller than this, in your widths at the beginning of a sea, nobody is worth a bite. */
const LEAST = 0.4;

const feared = ({ fears, lives }: Place): Lives | undefined => lives.find(({ kind }) => kind === fears);
/**
 * Everybody has one true size through all of the game. So a sea goes on where the one before ended: whoever lived in its last place is there again, only you
 * and all that you see have grown, by `Scale.grows`. The hunter and the giant of the last sea are first about as large as you, and food before its end.
 */
export function handsOn(sea: Sea, before: Sea | null): Sea {
  const places = sea.places.map((place, i): Place => { const one = i ? feared(sea.places[i - 1]!) : undefined; return one ? { ...place, lives: [...place.lives, tamed(one)] } : place; });
  // The great fish that you have just swallowed is ordinary at once: some of them swim about from the first second on.
  if (before) {
    const by = before.scale.grows, last = before.places.at(-1)!, own = new Set(places.flatMap(({ lives }) => lives.map(({ kind }) => kind))), width = before.giant.width / by;
    const come = last.lives.filter(({ kind, sizes }) => !own.has(kind) && sizes[0] / by >= LEAST).flatMap((one): Lives[] => {
      const since = (one.since ?? 0) + 1, fades = FADES[since];
      if (!fades) return [];
      const { often } = one, was = FADES[since - 1]!;
      return [{ ...(one.hunts ? { ...tamed(one, by), shoal: [1, 2] as const } : { ...one, sizes: [one.sizes[0] / by, one.sizes[1] / by] as const }), wasGreat: false, often: (often * fades) / was, since }];
    });
    if (!own.has(before.giant.kind)) come.push({ kind: before.giant.kind, half: before.giant.half, stands: before.giant.stands, sizes: [0.97 * width, 1.03 * width], shoal: [1, 2], often: 3, wasFeared: true, wasGreat: true, since: 1, flees: 0.3, habit: "glides" });
    // All through the sea, and not only at its beginning.
    for (const [i, place] of places.entries()) places[i] = { ...place, lives: [...place.lives, ...come] };
  }
  return { ...sea, places };
}
