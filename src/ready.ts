import type { Bodies, KindId, Picture, Truth } from "./contract.ts";
import { bring, loadForms, makes, youOf } from "./looks/index.ts";
import { guarded } from "./guard.ts";
import { until } from "./late.ts";
import { loadLater } from "./rules/parts.ts";
import { ALL, evening, SEAS, seaOf } from "./seas/index.ts";
import { feeds, livesAt, livesFrom, thingsIn } from "./seas/stands.ts";

/** Whose bodies have to be known before the first picture: yourself, and who lives in the place where one begins. All others come while one plays. */
export const startsWith = ({ sea, place, depth }: Pick<Truth, "sea" | "place" | "depth">): KindId[] => [depth ? youOf(depth) : "you", ...livesAt(sea, place)];

/** With fewer milliseconds than this one plays, and is not behind the loading screen. */
const PLAYS = 5;
/** Makes everybody ready who is not needed at once, in small pieces and in the order in which one meets them. Nobody comes into the water before that (`knows`), and one does not grow out of a place before there is something in the next one (`leads`). */
export function createReady(bodies: Bodies, picture: Picture) {
  /** One that gives something to the chip `rests`: the next one has a picture of its own. */
  type Piece = () => "rests" | void;
  const known = new Set<string>(), asked = new Set<string>(), seen = new Set<string>(), sights: Piece[] = [], coming: Piece[] = [];
  /** How its body swings, a little at a time. */
  const measures = (kind: string): Piece => function goes(): void { if (!bodies.prepare([kind])) coming.unshift(goes); };
  /** Its shape goes to the chip, one part with each picture. */
  const sends = (kind: string, to: Piece[]): Piece => function goes() { if (!picture.meets(kind)) to.unshift(goes); return "rests"; };
  /** Fetches them, and makes them ready in this order. When one of them does not come the others do not wait for it. */
  async function fetches(kinds: readonly KindId[], comes: (kind: KindId) => void): Promise<void> {
    if (await bring(kinds).then(() => true, () => false)) return kinds.forEach(comes);
    for (const kind of kinds) void until(() => bring([kind])).then(() => comes(kind));
  }
  const news = (kinds: readonly KindId[], all: Set<string>): KindId[] => kinds.filter((kind) => !all.has(kind) && all.add(kind));
  /** What stands there has no body that swings. It is to be seen already while one waits. Some of that swims about too, and then it is measured for that. */
  const sees = (kinds: readonly KindId[]): Promise<void> => fetches(news(kinds, seen), (kind) => { const goes = (): void => { if (!makes(kind)) sights.unshift(goes); }; sights.push(goes, sends(kind, sights)); });
  const meets = (kinds: readonly KindId[]): Promise<void> => fetches(news(kinds, asked), (kind) => void coming.push(measures(kind), sends(kind, coming), () => void known.add(kind)));
  const becomes = (form: string): void => { if (!known.has(form)) coming.push(measures(form), () => void known.add(form)); };
  return {
    known: known as ReadonlySet<string>,
    /** These are measured already. */
    has(kinds: readonly KindId[]): void { for (const kind of kinds) known.add(kind), asked.add(kind); },
    sees, meets,
    /** Something else that is made ready in pieces, before all others: true when it is done. */
    also(piece: () => boolean): void { const goes = (): void => { if (!piece()) coming.unshift(goes); }; coming.unshift(goes); },
    /** The rest of this sea, what you become, and then the next sea of the run that began with this seed. */
    async ahead({ sea, place, depth }: Truth, seed: number): Promise<void> {
      await Promise.all([sees(thingsIn(sea)), meets(livesFrom(sea, place))]);
      await Promise.all([until(loadLater), until(loadForms)]);
      becomes(youOf(depth)), becomes(youOf(depth + 1));
      // After the end the levels come round again.
      const next = seaOf(sea.id === "evening" ? depth : depth + 1, seed);
      await Promise.all([sees(thingsIn(next)), meets(livesFrom(next, 0)), ...(depth === ALL - 1 ? [sees(thingsIn(evening(seed)))] : [])]);
      // Whoever begins anew comes back to where all begins.
      if (depth) await meets(livesAt(seaOf(0, seed), 0));
    },
    /** Whether the next place has something to eat for you already, or the next sea, and there what you become as well. */
    leads(to: "place" | "sea", { sea, place, depth }: Truth, seed: number): boolean {
      if (to === "place") return feeds(sea, place + 1).some((kind) => known.has(kind));
      return SEAS.length === ALL && known.has(youOf(depth + 1)) && (depth + 1 === ALL || feeds(seaOf(depth + 1, seed), 0).some((kind) => known.has(kind)));
    },
    /** Goes on for so many milliseconds. Until the first meal only with what stands there. Tells whether there is more. */
    goes(much: number, isFed = true): boolean {
      for (const start = performance.now(); (sights.length || (isFed && coming.length)) && performance.now() - start < much; ) if (guarded("making ready", sights.shift() ?? coming.shift()!, undefined) === "rests" && much < PLAYS) break;
      return sights.length + coming.length > 0;
    },
  };
}
