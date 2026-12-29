import type { Bodies, KindId, Picture, Truth } from "./contract.ts";
import { bring, loadForms, makes, youOf } from "./looks/index.ts";
import { loadLater } from "./rules/parts.ts";
import { ALL, evening, seaOf } from "./seas/index.ts";
import { livesAt, livesFrom, thingsIn } from "./seas/stands.ts";

/** Whose bodies have to be known before the first picture: yourself, and who lives in the place where one begins. All others come while one plays. */
export const startsWith = ({ sea, place, depth }: Pick<Truth, "sea" | "place" | "depth">): KindId[] => [depth ? youOf(depth) : "you", ...livesAt(sea, place)];

/** Makes everybody ready who is not needed at once, in small pieces and in the order in which one meets them. Nobody comes into the water before that (`knows`). */
export function createReady(bodies: Bodies, picture: Picture) {
  type Piece = () => void;
  const known = new Set<string>(), asked = new Set<string>(), seen = new Set<string>(), sights: Piece[] = [], coming: Piece[] = [];
  /** How its body swings, a little at a time. */
  const measures = (kind: string): Piece => function goes(): void { if (!bodies.prepare([kind])) coming.unshift(goes); };
  /** What stands there has no body that swings. It is to be seen already while one waits. Some of that swims about too, and then it is measured for that. */
  async function sees(kinds: readonly KindId[]): Promise<void> {
    await bring(kinds);
    for (const kind of kinds.filter((kind) => !seen.has(kind))) { const goes = (): void => { if (!makes(kind)) sights.unshift(goes); }; seen.add(kind), sights.push(goes, () => picture.meets(kind)); }
  }
  /** Without a net they come as what they look like until they can be fetched, and the next sea asks for them again. */
  async function meets(kinds: readonly KindId[]): Promise<void> {
    const areHere = await bring(kinds).then(() => true, () => false);
    for (const kind of kinds.filter((kind) => !asked.has(kind))) { if (areHere) asked.add(kind); coming.push(measures(kind), () => picture.meets(kind), () => void known.add(kind)); }
  }
  return {
    known: known as ReadonlySet<string>,
    /** These are measured already. */
    has(kinds: readonly KindId[]): void { for (const kind of kinds) known.add(kind), asked.add(kind); },
    sees, meets,
    /** Something else that is made ready in pieces, before all others: true when it is done. */
    also(piece: () => boolean): void { const goes = (): void => { if (!piece()) coming.unshift(goes); }; coming.unshift(goes); },
    /** The rest of this sea, what you become, and then the next sea of the run that began with this seed. */
    async ahead({ sea, place, depth }: Truth, seed: number): Promise<void> {
      const none = (): void => { /* Without a net the next sea asks again. */ };
      await loadLater().catch(none);
      // After the end the levels come round again.
      const next = seaOf(sea.id === "evening" ? depth : depth + 1, seed);
      await Promise.all([sees(thingsIn(sea)).catch(none), meets(livesFrom(sea, place)), loadForms().catch(none)]);
      coming.push(measures(youOf(depth)), measures(youOf(depth + 1)));
      await Promise.all([sees(thingsIn(next)).catch(none), meets(livesFrom(next, 0)), ...(depth === ALL - 1 ? [sees(thingsIn(evening(seed))).catch(none)] : [])]);
      // Whoever begins anew comes back to where all begins.
      if (depth) await meets(livesAt(seaOf(0, seed), 0));
    },
    /** Goes on for so many milliseconds. Until the first meal only with what stands there. Tells whether there is more. */
    goes(much: number, isFed = true): boolean {
      for (const start = performance.now(); (sights.length || (isFed && coming.length)) && performance.now() - start < much; ) (sights.shift() ?? coming.shift()!)();
      return sights.length + coming.length > 0;
    },
  };
}
