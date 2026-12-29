import type { Lives, Place, Sea } from "../contract.ts";

/** Whoever hunted you is everyday food later, the very same one: in the next place as large as it was, and in the next sea tiny, since that is so much larger. */
const LATER = { shoal: [4, 6], often: 3, flees: 0.6, habit: "schools" } as const;
/** In the next sea they come like beans, and now and then the giant itself among them, by as much larger as it always was. */
const TINY = { width: 0.40, shoal: [6, 9], often: 1.6, giant: 0.5 } as const;

const tamed = (one: Lives, more: Partial<Lives>): Lives => ({ kind: one.kind, sizes: one.sizes, half: one.half, wasFeared: true, ...LATER, ...more });
/** Puts into each place whoever was feared in the one before, and into the first one the last hunter and the giant of the sea before. */
export function handsOn(sea: Sea, before: Sea | null): Sea {
  const feared = ({ fears, lives }: Place): Lives | undefined => lives.find(({ kind }) => kind === fears), places = sea.places.map((place, i): Place => {
    const one = i ? feared(sea.places[i - 1]!) : undefined;
    return one ? { ...place, lives: [...place.lives, tamed(one, one.later ?? {})] } : place;
  });
  const last = before && feared(before.places.at(-1)!);
  if (last) {
    const width = TINY.width, giant = (width * before.giant.width) / (0.5 * (last.sizes[0] + last.sizes[1])), { shoal, often } = TINY;
    places[0] = { ...places[0]!, lives: [...places[0]!.lives, tamed(last, { sizes: [0.94 * width, 1.06 * width], shoal, often }), { kind: before.giant.kind, sizes: [0.96 * giant, 1.04 * giant], shoal: [1, 1], often: TINY.giant, wasFeared: true, flees: 0.4, habit: "glides" }] };
  }
  return { ...sea, places };
}
